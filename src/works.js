import { createCurve } from "./curve.js";

// 가로 프로젝트 구간. 마우스를 쓰는 기기는 세로 스크롤을 가로 이동으로 바꾸고, 휴대폰은 손가락으로 민다
const HOLD = 0.2; // 카드가 가운데 온 뒤 머무는 구간(한 칸의 비율, 앞뒤로 각각)
const FOLLOW = 0.14; // 스크롤을 따라가는 빠르기(1이면 즉시)

const works = document.querySelector("#works");
const stage = works.querySelector(".works__stage");
const track = works.querySelector(".works__track");
const cards = [...track.children];
const buttons = [...works.querySelectorAll("[data-move]")];
const count = works.querySelector(".works__nav b");
const canvas = works.querySelector(".works__curve");
const last = cards.length - 1;

const reduced = matchMedia("(prefers-reduced-motion: reduce)");
const mouse = matchMedia("(hover: hover) and (prefers-reduced-motion: no-preference)"); // 폭이 아니라 마우스를 쓰는지로 나눈다
const clamp = (v, min, max) => Math.min(Math.max(v, min), max);

works.style.setProperty("--steps", last);

let active = -1;
let onScreen = false; // 조금이라도 보이는지
let inView = false; // 카드를 볼 만큼 들어왔는지
let now = 0;
let frame = 0;
let time = 0;

/* ---------- 위치 ---------- */

const pinned = () => works.classList.contains("is-pinned");
const range = () => works.offsetHeight - stage.offsetHeight;
const step = () => cards[1].offsetLeft - cards[0].offsetLeft;

// 스크롤 양과 카드 번호를 서로 바꾼다. 카드마다 잠깐 머물도록 앞뒤를 비워 둔다
function scrollToIndex() {
  const raw = clamp(-works.getBoundingClientRect().top / range(), 0, 1) * last;
  const i = Math.min(Math.floor(raw), last - 1);
  return i + clamp((raw - i - HOLD) / (1 - HOLD * 2), 0, 1);
}

function indexToScroll(index) {
  const i = Math.min(Math.floor(index), last - 1);
  const part = index - i;
  const raw = part === 0 ? i : part === 1 ? i + 1 : i + HOLD + part * (1 - HOLD * 2);
  return works.getBoundingClientRect().top + scrollY + (raw / last) * range();
}

function go(index) {
  const i = clamp(index, 0, last);
  const behavior = reduced.matches ? "auto" : "smooth";
  if (pinned()) scrollTo({ top: indexToScroll(i), behavior });
  else track.scrollTo({ left: i * step(), behavior });
}

/* ---------- 가운데 카드 ---------- */

function playMedia() {
  cards.forEach((card, i) => {
    const video = card.querySelector("video");
    if (!video) return;
    if (i === active && inView && !reduced.matches) video.play().catch(() => {}); // 막히면 정지 이미지가 보인다
    else video.pause();
  });
  wake();
}

function setActive(index) {
  if (index === active) return;
  active = index;
  cards.forEach((card, i) => card.classList.toggle("is-on", i === index));
  count.textContent = index + 1;
  buttons[0].disabled = index === 0;
  buttons[1].disabled = index === last;
  playMedia();
}

/* ---------- 그리기 ---------- */

const curve = createCurve(canvas, cards.length);
works.classList.toggle("is-curved", Boolean(curve));

let size;
function measure() {
  const box = stage.getBoundingClientRect();
  const media = cards[0].querySelector(".work__media");
  const top = media.getBoundingClientRect().top - box.top;
  size = {
    width: box.width,
    height: box.height,
    cardWidth: media.offsetWidth,
    cardHeight: media.offsetHeight,
    middle: top + media.offsetHeight / 2,
    step: step(),
  };
}

function draw() {
  if (pinned()) {
    const x = `translateX(${(-now * size.step).toFixed(1)}px)`;
    cards.forEach((card) => (card.style.transform = x));
  }
  curve?.draw(size, now);
  setActive(clamp(Math.round(now), 0, last));
}

