const views = {
  dashboard: document.querySelector("#dashboard"),
  intro: document.querySelector("#lesson-intro"),
  game: document.querySelector("#game"),
  complete: document.querySelector("#complete"),
};

const parts = ["monitor", "keyboard", "mouse"];
const partNames = { monitor: "Monitor", keyboard: "Keyboard", mouse: "Mouse" };
const state = {
  phase: "find",
  found: new Set(),
  placed: new Set(),
  selected: null,
  score: 100,
  seconds: 300,
  interval: null,
  sound: false,
};
let audioContext = null;

const stepTitle = document.querySelector("#step-title");
const stepHint = document.querySelector("#step-hint");
const feedback = document.querySelector("#game-feedback");
const game = views.game;
const timerDisplay = document.querySelector("#timer");
const scoreDisplay = document.querySelector("#score");
const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

function showView(name) {
  Object.entries(views).forEach(([key, element]) => {
    element.hidden = key !== name;
  });
  if (name !== "game") stopTimer();
  if (name === "dashboard") window.scrollTo({ top: 0, behavior: "smooth" });
}

function formatTime(seconds) {
  const minutes = Math.floor(seconds / 60).toString().padStart(2, "0");
  const remainder = (seconds % 60).toString().padStart(2, "0");
  return `${minutes}:${remainder}`;
}

function updateTimer() {
  timerDisplay.textContent = formatTime(state.seconds);
}

function startTimer() {
  stopTimer();
  state.interval = window.setInterval(() => {
    if (state.seconds > 0) {
      state.seconds -= 1;
      updateTimer();
    } else {
      stopTimer();
      feedback.textContent = "Time's up! You can restart and try again.";
      feedback.classList.add("error");
    }
  }, 1000);
}

function stopTimer() {
  if (state.interval !== null) {
    window.clearInterval(state.interval);
    state.interval = null;
  }
}

