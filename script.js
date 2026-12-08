///////////////////////////////////////////////////////
//////////////////////////////////////////////////////
const button = document.getElementById("button");
const audioElement = document.getElementById("audio");

// Disable/Enable Button
function toggleButton() {
  button.disabled = !button.disabled;
}

// Text-to-speech via the server-side VoiceRSS proxy (api/tts.js)
async function tellMe(joke) {
  try {
    const response = await fetch("/api/tts", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text: joke.trim() }),
    });
    if (!response.ok) throw new Error(`TTS request failed: ${response.status}`);
    const { audio } = await response.json();
    audioElement.src = audio;
    await audioElement.play();
  } catch (error) {
    console.log("whoops", error);
    toggleButton();
  }
}

// Get jokes from Joke API
async function getJokes() {
  let joke = "";
  const apiUrl =
    "https://v2.jokeapi.dev/joke/Programming?blacklistFlags=nsfw,religious,political,racist,sexist,explicit";
  try {
    const response = await fetch(apiUrl);
    const data = await response.json();
    // Assign One or Two Part Joke
    if (data.setup) {
      joke = `${data.setup} ... ${data.delivery}`;
    } else {
      joke = data.joke;
    }
    // Disable Button
    toggleButton();
    // Passing Joke to VoiceRSS API
    tellMe(joke);
  } catch (error) {
    // Catch Error Here
    console.log("whoops", error);
  }
}

// Event Listeners
button.addEventListener("click", getJokes);
audioElement.addEventListener("ended", toggleButton);
