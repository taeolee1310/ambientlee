// 모션 값은 여기서 한 번에 조절한다
const MOTION = {
  turnSeconds: 60, // 정육면체 한 바퀴
  startYaw: -32, // 시작 각도(도)
  pitch: 18, // 위에서 내려다보는 각도(도)
  tilt: 8, // 커서 쪽으로 기우는 최대 각도(도)
  spring: { stiffness: 120, damping: 20 },
  filmFps: 12, // 그레인과 떨림이 바뀌는 횟수(초당)
  grain: 38, // 입자 진하기(0~255)
  weave: 0, // 화면 떨림(px). 0이면 끔
  flicker: 0.04, // 깜빡임 폭(0.04 = 위아래 2%)
  dustEvery: [3, 7], // 먼지 간격(초)
  dockAfter: 4, // 로고가 가운데에 머무는 시간(초). 지나면 왼쪽 위로 작아진다
};

const hero = document.querySelector("#hero");
const gate = hero.querySelector(".hero__gate");
const content = hero.querySelector(".hero__content");
const cube = hero.querySelector(".logo__cube");
const video = hero.querySelector(".hero__video");
const grain = hero.querySelector(".film--grain");
const flicker = hero.querySelector(".film--flicker");
const dust = hero.querySelector(".film--dust");
const toggle = hero.querySelector(".hero__toggle");
const reduced = matchMedia("(prefers-reduced-motion: reduce)");
const logo = hero.querySelector(".logo");

/* ---------- 정육면체 ---------- */

// 원근 없이 그려서 마주 보는 변은 길이가 같고, 굵기가 하나라 꼭짓점이 딱 맞는다
const HALF = 134;
const STROKE = 10;
const rad = (deg) => (deg * Math.PI) / 180;

const corners = [];
for (const z of [1, -1]) for (const y of [-1, 1]) for (const x of [-1, 1]) corners.push([x, y, z]);

// order: 선이 그려지는 순서. 뒷면 0, 옆 모서리 1, 앞면 2
const edges = [];
corners.forEach((a, i) => {
  corners.forEach((b, j) => {
    if (j <= i || a.filter((v, k) => v !== b[k]).length !== 1) return;
    const line = document.createElementNS("http://www.w3.org/2000/svg", "line");
    line.setAttribute("pathLength", "1");
    line.setAttribute("stroke-width", STROKE);
    line.style.setProperty("--order", a[2] !== b[2] ? 1 : a[2] > 0 ? 2 : 0);
    cube.append(line);
    edges.push({ i, j, line });
  });
});

function drawCube(yawDeg, pitchDeg) {
  const [sy, cy] = [Math.sin(rad(yawDeg)), Math.cos(rad(yawDeg))];
  const [sp, cp] = [Math.sin(rad(pitchDeg)), Math.cos(rad(pitchDeg))];
  const points = corners.map(([x, y, z]) => {
    const rx = x * cy + z * sy;
    const rz = z * cy - x * sy;
    const ry = y * cp + rz * sp;
    return [rx * HALF, ry * HALF];
  });
  for (const { i, j, line } of edges) {
    const [a, b] = [points[i], points[j]];
    line.setAttribute("x1", a[0].toFixed(2));
    line.setAttribute("y1", a[1].toFixed(2));
    line.setAttribute("x2", b[0].toFixed(2));
    line.setAttribute("y2", b[1].toFixed(2));
  }
}

/* ---------- 필름 질감 ---------- */

function makeGrain() {
  const size = 320;
  const c = document.createElement("canvas");
  c.width = c.height = size;
  const ctx = c.getContext("2d");
  const img = ctx.createImageData(size, size);
  for (let p = 0; p < img.data.length; p += 4) {
    const n = (Math.random() + Math.random() + Math.random()) / 1.5 - 1; // -1 ~ 1, 가운데에 몰림
    img.data[p] = img.data[p + 1] = img.data[p + 2] = n > 0 ? 255 : 0;
    img.data[p + 3] = Math.abs(n) * MOTION.grain;
  }
  ctx.putImageData(img, 0, 0);
  grain.style.backgroundImage = `url(${c.toDataURL()})`;
  document.documentElement.style.setProperty("--film-grain", `url(${c.toDataURL()})`); // 메뉴도 같은 입자를 쓴다
}

const between = (min, max) => min + Math.random() * (max - min);

const dustCtx = dust.getContext("2d");
let dustShown = false;
let nextDust = between(...MOTION.dustEvery);

function clearDust() {
  if (dustShown) dustCtx.clearRect(0, 0, dust.width, dust.height);
  dustShown = false;
}