// 가운데 카드의 움직이는 그림을 새로 입힌다. 움직일 것이 있으면 true
const shown = new Map();
function refresh() {
  if (!curve || !inView || reduced.matches) return false;
  const video = cards[active]?.querySelector("video");
  if (!video) return false;
  if (video.readyState >= 2 && !video.paused && shown.get(video) !== video.currentTime) {
    shown.set(video, video.currentTime);
    curve.paint(active, video);
  }
  return true;
}

function tick(t) {
  const target = pinned() ? scrollToIndex() : clamp(track.scrollLeft / step(), 0, last);
  const frames = Math.min((t - time) / 16.7, 4);
  time = t;
  now = pinned() ? now + (target - now) * (1 - (1 - FOLLOW) ** frames) : target;
  if (Math.abs(target - now) < 0.0005) now = target;
  const live = refresh();
  draw();
  frame = onScreen && (live || now !== target) ? requestAnimationFrame(tick) : 0;
}

function wake() {
  if (frame || !size) return;
  time = performance.now();
  frame = requestAnimationFrame(tick);
}

function setMode() {
  works.classList.toggle("is-pinned", mouse.matches);
  cards.forEach((card) => (card.style.transform = ""));
  if (mouse.matches) track.scrollLeft = 0;
  measure();
  now = pinned() ? scrollToIndex() : clamp(track.scrollLeft / step(), 0, last);
  draw();
}

// 처음 그림: 사진은 사진대로, 빈자리는 옅은 면으로
if (curve) {
  cards.forEach((card, i) => {
    const img = card.querySelector("img");
    if (img) {
      const paint = () => (curve.paint(i, img), wake());
      if (img.complete) paint();
      else img.addEventListener("load", paint, { once: true });
    } else {
      const blank = document.createElement("canvas");
      [blank.width, blank.height] = [160, 100];
      const b = blank.getContext("2d");
      const fill = b.createLinearGradient(0, 0, 110, 100);
      fill.addColorStop(0, "#4a5352");
      fill.addColorStop(1, "#2b3233");
      b.fillStyle = fill;
      b.fillRect(0, 0, 160, 100);
      curve.paint(i, blank);
    }
  });
  // 그래픽 장치가 끊기면 평평한 카드로 돌아간다
  canvas.addEventListener("webglcontextlost", () => works.classList.remove("is-curved"));
}

/* ---------- 조작 ---------- */

let drag = null;
let dragged = false;

track.addEventListener("pointerdown", (e) => {
  dragged = false;
  if (pinned() && e.button === 0 && e.pointerType === "mouse") drag = { x: e.clientX, index: now };
});

addEventListener("pointermove", (e) => {
  if (!drag) return;
  const dx = e.clientX - drag.x;
  if (!dragged && Math.abs(dx) < 6) return;
  dragged = true;
  track.classList.add("is-dragging");
  scrollTo({ top: indexToScroll(clamp(drag.index - dx / step(), 0, last)), behavior: "instant" });
});

// 조금만 밀어도 다음 카드로 넘어간다
function settle(index, from) {
  go(Math.abs(index - from) > 0.15 ? (index > from ? Math.ceil(index) : Math.floor(index)) : from);
}

function drop(e) {
  if (!drag) return;
  const moved = (drag.index * step() - (e.clientX - drag.x)) / step();
  const from = Math.round(drag.index);
  drag = null;
  track.classList.remove("is-dragging");
  if (dragged) settle(moved, from);
}
addEventListener("pointerup", drop);
addEventListener("pointercancel", drop);

track.addEventListener("dragstart", (e) => e.preventDefault());

