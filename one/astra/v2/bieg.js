// Jedna próbka na 50 m. Odchylenia tempa sumują się do zera w każdym bloku.
const pace = [252, 247, 253, 248],
  samples = [];
function segment(n, seconds, hr) {
  for (let j = 0; j < n; j++) {
    const t = (j + 0.5) / n;
    samples.push({
      s:
        seconds +
        Math.round(6 * Math.sin(t * 12.56637) + 3 * Math.sin(t * 31.416)),
      h: Math.round(hr + 6 * Math.sin(t * 4 - 1.6) + 2 * Math.sin(j * 2)),
    });
  }
}
segment(40, 320, 135);
pace.forEach((s, i) => {
  segment(20, s, 163 + i * 2);
  segment(10, 300, 150 + i);
});
segment(40, 320, 139);
const clock = (s) =>
  Math.floor(s / 60) + ":" + String(Math.round(s) % 60).padStart(2, "0");
const total = samples.reduce((n, x) => n + x.s, 0) / 20;
const avg = Math.round(
  samples.reduce((n, x) => n + x.h * x.s, 0) / (20 * total),
);
const metrics = [
  ["Dystans", "10,00", "km"],
  ["Czas", clock(total), "min"],
  ["Śr. tempo", clock(total / 10), "/km"],
  ["Śr. tętno", avg, "bpm"],
];
$(".metrics").innerHTML = metrics
  .map(
    ([l, v, u], i) =>
      `<div>${icon(["route", "timer", "gauge", "heart"][i])}${l}<br><b>${v}</b> ${u}</div>`,
  )
  .join("");
const limits = [0, 125, 145, 160, 172, 220];
for (let i = 1; i <= 5; i++) {
  const sec =
    samples
      .filter((x) => x.h >= limits[i - 1] && x.h < limits[i])
      .reduce((n, x) => n + x.s, 0) / 20;
  $("#zones").innerHTML +=
    `<div class="between">Z${i} · ${["<125", "125–144", "145–159", "160–171", "≥172"][i - 1]} bpm <strong>${clock(sec)}</strong></div><progress aria-label="Strefa ${i}" value="${sec}" max="${total}"></progress>`;
}
const seek = $("#seek"),
  mapCanvas = $(".map canvas"),
  graphCanvas = $(".graph canvas");
const km = (i) => (i / 20).toFixed(2).replace(".", ",") + " km";
const css = (k) =>
  getComputedStyle(root)
    .getPropertyValue("--" + k)
    .trim();
const fields = {
  s: ["Tempo", "/km", 340, 220],
  h: ["Tętno", "bpm", 120, 180],
  z: ["Wysokość", "m", 80, 120],
  c: ["Kadencja", "spm", 150, 200],
  w: ["Moc", "W", 180, 400],
  l: ["Długość kroku", "cm", 90, 150],
};
const fmt = (k, n) => (k === "s" ? clock(Math.round(n)) : Math.round(n));
samples.forEach((v, i) => {
  v.z = Math.round(98 + 8 * Math.sin(i * 0.09) + 4 * Math.cos(i * 0.17));
  v.c = Math.round(162 + (330 - v.s) * 0.27 + 2 * Math.cos(i * 0.7));
  v.l = Math.round(6000000 / (v.c * v.s));
  v.w = Math.round(228 + (320 - v.s) * 1.78 + 21 * Math.cos(i * 0.09));
});
const climb = samples.reduce(
  (sum, x, i) => sum + Math.max(0, x.z - (samples[i - 1] || x).z),
  0,
);
$(".metrics").innerHTML +=
  "<div>" + icon("mountain") + "Podejścia<br><b>" + climb + "</b> m</div>";