function showDust() {
  const w = (dust.width = hero.clientWidth);
  const h = (dust.height = hero.clientHeight);
  dustCtx.strokeStyle = dustCtx.fillStyle = "rgb(245 240 224 / 0.6)";
  if (Math.random() < 0.35) {
    // 세로 긁힘
    const x = between(0.08, 0.92) * w;
    const y = between(0, 0.4) * h;
    dustCtx.lineWidth = 1;
    dustCtx.beginPath();
    dustCtx.moveTo(x, y);
    dustCtx.lineTo(x + between(-2, 2), y + between(0.25, 0.6) * h);
    dustCtx.stroke();
  } else {
    // 먼지 알갱이와 실오라기
    for (let k = 0; k < 4; k++) {
      dustCtx.beginPath();
      dustCtx.arc(Math.random() * w, Math.random() * h, between(0.8, 2.4), 0, Math.PI * 2);
      dustCtx.fill();
    }
    const [x, y] = [Math.random() * w, Math.random() * h];
    dustCtx.lineWidth = 1.2;
    dustCtx.beginPath();
    dustCtx.moveTo(x, y);
    dustCtx.quadraticCurveTo(x + between(-20, 20), y + between(-20, 20), x + between(-24, 24), y + between(8, 24));
    dustCtx.stroke();
  }
  dustShown = true;
}

function filmFrame(time) {
  grain.style.backgroundPosition = `${Math.floor(Math.random() * 320)}px ${Math.floor(Math.random() * 320)}px`;
  gate.style.transform = `translate(${between(-MOTION.weave, MOTION.weave).toFixed(2)}px, ${between(-MOTION.weave, MOTION.weave).toFixed(2)}px)`;
  flicker.style.opacity = (Math.random() * MOTION.flicker).toFixed(3);
  clearDust();
  if (time >= nextDust) {
    showDust();
    nextDust = time + between(...MOTION.dustEvery);
  }
}

/* ---------- 재생 ---------- */

const pointer = { x: 0, y: 0 };
const lean = { x: 0, y: 0, vx: 0, vy: 0 };
let clock = 0; // 멈춘 시간은 빼고 흐른 시간(초)
let last = 0;
let filmTick = 0;
let frame = 0;
let onScreen = true;
let paused = reduced.matches;

function springStep(axis, dt) {
  const v = axis === "x" ? "vx" : "vy";
  const { stiffness, damping } = MOTION.spring;
  lean[v] += (stiffness * (pointer[axis] - lean[axis]) - damping * lean[v]) * dt;
  lean[axis] += lean[v] * dt;
}

function render() {
  drawCube(
    MOTION.startYaw + (clock / MOTION.turnSeconds) * 360 + lean.x * MOTION.tilt,
    MOTION.pitch + lean.y * MOTION.tilt,
  );
}

function loop(now) {
  frame = requestAnimationFrame(loop);
  const dt = Math.min((now - last) / 1000, 1 / 30);
  last = now;
  clock += dt;
  springStep("x", dt);
  springStep("y", dt);
  render();
  const tick = Math.floor(clock * MOTION.filmFps);
  if (tick !== filmTick) {
    filmTick = tick;
    filmFrame(clock);
  }
}

// 일시정지는 뒤 배경 영상만 멈춘다. 정육면체와 필름 질감은 화면에 보이는 동안 계속 움직인다
function sync() {
  const run = onScreen && !reduced.matches;
  if (run && !frame) {
    last = performance.now();
    frame = requestAnimationFrame(loop);
  } else if (!run && frame) {
    cancelAnimationFrame(frame);
    frame = 0;
    clearDust();
  }
  if (onScreen && !paused) video.play().catch(() => {}); // 자동 재생이 막히면 정지 사진이 그대로 보인다
  else video.pause();
  // 재생 중이면 일시정지 아이콘, 멈췄으면 재생 아이콘.
  // 아이콘을 새로 그리면 누른 요소가 사라져 히어로가 한 번 더 바꾸므로, 둘 다 두고 보이기만 바꾼다
  toggle.classList.toggle("is-paused", paused);
  toggle.setAttribute("aria-label", paused ? "배경 영상 재생" : "배경 영상 일시정지");
}

makeGrain();
render();

video.addEventListener("playing", () => video.classList.add("is-ready"), { once: true });

const lastLine = edges.find(({ line }) => line.style.getPropertyValue("--order") === "2").line;
lastLine.addEventListener("animationend", () => cube.classList.add("is-drawn"), { once: true });

function togglePlay() {
  paused = !paused;
  sync();
}

// 버튼과 링크를 뺀 히어로 빈 곳을 눌러도 재생과 멈춤이 바뀐다
toggle.addEventListener("click", togglePlay);
hero.addEventListener("click", (e) => {
  if (!e.target.closest("button, a")) togglePlay();
});

// 히어로를 보고 있을 때 스페이스바로 재생과 멈춤을 바꾼다(영상 플레이어처럼).
// 버튼이나 링크에 초점이 있으면 그 요소의 스페이스바 동작을 그대로 둔다
addEventListener("keydown", (e) => {
  if (e.code !== "Space" || e.repeat || e.altKey || e.ctrlKey || e.metaKey) return;
  if (e.target.closest?.("button, a, input, textarea, select, [contenteditable]")) return;
  if (!menu.hidden || scrollY > hero.offsetHeight / 2) return;
  e.preventDefault(); // 아래로 넘어가지 않게
  togglePlay();
});

