# Joke Teller

Fetches a programming joke from JokeAPI and reads it aloud with VoiceRSS.

## Deployment

The VoiceRSS API key is kept server-side. The browser calls `/api/tts`
(`api/tts.js`), a Vercel serverless function that adds the key and forwards
the request to VoiceRSS.

1. Import this repository into Vercel.
2. Set the `VOICERSS_API_KEY` environment variable to your VoiceRSS key.
3. Deploy. The static files and `/api/tts` are served from the same origin.

GitHub Pages cannot run `api/tts.js`, so text-to-speech only works on a host
that runs the function.