// 옆 카드를 누르면 먼저 가운데로 오고, 가운데 카드를 누르면 열린다
track.addEventListener(
  "click",
  (e) => {
    const index = cards.indexOf(e.target.closest(".work"));
    if (dragged) e.preventDefault();
    else if (index >= 0 && index !== active && !e.ctrlKey && !e.metaKey) {
      e.preventDefault();
      go(index);
    }
    dragged = false;
  },
  true,
);

// Tab으로 옮겨 가면 그 카드가 가운데로 온다
track.addEventListener("focusin", (e) => {
  if (!e.target.matches(":focus-visible")) return;
  stage.scrollLeft = 0;
  go(cards.indexOf(e.target.closest(".work")));
});

buttons.forEach((button) => button.addEventListener("click", () => go(active + Number(button.dataset.move))));

addEventListener("keydown", (e) => {
  const move = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
  if (!move || e.altKey || e.ctrlKey || e.metaKey) return;
  if (Math.abs(stage.getBoundingClientRect().top) > innerHeight / 2) return;
  e.preventDefault();
  go(active + move);
});

// 트랙패드를 옆으로 밀면 민 만큼 카드가 따라오고, 멈추면 가까운 카드가 가운데로 온다
let swipe = null;
let swipeEnd = 0;
stage.addEventListener(
  "wheel",
  (e) => {
    if (!pinned()) return;
    const dx = e.shiftKey && !e.deltaX ? e.deltaY : e.deltaX;
    if (Math.abs(dx) <= Math.abs(e.shiftKey ? 0 : e.deltaY)) return;
    e.preventDefault();
    swipe ??= { index: now, from: Math.round(now) };
    swipe.index = clamp(swipe.index + (dx * (e.deltaMode === 1 ? 32 : 1)) / step(), 0, last);
    scrollTo({ top: indexToScroll(swipe.index), behavior: "instant" });
    clearTimeout(swipeEnd);
    swipeEnd = setTimeout(() => {
      settle(swipe.index, swipe.from);
      swipe = null;
    }, 140);
  },
  { passive: false },
);

// 내리다 카드 사이에서 멈추면, 가던 방향의 카드를 가운데로 데려온다
let rest = 0; // 마지막으로 가운데 섰던 카드
let resting = 0;
addEventListener(
  "scroll",
  () => {
    clearTimeout(resting);
    if (!pinned()) return;
    resting = setTimeout(() => {
      const index = scrollToIndex();
      if (index % 1 === 0) rest = index;
      else if (!drag && !swipe) settle(index, Math.abs(index - rest) < 1 ? rest : Math.round(index));
    }, 180);
  },
  { passive: true },
);

track.addEventListener("scroll", wake, { passive: true });
addEventListener("scroll", wake, { passive: true });
new ResizeObserver(() => (measure(), draw(), wake())).observe(stage);
mouse.addEventListener("change", setMode);
reduced.addEventListener("change", playMedia);

/* ---------- 시작 ---------- */

works.querySelectorAll("video").forEach((video) => {
  video.addEventListener("playing", () => video.classList.add("is-ready"), { once: true });
});

new IntersectionObserver(
  ([entry]) => {
    onScreen = entry.intersectionRatio > 0;
    const seen = entry.intersectionRatio > 0.3;
    if (seen !== inView) {
      inView = seen;
      playMedia();
    }
    wake();
  },
  { threshold: [0, 0.01, 0.3, 0.31] },
).observe(stage);

// 멈춰 있는 필름 입자
const c = document.createElement("canvas");
c.width = c.height = 256;
const ctx = c.getContext("2d");
const img = ctx.createImageData(256, 256);
for (let p = 0; p < img.data.length; p += 4) {
  const n = (Math.random() + Math.random() + Math.random()) / 1.5 - 1;
  img.data[p] = img.data[p + 1] = img.data[p + 2] = n > 0 ? 255 : 0;
  img.data[p + 3] = Math.abs(n) * 38;
}
ctx.putImageData(img, 0, 0);
stage.style.setProperty("--grain", `url(${c.toDataURL()})`);

setMode();