const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
path.setAttribute(
  "d",
  "M218 208 L263 136 Q271 124 290 124 L315 124 L346 99 L403 115 Q422 120 448 102 L510 58 L558 68 L582 46 L674 70 L680 104 L740 122 L772 104 L798 142 L779 164 L743 163 L694 192 L631 181 Q605 180 584 206 L537 265 L465 255 L437 230 L350 201 L293 236 L251 220 Z",
);
const distance = path.getTotalLength();
const pts = Array.from({ length: 201 }, (_, i) =>
  path.getPointAtLength((distance * i) / 200),
);
let zoom = 1,
  dx = 0,
  dy = 0,
  scale = 1,
  lo = 0,
  hi = 200,
  playing = false,
  anim,
  zoomFrame,
  drag,
  position = 94;
const cache = document.createElement("canvas"),
  chartBase = document.createElement("canvas");
function city(c, w, h) {
  const day = light();
  const fill = day ? "#e4e0d5" : "#161b20",
    road = day ? "#fffdf5" : "#363d46",
    major = day ? "#fbfaf5" : "#51565e",
    park = day ? "#c2d5b9" : "#243a32";
  c.fillStyle = fill;
  c.fillRect(0, 0, w, h);
  c.translate(w / 2 + dx, h / 2 + dy);
  c.scale(scale, scale);
  c.translate(-505, -155);
  let seed = 134;
  function rand() {
    return (seed = (seed * 16807) % 2147483647) / 2147483647;
  }
  function stroke(d, color, width) {
    c.strokeStyle = color;
    c.lineWidth = width;
    c.stroke(new Path2D(d));
  }
  for (let x = -600; x < 1700; x += 160)
    for (let y = -480; y < 800; y += 130) {
      // Pomijamy rysowanie niewidocznych dzielnic, zachowując układ przy zmianie skali.
      const [left, top] = xy({ x, y });
      if (
        left > w ||
        top > h ||
        left + 160 * scale < 0 ||
        top + 130 * scale < 0
      ) {
        for (let skip = 0; skip < 397; skip++) rand();
        continue;
      }
      c.save();
      c.beginPath();
      c.rect(x, y, 160, 130);
      c.clip();
      c.translate(x + 80, y + 65);
      c.rotate(rand() * 0.9 - 0.45);
      for (let i = -120; i <= 120; i += 24)
        for (let j = -120; j <= 120; j += 14) {
          c.fillStyle = rand() < 0.065 ? park : day ? "#d8d3c7" : "#222831";
          c.fillRect(i + 1, j + 1, 22, 12);
          c.strokeStyle = road;
          c.lineWidth = 0.85;
          c.strokeRect(i, j, 24, 14);
          c.fillStyle = fill;
          c.fillRect(i + 4, j + 4, rand() * 13, 5);
        }
      c.restore();
    }
  const river =
    "M-650 180 Q-100 -120 142 175 Q202 269 308 176 C390 94 445 257 564 145 S735 253 880 87 S1370 300 1800 50";
  stroke(river, park, 63);
  stroke(river, day ? "#96cbd4" : "#0a283a", 37);
  for (const d of [
    "M-300 85L300 124L424 124L660 -46",
    "M-200 370L290 236L500 78L630 -50",
    "M490 400L580 208L800 -5",
    "M200 390L420 320L740 122L990 45",
    "M0 22L346 99L550 42L900 112L1500 56",
    "M120 405L263 136L310 -15",
    "M630 -70L680 104L867 404",
    "M-400 103L0 148L350 201L537 265L960 305L1500 180",
    "M795 440L798 142L1040 -100",
  ]) {
    stroke(d, fill, 7);
    stroke(d, major, 3);
  }
  c.lineJoin = c.lineCap = "round";
  stroke(
    path.getAttribute("d"),
    day ? "#fff" : "#0c0f13",
    10 / Math.sqrt(zoom),
  );
  const key = $("#color").value;
  const palette = day
    ? ["#216977", "#bc6c0a", "#df3905", "#972040"]
    : ["#76cdd6", "#ffce71", "#ff6925", "#ff4261"];
  for (let i = 0; i < 200; i++) {
    const v = samples[i];
    c.strokeStyle =
      palette[
        key === "s"
          ? v.s > 310
            ? 0
            : v.s > 270
              ? 1
              : v.s > 250
                ? 2
                : 3
          : v.h < 145
            ? 0
            : v.h < 160
              ? 1
              : v.h < 170
                ? 2
                : 3
      ];
    c.beginPath();
    c.moveTo(pts[i].x, pts[i].y);
    c.lineTo(pts[i + 1].x, pts[i + 1].y);
    c.lineWidth = 5 / Math.sqrt(zoom);
    c.stroke();
  }
  c.font = "bold 10px Arial";
  c.textAlign = "center";
  for (const [x, y, n] of [
    [225, 57, "P A R K   P Ó Ł N O C N Y"],
    [370, 278, "P O W I Ś L E"],
    [682, 254, "B U L W A R Y"],
    [525, 126, "W Y S P A"],
    [878, 206, "P R Z Y S T A Ń"],
  ]) {
    c.lineWidth = 3;
    c.strokeStyle = fill;
    c.strokeText(n, x, y);
    c.fillStyle = day ? "#514c43" : "#c3caca";
    c.fillText(n, x, y);
  }
}
function resizeBase(canvas, base) {
  canvas.width = base.width = canvas.clientWidth * 2;
  canvas.height = base.height = canvas.clientHeight * 2;
}
function xy(pt) {
  return [
    cache.width / 4 + dx + (pt.x - 505) * scale,
    cache.height / 4 + dy + (pt.y - 155) * scale,
  ];
}
function rebuild() {
  const w = cache.width / 2,
    h = cache.height / 2;
  if (!w) return;
  $(".map").classList.toggle("zoomed", zoom > 1);
  scale = Math.min(w / 690, h / 338) * zoom;
  const c = cache.getContext("2d");
  c.setTransform(2, 0, 0, 2, 0, 0);
  city(c, w, h);
  $$("#markers button").forEach((b, k) => {
    const [x, y] = xy(pts[k * 20]);
    b.style.left = x + "px";
    b.style.top = y + "px";
    b.hidden =
      (w < 650 && zoom < 1.6 && k % 2 === 1) ||
      x < 0 ||
      y < 0 ||
      x > w ||
      y > h;
  });
  drawDot();
}
function drawDot() {
  const c = mapCanvas.getContext("2d");
  c.drawImage(cache, 0, 0);
  const [x, y] = xy(pts[position]);
  const mini = $("#mini").getContext("2d");
  mini.resetTransform();
  mini.clearRect(0, 0, 288, 120);
  mini.translate(-88, -10);
  mini.scale(0.46, 0.46);
  mini.lineWidth = 7;
  mini.strokeStyle = css("soft");
  mini.stroke(new Path2D(path.getAttribute("d")));
  mini.fillStyle = css("accent");
  mini.beginPath();
  mini.arc(pts[position].x, pts[position].y, 21, 0, 7);
  mini.fill();
  $$("#markers button").forEach((b, k) => {
    if (k * 20 === position) b.setAttribute("aria-current", "location");
    else b.removeAttribute("aria-current");
  });
  for (const [r, color] of [
    [18, "#ff632766"],
    [10, "#fff"],
    [6, "#fa5115"],
  ]) {
    c.beginPath();
    c.arc(x * 2, y * 2, r * 2, 0, 7);
    c.fillStyle = color;
    c.fill();
  }
}
function setZoom(next) {
  cancelAnimationFrame(zoomFrame);
  const start = performance.now(),
    from = zoom,
    to = Math.max(1, Math.min(next, 4));
  const initialX = dx,
    initialY = dy;
  function tick(now) {
    const t = reduced.matches ? 1 : Math.min(1, (now - start) / 270);
    zoom = from + (to - from) * (1 - (1 - t) ** 3);
    const factor = (zoom - 1) / Math.max(0.001, from - 1);
    dx = from === 1 ? 0 : initialX * factor;
    dy = from === 1 ? 0 : initialY * factor;
    if (t < 1) {
      $("#surface").style.transform = "scale(" + zoom / from + ")";
      zoomFrame = requestAnimationFrame(tick);
    } else {
      $("#surface").style.transform = "";
      rebuild();
    }
  }
  zoomFrame = requestAnimationFrame(tick);
}
$("#plus").onclick = () => setZoom(zoom * 1.65);
$("#minus").onclick = () => setZoom(zoom / 1.65);
$("#reset").onclick = () => setZoom(1);
mapCanvas.onpointerdown = (e) => {
  if (zoom <= 1) return;
  mapCanvas.setPointerCapture(e.pointerId);
  drag = [e.clientX - dx, e.clientY - dy];
};
let pendingFrame;
mapCanvas.onpointermove = (e) => {
  if (!drag) return;
  const bound = (v, max) => Math.max(-max, Math.min(max, v));
  dx = bound(e.clientX - drag[0], 320 * scale);
  dy = bound(e.clientY - drag[1], 145 * scale);
  cancelAnimationFrame(pendingFrame);
  pendingFrame = requestAnimationFrame(rebuild);
};
mapCanvas.onlostpointercapture = () => (drag = null);
for (let k = 0; k < 10; k++) {
  const b = document.createElement("button");
  b.textContent = k || "S";
  b.setAttribute("aria-label", k ? k + " km" : "Start");
  b.onclick = () => {
    stop();
    if (k * 20 < lo || k * 20 > hi) range(0, 200);
    show(k * 20);
  };
  $("#markers").append(b);
}
function color(redraw = true) {
  $(".legend").textContent =
    $("#color").value === "s"
      ? "Spokojnie   ━   Szybko"
      : "Niższe   ━   Wyższe";
  if (redraw) rebuild();
}
$("#color").onchange = color;
color(false);
const first = $("#first"),
  second = $("#second");
