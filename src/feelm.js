// 흐름 전체를 0~100으로 두고, 스크롤 위치가 곧 시간이 된다. 위로 올리면 그대로 되감긴다.
// 화면에 나오는 때를 바꾸려면 아래 숫자만 고친다.
const STEPS = [
  { from: 0, jump: 1, still: 13 }, // OTT 고르기
  { from: 18, jump: 22, still: 39 }, // 기분 적기
  { from: 46, jump: 50.5, still: 54 }, // 고르는 과정
  { from: 78, jump: 89, still: 91 }, // 추천 결과
];
const FOLLOW = 0.16; // 스크롤을 따라가는 빠르기(1이면 즉시)
const RESULT_SCROLL = 80; // 결과 화면 본문이 밀려 올라가는 거리(px)

const EASE = "cubic-bezier(0.35, 0, 0.2, 1)";

/* ---------- 휴대폰 화면 ---------- */

function createPhone() {
  const el = document.querySelector("#phone").content.firstElementChild.cloneNode(true);
  const $ = (s) => el.querySelector(s);
  const $$ = (s) => [...el.querySelectorAll(s)];
  const animations = [];

  // points: [[시점, 값], …]. 한 요소의 한 속성에는 한 번만 쓴다
  const track = (node, property, points) => {
    const frames = points.map(([at, value]) => ({ offset: at / 100, [property]: value, easing: EASE }));
    if (points[0][0] > 0) frames.unshift({ offset: 0, [property]: points[0][1] });
    if (points.at(-1)[0] < 100) frames.push({ offset: 1, [property]: points.at(-1)[1] });
    const animation = node.animate(frames, { duration: 1000, fill: "both" });
    animation.pause();
    animations.push(animation);
  };
  const fade = (node, inAt, outAt, length = 1.4) =>
    track(node, "opacity", [
      ...(inAt === null ? [[0, 1]] : [[inAt, 0], [inAt + length, 1]]),
      ...(outAt === undefined ? [] : [[outAt, 1], [outAt + length, 0]]),
    ]);
  const rise = (node, at) => {
    fade(node, at, undefined, 2);
    track(node, "transform", [[at, "translateY(18px)"], [at + 2, "translateY(0)"]]);
  };

  // 1 OTT 고르기
  fade($('[data-view="ott"]'), null, 15.5);
  fade($('[data-ott="netflix"] b'), 5, undefined, 0.5);
  fade($('[data-ott="tving"] b'), 9, undefined, 0.5);
  fade($('[data-go="any"]'), null, 5, 0.6);
  fade($('[data-go="done"]'), 5, undefined, 0.6);

  // 2 기분 적기
  fade($('[data-view="input"]'), 17.5, 28);
  track($("[data-chip]"), "color", [[25.5, "#a1a1aa"], [26, "#f4f4f5"]]);
  track($("[data-chip]"), "backgroundColor", [[25.5, "#1c1c1e"], [26, "#3a3a3d"]]);
  fade($('[data-view="direction"]'), 29.5, 44.5);
  $$('[data-view="direction"] [data-rise]').forEach((node, i) => {
    track(node, "transform", [[30.5 + i * 0.5, "translateY(18px)"], [32.5 + i * 0.5, "translateY(0)"]]);
    track(node, "opacity", [
      [30.5 + i * 0.5, 0],
      [32.5 + i * 0.5, 1],
      ...(node.dataset.choice === "off" ? [[38, 1], [39, 0.4]] : []),
    ]);
  });
  fade($('[data-choice="on"] b'), 37.5, undefined, 0.5);
  fade($(".dots"), 38.5, undefined, 0.8);
  fade($("[data-skip]"), 33, 37.8, 1);
  fade($("[data-finding]"), 39, undefined, 1.2);

  // 3 고르는 과정. 자리와 크기는 Figma F1 화면의 값
  fade($('[data-view="picking"]'), 46, 79);
  fade($("[data-comparing]"), null, 74.5, 0.8);
  fade($("[data-chosen]"), 75.3, undefined, 0.8);
  const place = (x, y, scale, rotate = 0) => `translate(${x}px, ${y}px) rotate(${rotate}deg) scale(${scale})`;
  const slots = [
    [0, 0, 0.625, 0],
    [-95, -95, 0.583, -4],
    [100, -102, 0.567, 6],
    [-97, 96, 0.583, 4],
  ];
  const looks = slots.map((_, i) => ({ start: 51.5 + i * 5.4, end: 51.5 + i * 5.4 + 4.6 }));
  slots.forEach(([x, y, scale, rotate], i) => {
    const card = $(`[data-card="${i}"]`);
    const { start, end } = looks[i];
    const near = place(x * 0.8, y * 0.85, i === 0 ? 0.742 : scale * 1.22);
    track(card, "transform", [
      [46.5 + i * 0.5, place(x, y + 24, scale, rotate)],
      [49.5 + i * 0.5, place(x, y, scale, rotate)],
      [start, place(x, y, scale, rotate)],
      [start + 1, near],
      [end, near],
      [end + 1, place(x * 1.2, y * 1.2 + 20, scale * 0.8, rotate)],
    ]);
    // 다른 후보를 읽는 동안에는 옅어진다
    const dim = [];
    looks.slice(0, i).forEach((look, k) => {
      if (k === 0) dim.push([look.start, 1], [look.start + 1, 0.6]);
    });
    track(card, "opacity", [[46.5 + i * 0.5, 0], [49.5 + i * 0.5, 1], ...dim, ...(i ? [[start, 0.6], [start + 1, 1]] : []), [end, 1], [end + 1, 0]]);
    track(card, "zIndex", [[start, 1], [start + 0.01, 3]]);

    fade(card.querySelector("b"), start, end, 0.7);
    fade($(`[data-why="${i}"]`), start + 0.3, end, 0.7);
  });
  track(
    $(".gauge i"),
    "transform",
    looks.flatMap(({ start, end }) => [[start + 0.3, "scaleX(1)"], [end, "scaleX(0)"], [end + 0.1, "scaleX(0)"], [end + 0.2, "scaleX(1)"]]).slice(0, -2),
  );
  fade($(".gauge"), 51.5, 72.3, 0.5);

  // 남은 한 편은 가운데로 왔다가, 그대로 결과 화면의 포스터가 된다
  const pick = $('[data-card="pick"]');
  const last = looks.at(-1).end;
  track(pick, "transform", [
    [48.5, place(99, 110, 0.608, -4)],
    [51.5, place(99, 86, 0.608, -4)],
    [last + 0.8, place(99, 86, 0.608, -4)],
    [last + 3, place(0, 0, 1)],
    [78.5, place(0, 0, 1)],
    [81.5, place(0, -85, 1)],
    [93, place(0, -85, 1)],
    [98, place(0, -85 - RESULT_SCROLL, 1)],
  ]);
  track(pick, "opacity", [[48.5, 0], [51.5, 1], [52.5, 0.6], [last, 0.6], [last + 1, 1]]);
  fade($('[data-card="pick"] b'), 75, undefined, 0.8);
  track($("[data-title]"), "transform", [[80, "translateY(0)"], [82, "translateY(-27px)"]]);
  fade($("[data-meta]"), 81.5);

  // 4 추천 결과
  const result = $('[data-view="result"]');
  fade(result, 79.5);
  track(result, "transform", [[93, "translateY(0)"], [98, `translateY(-${RESULT_SCROLL}px)`]]);
  $$('[data-view="result"] [data-rise]').forEach((node, i) => rise(node, 81 + i));
  track($(".bar"), "transform", [[84.5, "translateY(102px)"], [87, "translateY(0)"]]);

  // 오브제는 모든 화면을 이어 준다
  const orb = (x, y, size) => `translate(${x}px, ${y}px) scale(${size / 115})`;
  track($(".orb"), "transform", [
    [28, orb(195, 170, 115)],
    [31, orb(195, 145, 110)],
    [44.5, orb(195, 145, 110)],
    [47.5, orb(195, 92, 40)],
    [78.5, orb(195, 92, 40)],
    [81.5, orb(37, 95, 31)],
    [93, orb(37, 95, 31)],
    [98, orb(37, 95 - RESULT_SCROLL, 31)],
  ]);

  // 손끝: [누르는 시점, x, y]. 누르기 전에 와서 멈추고, 누를 때 작아진다
  const taps = [[5, 117, 386], [9, 196, 386], [14, 195, 524], [25.5, 136, 384], [37.5, 195, 380]];
  const at = (x, y, scale = 1) => `translate(${x}px, ${y}px) scale(${scale})`;
  track($(".touch"), "transform", taps.flatMap(([t, x, y]) => [[t - 1.4, at(x, y)], [t, at(x, y, 0.78)], [t + 0.7, at(x, y)]]));
  track($(".touch"), "opacity", [[2, 0], [3, 1], [15, 1], [16, 0], [22, 0], [23.5, 1], [26.5, 1], [27.5, 0], [34.5, 0], [35.8, 1], [38.5, 1], [39.5, 0]]);

  return {
    el,
    seek(position) {
      for (const animation of animations) animation.currentTime = position * 9.9999;
    },
  };
}