function playTone(frequency) {
  if (!state.sound || !audioContext) return;
  const now = audioContext.currentTime;
  const oscillator = audioContext.createOscillator();
  const gain = audioContext.createGain();
  oscillator.frequency.value = frequency;
  gain.gain.setValueAtTime(0.06, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
  oscillator.connect(gain);
  gain.connect(audioContext.destination);
  oscillator.start(now);
  oscillator.stop(now + 0.15);
}

function setStep(step) {
  const dots = [...document.querySelectorAll(".step-dots .dot")];
  dots.forEach((dot, index) => {
    dot.classList.toggle("active", index === step - 1);
    dot.classList.toggle("done", index < step - 1);
  });
}

function resetGame() {
  stopTimer();
  state.phase = "find";
  state.found.clear();
  state.placed.clear();
  state.selected = null;
  state.score = 100;
  state.seconds = 300;
  game.classList.remove("stage-placement");
  document.querySelectorAll(".hardware").forEach((item) => item.classList.remove("found", "placed"));
  document.querySelectorAll(".find-item").forEach((item) => item.classList.remove("found"));
  document.querySelectorAll(".part-button").forEach((item) => item.classList.remove("selected", "placed"));
  document.querySelectorAll(".drop-spot").forEach((spot) => spot.classList.remove("selected-target"));
  document.querySelector("#find-list").hidden = false;
  document.querySelector("#part-picker").hidden = true;
  document.querySelector("#confetti").replaceChildren();
  feedback.textContent = "";
  feedback.classList.remove("error");
  stepTitle.textContent = "Step 1: Tap hidden computer parts!";
  stepHint.textContent = "(Hint: Find Monitor, Keyboard, and Mouse!)";
  setStep(1);
  updateTimer();
}

function enterPlacementPhase() {
  state.phase = "place";
  state.selected = null;
  game.classList.add("stage-placement");
  document.querySelector("#find-list").hidden = true;
  document.querySelector("#part-picker").hidden = false;
  stepTitle.textContent = "Step 2: Tap a part below, then tap its spot!";
  stepHint.textContent = "(Hint: Match Monitor, Keyboard, and Mouse to their spots!)";
  feedback.textContent = "Choose a part to place it on the desk.";
  setStep(2);
}

function completeGame() {
  stopTimer();
  document.querySelector("#final-time").textContent = formatTime(300 - state.seconds);
  document.querySelector("#final-score").textContent = `${state.score} pts`;
  showView("complete");
  makeConfetti();
}

function makeConfetti() {
  const container = document.querySelector("#confetti");
  container.replaceChildren();
  if (prefersReducedMotion.matches) return;
  const colors = ["#f02770", "#00c4d9", "#ffd52d", "#8c39bd", "#32bb64", "#ff742b", "#3987ed"];
  const fragment = document.createDocumentFragment();
  for (let index = 0; index < 130; index += 1) {
    const piece = document.createElement("span");
    piece.className = "confetti-piece";
    piece.style.left = `${Math.random() * 100}%`;
    piece.style.setProperty("--confetti-color", colors[index % colors.length]);
    piece.style.setProperty("--fall-time", `${3 + Math.random() * 4}s`);
    piece.style.setProperty("--fall-delay", `${Math.random() * 4}s`);
    piece.style.setProperty("--drift", `${Math.round(Math.random() * 170 - 85)}px`);
    piece.style.setProperty("--angle", `${Math.round(Math.random() * 160)}deg`);
    fragment.append(piece);
  }
  container.append(fragment);
}

function markWrong(message) {
  state.score = Math.max(0, state.score - 5);
  scoreDisplay.textContent = state.score;
  feedback.textContent = message;
  feedback.classList.add("error");
  playTone(220);
  window.setTimeout(() => feedback.classList.remove("error"), 800);
}

document.querySelectorAll("[data-open-lab]").forEach((card) => {
  card.addEventListener("click", () => showView("intro"));
});

document.querySelectorAll("[data-show-dashboard]").forEach((button) => {
  button.addEventListener("click", () => showView("dashboard"));
});

document.querySelector("#start-game").addEventListener("click", () => {
  resetGame();
  showView("game");
  startTimer();
});

document.querySelector("#restart-game").addEventListener("click", () => {
  resetGame();
  startTimer();
});

document.querySelector("#play-again").addEventListener("click", () => {
  resetGame();
  showView("game");
  startTimer();
});

document.querySelectorAll(".hardware").forEach((item) => {
  item.addEventListener("click", () => {
    if (state.phase !== "find") return;
    const part = item.dataset.part;
    if (state.found.has(part)) return;
    state.found.add(part);
    item.classList.add("found");
    document.querySelector(`[data-find-item="${part}"]`).classList.add("found");
    feedback.classList.remove("error");
    feedback.textContent = `${partNames[part]} found!`;
    playTone(620);
    if (state.found.size === parts.length) {
      window.setTimeout(enterPlacementPhase, 600);
    }
  });
});

document.querySelectorAll("[data-select-part]").forEach((button) => {
  button.addEventListener("click", () => {
    if (state.phase !== "place" || state.placed.has(button.dataset.selectPart)) return;
    state.selected = button.dataset.selectPart;
    document.querySelectorAll(".part-button").forEach((item) => item.classList.toggle("selected", item === button));
    document.querySelectorAll(".drop-spot").forEach((spot) => spot.classList.toggle("selected-target", spot.dataset.spot === state.selected));
    feedback.classList.remove("error");
    feedback.textContent = `Now tap the ${partNames[state.selected].toLowerCase()} spot.`;
  });
});

document.querySelectorAll(".drop-spot").forEach((spot) => {
  spot.addEventListener("click", () => {
    if (state.phase !== "place" || !state.selected) {
      feedback.textContent = "Choose a part below first.";
      return;
    }
    if (spot.dataset.spot !== state.selected) {
      markWrong("Not quite - try matching the part to its outline.");
      return;
    }
    const part = state.selected;
    state.placed.add(part);
    document.querySelector(`[data-part="${part}"]`).classList.add("placed");
    document.querySelector(`[data-select-part="${part}"]`).classList.add("placed");
    spot.classList.remove("selected-target");
    document.querySelectorAll(".part-button").forEach((button) => button.classList.remove("selected"));
    document.querySelectorAll(".drop-spot").forEach((target) => target.classList.remove("selected-target"));
    state.selected = null;
    feedback.classList.remove("error");
    feedback.textContent = `${partNames[part]} in place!`;
    playTone(740);
    if (state.placed.size === parts.length) {
      window.setTimeout(completeGame, 500);
    }
  });
});

document.querySelector("#sound-toggle").addEventListener("click", (event) => {
  const AudioContextConstructor = window.AudioContext || window.webkitAudioContext;
  if (!AudioContextConstructor) {
    feedback.textContent = "Sound effects are not supported in this browser.";
    return;
  }
  state.sound = !state.sound;
  if (state.sound && !audioContext) audioContext = new AudioContextConstructor();
  if (state.sound && audioContext.state === "suspended") {
    audioContext.resume().catch(() => {
      feedback.textContent = "The browser blocked audio playback.";
    });
  }
  event.currentTarget.setAttribute("aria-pressed", String(state.sound));
  feedback.textContent = state.sound ? "Sound effects enabled." : "Sound effects muted.";
});

document.querySelector("#fullscreen-toggle").addEventListener("click", async () => {
  try {
    if (!document.fullscreenElement) {
      await document.documentElement.requestFullscreen();
    } else {
      await document.exitFullscreen();
    }
  } catch (error) {
    feedback.textContent = "Full screen is unavailable in this browser.";
  }
});

const helpDialog = document.querySelector("#help-dialog");
document.querySelector("#help-toggle").addEventListener("click", () => helpDialog.showModal());
document.querySelector("#close-help").addEventListener("click", () => helpDialog.close());
document.querySelector("#got-it").addEventListener("click", () => helpDialog.close());

document.querySelectorAll(".grade-button").forEach((button) => {
  button.addEventListener("click", () => {
    document.querySelectorAll(".grade-button").forEach((grade) => grade.classList.remove("active"));
    button.classList.add("active");
  });
});
