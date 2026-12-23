// 배경 음악. 들어오자마자 틀어 보고, 브라우저가 막으면 처음 누르는 순간 시작한다.
// 스피커 버튼으로 끈 사람에게는 다음에 와도 먼저 틀지 않는다
const SOUND = {
  tracks: ["/music/ocean-stillness.m4a", "/music/ocean-wave.m4a"], // 차례로 이어서 되풀이한다
  volume: 0.6, // 처음 음량(0~1)
  fade: 0.6, // 켜고 끌 때 소리가 커지고 작아지는 시간(초)
};

const box = document.querySelector(".sound");
const button = box.querySelector(".sound__button");
const range = box.querySelector(".sound__range");
const audio = new Audio();
audio.preload = "none"; // 틀기 전에는 내려받지 않는다

const KEY = "taeo-sound-volume-v1";
let volume = SOUND.volume;
try {
  const saved = parseFloat(localStorage.getItem(KEY));
  if (saved > 0 && saved <= 1) volume = saved;
} catch {}

const OFF = "taeo-sound-off-v1";
const remember = (off) => {
  try {
    if (off) localStorage.setItem(OFF, "1");
    else localStorage.removeItem(OFF);
  } catch {}
};
const wasOff = () => {
  try { return localStorage.getItem(OFF) === "1"; } catch { return false; }
};

let on = false;
let track = 0;
let context;
let gain;
let stopping = 0;

// 아이폰은 audio.volume을 바꿀 수 없어서, 소리 크기는 Web Audio로 조절한다
function setup() {
  if (context) return;
  context = new AudioContext();
  gain = context.createGain();
  gain.gain.value = 0;
  context.createMediaElementSource(audio).connect(gain).connect(context.destination);
  audio.src = SOUND.tracks[track];
}

// 귀에는 작은 소리의 차이가 더 크게 들려서, 제곱해야 게이지와 비슷하게 커진다
function ramp(to, seconds) {
  const now = context.currentTime;
  gain.gain.cancelScheduledValues(now);
  gain.gain.setValueAtTime(gain.gain.value, now);
  gain.gain.linearRampToValueAtTime(to, now + seconds);
}

function show() {
  const heard = on && volume > 0;
  box.classList.toggle("is-on", heard);
  button.setAttribute("aria-label", heard ? "배경 음악 끄기" : "배경 음악 재생");
  range.value = Math.round(volume * 100);
  range.setAttribute("aria-valuetext", `${range.value}%`);
  box.style.setProperty("--level", volume);
}

async function play() {
  setup();
  clearTimeout(stopping);
  on = true;
  show();
  try {
    await Promise.all([context.resume(), audio.play()]);
    if (on) ramp(volume ** 2, SOUND.fade);
  } catch (error) {
    if (error.name === "AbortError") return; // 켜자마자 다시 끈 경우
    on = false;
    show();
  }
}

function fadeOut() {
  ramp(0, SOUND.fade);
  clearTimeout(stopping);
  stopping = setTimeout(() => audio.pause(), SOUND.fade * 1000);
}

button.addEventListener("click", () => {
  if (on && volume > 0) {
    on = false;
    remember(true);
    fadeOut();
    show();
    return;
  }
  if (!volume) volume = SOUND.volume; // 0까지 내린 뒤 다시 켜면 처음 음량으로
  remember(false);
  play();
});

// 게이지를 움직이면 꺼져 있던 음악도 켜진다
range.addEventListener("input", () => {
  volume = range.value / 100;
  if (volume) try { localStorage.setItem(KEY, volume); } catch {}
  remember(!volume);
  if (!on && volume) play();
  else if (on) ramp(volume ** 2, 0.08);
  show();
});

audio.addEventListener("ended", () => {
  track = (track + 1) % SOUND.tracks.length;
  audio.src = SOUND.tracks[track];
  if (on) audio.play().catch(() => {});
});

// 다른 탭이나 앱으로 가면 멈추고, 돌아오면 이어서 튼다
document.addEventListener("visibilitychange", () => {
  if (!on) return;
  if (document.hidden) {
    clearTimeout(stopping);
    gain.gain.cancelScheduledValues(0);
    gain.gain.value = 0;
    audio.pause();
  } else play();
});

// 히어로를 지나면 영상 멈춤 버튼이 없으니 그 자리로 옮긴다
new IntersectionObserver(([entry]) => box.classList.toggle("is-alone", !entry.isIntersecting)).observe(
  document.querySelector(".hero__toggle"),
);

show();

/* ---------- 들어오면 바로 틀기 ---------- */

const GESTURES = ["pointerdown", "pointerup", "keydown"];
let trying = false;
let swallow = false;

async function autoplay() {
  if (on || trying || document.hidden) return;
  trying = true;
  try {
    setup();
    const resumed = context.resume(); // 누른 순간에 바로 불러야 아이폰에서 허락된다
    await audio.play();
    await Promise.race([resumed, new Promise((done) => setTimeout(done, 400))]);
    if (context.state === "running") {
      disarm();
      await play();
    } else audio.pause();
  } catch {
    // 막혔다. 다음에 누를 때 다시 해 본다
  }
  trying = false;
}

function onGesture(e) {
  if (box.contains(e.target)) return disarm(); // 음악 버튼을 직접 누르면 그 버튼에 맡긴다
  if (e.type === "pointerdown") swallow = true;
  autoplay();
}

// 음악을 켠 첫 클릭이 배경 영상까지 멈추지 않게 한 번만 막는다
function onFirstClick(e) {
  removeEventListener("click", onFirstClick, true);
  if (swallow && e.target.closest(".hero") && !e.target.closest("a, button")) e.stopPropagation();
}

function disarm() {
  GESTURES.forEach((type) => removeEventListener(type, onGesture, true));
}

if (!wasOff()) {
  GESTURES.forEach((type) => addEventListener(type, onGesture, true));
  addEventListener("click", onFirstClick, true);
  autoplay();
}