// 휴대폰을 자리 크기에 맞춘다
const fit = new ResizeObserver((entries) => {
  for (const { target, contentRect } of entries) {
    target.style.setProperty("--scale", Math.min(contentRect.height / 862, contentRect.width / 408).toFixed(4));
  }
});

/* ---------- 스크롤 ---------- */

const flow = document.querySelector("#flow");
const slot = document.querySelector("#slot");
const steps = [...document.querySelectorAll(".step")];
const buttons = [...document.querySelectorAll(".nav button")];
const stepEnd = (i) => STEPS[i + 1]?.from ?? 100;

function play() {
  const phone = createPhone();
  slot.append(phone.el);
  fit.observe(slot);

  const range = () => flow.offsetHeight - innerHeight;
  const target = () => Math.min(Math.max((-flow.getBoundingClientRect().top / range()) * 100, 0), 100);
  let now = target();
  let frame = 0;
  let last = 0;
  let shown = -1;

  function draw() {
    phone.seek(now);
    const current = STEPS.findLastIndex(({ from }) => now >= from);
    buttons.forEach((button, i) => {
      const fill = (now - STEPS[i].from) / (stepEnd(i) - STEPS[i].from);
      button.style.setProperty("--fill", Math.min(Math.max(fill, 0), 1).toFixed(3));
    });
    if (current === shown) return;
    shown = current;
    steps.forEach((step, i) => {
      step.classList.toggle("is-on", i === current);
      step.classList.toggle("is-past", i < current);
      buttons[i].toggleAttribute("aria-current", i === current);
      if (i === current) buttons[i].setAttribute("aria-current", "step");
    });
  }

  function tick(time) {
    const gap = target() - now;
    const frames = Math.min((time - last) / 16.7, 4);
    last = time;
    now = Math.abs(gap) < 0.01 ? now + gap : now + gap * (1 - (1 - FOLLOW) ** frames);
    draw();
    frame = now === target() ? 0 : requestAnimationFrame(tick);
  }

  const wake = () => {
    if (frame) return;
    last = performance.now();
    frame = requestAnimationFrame(tick);
  };

  buttons.forEach((button, i) =>
    button.addEventListener("click", () => {
      const top = flow.getBoundingClientRect().top + scrollY + (STEPS[i].jump / 100) * range();
      scrollTo({ top, behavior: "smooth" });
    }),
  );
  addEventListener("scroll", wake, { passive: true });
  addEventListener("resize", wake);
  draw();
}