for (const s of [first, second])
  for (const [k, [n]] of Object.entries(fields)) s.add(new Option(n, k));
second.value = "h";
function graph() {
  const c = chartBase.getContext("2d"),
    w = chartBase.width / 2,
    h = chartBase.height / 2;
  if (!w) return;
  c.setTransform(2, 0, 0, 2, 0, 0);
  c.clearRect(0, 0, w, h);
  c.font = "12px Arial";
  for (let i = 0; i <= 4; i++) {
    let y = 14 + ((h - 44) * i) / 4;
    c.fillStyle = css("line");
    c.fillRect(42, y, w - 84, 1);
    c.fillStyle = css("soft");
    c.textAlign = "center";
    c.fillText(
      ((lo + ((hi - lo) * i) / 4) / 20).toFixed(2).replace(".", ","),
      42 + ((w - 84) * i) / 4,
      h - 6,
    );
  }
  [first.value, second.value].forEach((key, j) => {
    if (!key) return;
    let [, , min, max] = fields[key];
    const col = css(j ? "blue" : "accent");
    c.fillStyle = col;
    c.textAlign = j ? "right" : "left";
    for (let n = 0; n <= 4; n++)
      c.fillText(
        fmt(key, max + ((min - max) * n) / 4),
        j ? w : 0,
        18 + ((h - 44) * n) / 4,
      );
    c.beginPath();
    for (let n = lo; n <= hi; n++) {
      const x = 42 + ((w - 84) * (n - lo)) / (hi - lo),
        y =
          14 +
          ((h - 44) * (max - samples[Math.min(n, hi - 1)][key])) / (max - min);
      c.lineTo(x, y);
    }
    c.strokeStyle = col;
    c.lineWidth = j ? 1.8 : 2.4;
    c.stroke();
    if (!j) {
      c.lineTo(w - 42, h - 30);
      c.lineTo(42, h - 30);
      c.closePath();
      const g = c.createLinearGradient(0, 0, 0, h);
      g.addColorStop(0, col + "66");
      g.addColorStop(1, col + "00");
      c.fillStyle = g;
      c.fill();
    }
  });
}
function show(i) {
  position = Math.min(hi, Math.max(lo, i));
  seek.value = position;
  $("#km").textContent = km(position);
  const x = samples[Math.min(hi - 1, position)];
  $("#read").innerHTML =
    "<b>" +
    km(position) +
    "</b>" +
    [first.value, second.value]
      .filter(Boolean)
      .map(
        (k) =>
          `<span>${fields[k][0]} <b>${fmt(k, x[k])} ${fields[k][1]}</b></span>`,
      )
      .join("");
  seek.setAttribute("aria-valuetext", $("#read").innerText);
  const c = graphCanvas.getContext("2d");
  c.drawImage(chartBase, 0, 0);
  c.fillStyle = css("ink");
  c.fillRect(
    84 + ((chartBase.width - 168) * (position - lo)) / (hi - lo),
    10,
    3,
    chartBase.height - 60,
  );
  drawDot();
}
for (const s of [first, second])
  s.onchange = () => {
    if (first.value === second.value) second.value = "";
    graph();
    show(position);
    flash($(".graph"));
  };