reduced.addEventListener("change", () => {
  paused = reduced.matches;
  sync();
});

if (matchMedia("(hover: hover)").matches) {
  hero.addEventListener("pointermove", (e) => {
    pointer.x = (e.clientX / innerWidth) * 2 - 1;
    pointer.y = -((e.clientY / innerHeight) * 2 - 1);
  });
  hero.addEventListener("pointerleave", () => {
    pointer.x = pointer.y = 0;
  });
}

/* ---------- 로고가 왼쪽 위로 ---------- */

// 로고 상자의 크기. 정육면체가 상자보다 조금 작아서, 보이는 선이 여백에 맞도록 살짝 바깥으로 둔다
const dockSize = () => Math.min(Math.max(innerWidth * 0.085, 88), 150);

function placeLogo() {
  if (!hero.classList.contains("is-docked")) return;
  const size = dockSize();
  const edge = hero.querySelector(".hero__role").offsetLeft; // 왼쪽 아래 문구와 같은 여백
  // 상자 안에서 선이 시작하는 만큼 당겨, 보이는 선이 아래 문구와 같은 여백에 서게 한다
  const x = edge - size * 0.2 - logo.offsetLeft;
  const y = edge - size * 0.15 - logo.offsetTop;
  logo.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) scale(${(size / logo.offsetWidth).toFixed(4)})`;
}

// 같은 창에서 오프닝을 이미 봤으면 다시 보여 주지 않는다
const SEEN = "taeo-intro-seen-v1";
const store = {
  get: () => { try { return sessionStorage.getItem(SEEN); } catch { return null; } },
  set: () => { try { sessionStorage.setItem(SEEN, "1"); } catch {} },
};

function dock() {
  if (hero.classList.contains("is-docked")) return;
  hero.classList.add("is-docked");
  placeLogo();
  store.set();
}

if (store.get()) {
  hero.classList.add("is-instant"); // 움직임 없이 바로 제자리에
  dock();
  requestAnimationFrame(() => requestAnimationFrame(() => hero.classList.remove("is-instant")));
} else {
  setTimeout(dock, MOTION.dockAfter * 1000);
}
addEventListener("resize", placeLogo);

/* ---------- 메뉴 ---------- */

const menuButton = document.querySelector(".menu-button");
const menu = document.querySelector("#menu");
const menuList = menu.querySelector(".menu__list");

// 메뉴는 프로젝트 카드에서 만든다. 카드를 고치면 메뉴도 같이 바뀐다
const links = [{ title: "전체 프로젝트", href: "#works", note: "ALL" }];
document.querySelectorAll(".works .work a[href]").forEach((a) => {
  links.push({ title: a.querySelector("h3").textContent, href: a.getAttribute("href"), out: a.target === "_blank" });
});
links.push({ title: "소개", href: "#about" });
menuList.innerHTML = links
  .map(
    ({ title, href, note, out }, i) =>
      `<li style="--i: ${i}"><a href="${href}"${out ? ' target="_blank" rel="noopener"' : ""}><span class="menu__no">${String(i + 1).padStart(2, "0")}</span>${title}${note ? ` <small>${note}</small>` : out ? " <small>BEHANCE ↗</small>" : ""}</a></li>`,
  )
  .join("");

function setMenu(open) {
  menu.hidden = !open;
  menuButton.setAttribute("aria-expanded", String(open));
  menuButton.querySelector(".menu-button__label").textContent = open ? "CLOSE" : "MENU";
  menuButton.setAttribute("aria-label", open ? "메뉴 닫기" : "메뉴 열기");
  document.documentElement.classList.toggle("has-menu", open);
  if (open) menuList.querySelector("a").focus();
}

setMenu(false);
menuButton.addEventListener("click", () => setMenu(menu.hidden));
menuList.addEventListener("click", (e) => {
  if (e.target.closest("a")) setMenu(false);
});
addEventListener("keydown", (e) => {
  if (e.key === "Escape" && !menu.hidden) {
    setMenu(false);
    menuButton.focus();
  }
});

// 프로젝트로 내려가는 동안 로고는 절반 속도로 올라가며 옅어지고, 화면은 어두워진다
addEventListener(
  "scroll",
  () => {
    const t = Math.min(Math.max(scrollY / hero.offsetHeight, 0), 1);
    content.style.transform = reduced.matches ? "" : `translateY(${(t * hero.offsetHeight * 0.5).toFixed(1)}px)`;
    content.style.opacity = (1 - t).toFixed(3);
    gate.style.opacity = (1 - t * t).toFixed(3);
  },
  { passive: true },
);

new IntersectionObserver(([entry]) => {
  onScreen = entry.intersectionRatio > 0; // 끝만 맞닿은 때는 멈춘다
  sync();
}).observe(hero);
