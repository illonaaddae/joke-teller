// Server-side proxy for VoiceRSS so the API key never reaches the browser.
// Requires the VOICERSS_API_KEY environment variable.

const VOICERSS_URL = "https://api.voicerss.org/";
const MAX_TEXT_LENGTH = 500;
const RATE_LIMIT_WINDOW_MS = 60 * 1000;
const RATE_LIMIT_MAX_REQUESTS = 10;

// Best-effort per-instance limiter; serverless instances do not share memory.
const requestLog = new Map();

function isRateLimited(clientId) {
  const now = Date.now();
  const recent = (requestLog.get(clientId) || []).filter(
    (time) => now - time < RATE_LIMIT_WINDOW_MS
  );
  if (recent.length >= RATE_LIMIT_MAX_REQUESTS) {
    requestLog.set(clientId, recent);
    return true;
  }
  recent.push(now);
  requestLog.set(clientId, recent);
  if (requestLog.size > 10000) requestLog.clear();
  return false;
}

function getClientId(req) {
  const forwarded = req.headers["x-forwarded-for"];
  if (forwarded) return String(forwarded).split(",")[0].trim();
  return (req.socket && req.socket.remoteAddress) || "unknown";
}

function readText(req) {
  let body = req.body;
  if (typeof body === "string") {
    try {
      body = JSON.parse(body);
    } catch (error) {
      return null;
    }
  }
  if (!body || typeof body.text !== "string") return null;
  return body.text.trim();
}

module.exports = async function handler(req, res) {
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ error: "Method not allowed" });
  }

  const apiKey = process.env.VOICERSS_API_KEY;
  if (!apiKey) {
    return res.status(500).json({ error: "Text-to-speech is not configured" });
  }

  const text = readText(req);
  if (!text || text.length > MAX_TEXT_LENGTH) {
    return res.status(400).json({ error: "Invalid text" });
  }

  if (isRateLimited(getClientId(req))) {
    res.setHeader("Retry-After", String(RATE_LIMIT_WINDOW_MS / 1000));
    return res.status(429).json({ error: "Too many requests" });
  }

  const params = new URLSearchParams({
    key: apiKey,
    src: text,
    hl: "en-us",
    r: "0",
    c: "mp3",
    f: "44khz_16bit_stereo",
    ssml: "false",
    b64: "true",
  });

  try {
    const response = await fetch(VOICERSS_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/x-www-form-urlencoded; charset=UTF-8",
      },
      body: params.toString(),
    });
    const audio = await response.text();
    if (!response.ok || audio.startsWith("ERROR")) {
      return res.status(502).json({ error: "Text-to-speech failed" });
    }
    res.setHeader("Cache-Control", "no-store");
    return res.status(200).json({ audio });
  } catch (error) {
    return res.status(502).json({ error: "Text-to-speech failed" });
  }
};