seek.oninput = () => {
  stop();
  show(+seek.value);
};
seek.onpointermove = (e) => {
  if (e.pointerType === "mouse" && !e.buttons && !playing)
    show(lo + Math.round(((hi - lo) * e.offsetX) / seek.clientWidth));
};
const from = $("#from"),
  to = $("#to");
for (let i = 0; i <= 200; i += 10) {
  if (i < 200) from.add(new Option(km(i), i));
  if (i > 0) to.add(new Option(km(i), i));
}
function range(a, b) {
  stop();
  lo = a;
  hi = b;
  seek.min = lo;
  seek.max = hi;
  from.value = a;
  to.value = b;
  const t = samples.slice(a, b).reduce((sum, x) => sum + x.s, 0) / 20;
  $("#fragment").textContent =
    km(b - a) +
    " · " +
    clock(Math.round(t)) +
    " · " +
    clock(Math.round((t * 20) / (b - a))) +
    " /km";
  graph();
  show(Math.round((a + b) / 2));
}
from.onchange = () => range(+from.value, Math.max(+from.value + 10, hi));
to.onchange = () => range(Math.min(lo, +to.value - 10), +to.value);
$("#all").onclick = () => range(0, 200);
pace.forEach((s, i) => {
  const b = document.createElement("button");
  const k = 40 + i * 30;
  const hr = Math.round(
    samples.slice(k, k + 20).reduce((n, x) => n + x.h * x.s, 0) / (s * 20),
  );
  b.innerHTML = `<span>0${i + 1}</span><b>${clock(s)} /km</b><span>${hr} bpm</span><em>${s > 250 ? "+" : ""}${s - 250} s</em>${icon("arrow-up-right")}`;
  b.onclick = () => {
    range(k, k + 20);
    $(".plot").scrollIntoView({ block: "center" });
  };
  $("#laps").append(b);
});
function stop() {
  playing = false;
  cancelAnimationFrame(anim);
  $("#play").innerHTML = icon("play");
  $("#play").setAttribute("aria-label", "Odtwórz trasę");
}
function award(title, desc) {
  $("#award").textContent = title;
  $("#subtitle").textContent = desc;
  $("#win").showModal();
}
$("#record").onclick = () =>
  award("4:07 /km", "Najszybsze powtórzenie tego treningu · odcinek 2.");
$("#play").onclick = () => {
  if (playing) return stop();
  if (zoom > 1) setZoom(1);
  if (position === hi) show(lo);
  playing = true;
  $("#play").innerHTML = icon("pause");
  $("#play").setAttribute("aria-label", "Wstrzymaj");
  let last = performance.now();
  function tick(now) {
    if (now - last > 60) {
      last = now;
      show(position + 1);
    }
    if (position >= hi) {
      stop();
      if (!lo && hi === 200)
        award(
          "Meta!",
          "10 km ukończone. Cel osiągnięty · 4 z 4 odcinków w zakresie ±3 s.",
        );
      return;
    }
    anim = requestAnimationFrame(tick);
  }
  anim = requestAnimationFrame(tick);
};
function resize() {
  resizeBase(mapCanvas, cache);
  resizeBase(graphCanvas, chartBase);
  rebuild();
  graph();
  show(position);
}
const observer = new ResizeObserver(resize);
observer.observe(mapCanvas);
observer.observe(graphCanvas);
window.addEventListener("mode", resize);
range(0, 200);

show(0);