// 움직임 줄이기: 단계마다 대표 장면 하나를 멈춘 채로 보여 준다
function lay() {
  document.documentElement.classList.add("is-static");
  steps.forEach((step, i) => {
    const phone = createPhone();
    const place = document.createElement("div");
    place.className = "slot";
    place.append(phone.el);
    step.append(place);
    phone.seek(STEPS[i].still);
    fit.observe(place);
  });
}

/* ---------- 종이 입자 ---------- */

function makePaper() {
  const c = document.createElement("canvas");
  c.width = c.height = 256;
  const ctx = c.getContext("2d");
  const img = ctx.createImageData(256, 256);
  for (let p = 0; p < img.data.length; p += 4) {
    const n = (Math.random() + Math.random() + Math.random()) / 1.5 - 1;
    img.data[p] = img.data[p + 1] = img.data[p + 2] = n > 0 ? 255 : 40;
    img.data[p + 3] = Math.abs(n) * 34;
  }
  ctx.putImageData(img, 0, 0);
  document.querySelector(".paper").style.backgroundImage = `url(${c.toDataURL()})`;
}

const reduced = matchMedia("(prefers-reduced-motion: reduce)");
makePaper();
if (reduced.matches) lay();
else play();
reduced.addEventListener("change", () => location.reload());

// 기회, 문제와 가설, 성과: 화면에 들어오면 떠오르고, 이용 흐름 막대가 자란다
const seen = new IntersectionObserver(
  (entries) => {
    for (const e of entries) {
      if (!e.isIntersecting) continue;
      e.target.classList.add("is-in");
      seen.unobserve(e.target);
    }
  },
  { threshold: 0.2 },
);
document.querySelectorAll(".reveal").forEach((el) => seen.observe(el));
