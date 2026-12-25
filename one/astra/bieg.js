const icons = [
  '<svg aria-hidden="true"\n  class="lucide lucide-route"\n  xmlns="http://www.w3.org/2000/svg"\n  width="24"\n  height="24"\n  viewBox="0 0 24 24"\n  fill="none"\n  stroke="currentColor"\n  stroke-width="2"\n  stroke-linecap="round"\n  stroke-linejoin="round"\n>\n  <path d="M9 5h8.5a1 1 0 0 1 0 7h-11a1 1 0 0 0 0 7H15" />\n  <circle cx="18" cy="19" r="3" />\n  <circle cx="6" cy="5" r="3" />\n</svg>\n',
  '<svg aria-hidden="true"\n  class="lucide lucide-timer"\n  xmlns="http://www.w3.org/2000/svg"\n  width="24"\n  height="24"\n  viewBox="0 0 24 24"\n  fill="none"\n  stroke="currentColor"\n  stroke-width="2"\n  stroke-linecap="round"\n  stroke-linejoin="round"\n>\n  <line x1="10" x2="14" y1="2" y2="2" />\n  <line x1="12" x2="15" y1="14" y2="11" />\n  <circle cx="12" cy="14" r="8" />\n</svg>\n',
  '<svg aria-hidden="true"\n  class="lucide lucide-gauge"\n  xmlns="http://www.w3.org/2000/svg"\n  width="24"\n  height="24"\n  viewBox="0 0 24 24"\n  fill="none"\n  stroke="currentColor"\n  stroke-width="2"\n  stroke-linecap="round"\n  stroke-linejoin="round"\n>\n  <path d="m12 14 4-4" />\n  <path d="M3.34 19a10 10 0 1 1 17.32 0" />\n</svg>\n',
  '<svg aria-hidden="true"\n  class="lucide lucide-heart"\n  xmlns="http://www.w3.org/2000/svg"\n  width="24"\n  height="24"\n  viewBox="0 0 24 24"\n  fill="none"\n  stroke="currentColor"\n  stroke-width="2"\n  stroke-linecap="round"\n  stroke-linejoin="round"\n>\n  <path d="M2 9.5a5.5 5.5 0 0 1 9.591-3.676.56.56 0 0 0 .818 0A5.49 5.49 0 0 1 22 9.5c0 2.29-1.5 4-3 5.5l-5.492 5.313a2 2 0 0 1-3 .019L5 15c-1.5-1.5-3-3.2-3-5.5" />\n</svg>\n',
];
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
  .map(([l, v, u], i) => `<div>${icons[i]}${l}<br><b>${v}</b> ${u}</div>`)
  .join("");
const limits = [0, 125, 145, 160, 172, 220];
for (let i = 1; i <= 5; i++) {
  const sec =
    samples
      .filter((x) => x.h >= limits[i - 1] && x.h < limits[i])
      .reduce((n, x) => n + x.s, 0) / 20;
  $("#zones").innerHTML +=
    `<div class="spread">Z${i} · ${["<125", "125–144", "145–159", "160–171", "≥172"][i - 1]} bpm <strong>${clock(sec)}</strong></div><progress aria-label="Strefa ${i}" value="${sec}" max="${total}"></progress>`;
}
// Schemat miasta. Drogi i trasa w tym samym układzie współrzędnych.
const canvas = $(".map canvas"),
  slider = $("input");

const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
path.setAttribute(
  "d",
  "M255 247 L290 178 Q302 155 330 155 L451 155 Q476 155 492 134 L533 81 L620 81 L647 110 L739 110 L789 154 L762 206 L676 206 L644 243 L550 243 L508 285 L368 285 L346 247 Z",
);
const route = new Path2D(path.getAttribute("d"));
const length = path.getTotalLength();
function city(c, w, h) {
  c.fillStyle = "#15191d";
  c.fillRect(0, 0, w, h);
  c.translate(w / 2, h / 2);
  const scale = Math.min(w / 630, h / 320);
  c.scale(scale, scale);
  c.translate(-520, -180);
  function line(p, color, width) {
    c.strokeStyle = color;
    c.lineWidth = width;
    c.stroke(p);
  }
  let seed = 45;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let i = -7; i < 14; i++)
    for (let j = -3; j < 5; j++) {
      c.save();
      c.translate(i * 158, j * 126);
      c.beginPath();
      c.rect(0, 0, 158, 126);
      c.clip();
      c.rotate((rnd() - 0.5) * 1.5);
      for (let x = -160; x < 220; x += 26)
        for (let y = -160; y < 230; y += 14) {
          c.fillStyle = rnd() > 0.93 ? "#1e322d" : "#22272c";
          c.fillRect(x, y, 24, 12);
          c.strokeStyle = "#41474c";
          c.lineWidth = 1.2;
          c.strokeRect(x - 1, y - 1, 26, 14);
        }
      c.restore();
    }
  const river = new Path2D(
    "M-300 365 C170 336 110 127 363 193 S590 99 713 157 S910 360 1420 -90",
  );
  line(river, "#1d352f", 67);
  line(river, "#101e2c", 43);
  for (const road of [
    "M-100 35L275 155H951L1232 46",
    "M120 520L380 0",
    "M450 500L820 0",
    "M0 495L238 285H660L1120 479",
    "M550 -60L900 440",
    "M0 14L1100 93",
    "M358 -60L358 500",
  ]) {
    line(new Path2D(road), "#11171d", 7);
    line(new Path2D(road), "#505258", 3);
  }
  c.lineJoin = "round";
  line(route, "#141417", 11);
  c.save();
  c.fillStyle = "#a5adb5";
  c.font = "bold 11px Arial";
  c.textAlign = "center";
  for (const [label, x, y] of [
    ["S T A R E   M I A S T O", 395, 93],
    ["P O W I Ś L E", 830, 276],
    ["P A R K", 195, 195],
    ["B U L W A R Y", 548, 215],
  ])
    c.fillText(label, x, y);
  c.restore();
  line(route, "#29140e", 9);
  line(route, "#ff6327", 5);
  for (let km = 0; km < 10; km += 2) {
    const pt = path.getPointAtLength((length * km) / 10);
    c.beginPath();
    c.arc(pt.x, pt.y, km ? 11 : 8, 0, 7);
    c.fillStyle = km ? "#131315" : "#fff";
    c.fill();
    c.strokeStyle = "white";
    c.lineWidth = 1.3;
    c.stroke();
    c.fillStyle = "white";
    c.font = "bold 14px Arial";
    c.textAlign = "center";
    if (km) c.fillText(km, pt.x, pt.y + 5);
  }
}
const base = document.createElement("canvas");
let matrix;
function resize() {
  base.width = canvas.width = canvas.clientWidth * 2;
  base.height = canvas.height = canvas.clientHeight * 2;
  const c = base.getContext("2d");
  city(c, base.width, base.height);
  matrix = c.getTransform();
  update();
}
let heart = false;
function update() {
  const i = +slider.value,
    x = samples[Math.min(i, 199)],
    p = path.getPointAtLength((length * i) / 200);
  const c = canvas.getContext("2d");
  c.resetTransform();
  c.drawImage(base, 0, 0);
  c.setTransform(matrix);
  const r = 15 / matrix.a;
  for (const [a, col] of [
    [2.3, "#ff682960"],
    [1.2, "white"],
    [0.76, "#ff581e"],
  ]) {
    c.beginPath();
    c.arc(p.x, p.y, a * r, 0, 7);
    c.fillStyle = col;
    c.fill();
  }
  const label =
    (i / 20).toFixed(2).replace(".", ",") +
    " km  ·  " +
    clock(x.s) +
    " /km  ·  " +
    x.h +
    " bpm";
  $("output").textContent = label;
  slider.setAttribute("aria-valuetext", label);
  $(".plot").style.setProperty("--pos", i / 2 + "%");
}
function graph() {
  $(".axis").innerHTML = (
    heart ? ["180", "150", "120"] : ["3:50", "4:45", "5:40"]
  )
    .map((v) => "<span>" + v + "</span>")
    .join("");
  const points = samples
    .map(
      (x, i) => i * 2.5 + "," + (heart ? ((180 - x.h) * 110) / 60 : x.s - 230),
    )
    .join(" ");
  $(".plot svg").innerHTML =
    `<polygon points="0,110 ${points} 500,110" fill="currentColor" opacity=".18"/><polyline points="${points}" stroke="currentColor" fill="none" stroke-width="2" vector-effect="non-scaling-stroke"/>`;
  $(".plot").style.color = heart ? "#ff9292" : "#ff702e";
}
slider.oninput = update;
slider.onpointermove = (e) => {
  if (e.pointerType === "mouse" && !e.buttons) {
    slider.value = Math.round((e.offsetX / slider.clientWidth) * 200);
    update();
  }
};
document.querySelectorAll("#tog button").forEach(
  (b, i) =>
    (b.onclick = () => {
      heart = !!i;
      for (const a of $("#tog").children)
        a.setAttribute("aria-pressed", String(a === b));
      graph();
    }),
);
pace.forEach((s, i) => {
  const b = document.createElement("button");
  b.className = "spread";
  b.innerHTML = `0${i + 1} · 1 km <strong>${clock(s)} /km</strong> ${s > 250 ? "+" : ""}${s - 250} s`;
  b.onclick = () => {
    slider.value = 50 + 30 * i;
    update();
    $(".map").scrollIntoView({ block: "center" });
  };
  $("#laps").append(b);
});
graph();
new ResizeObserver(resize).observe(canvas);
$("#share").onclick = async () => {
  await document.fonts.ready;
  const card = $("dialog canvas"),
    c = card.getContext("2d");
  c.resetTransform();
  c.fillStyle = "#07070a";
  c.fillRect(0, 0, 1080, 1350);
  c.save();
  c.translate(0, 340);
  c.beginPath();
  c.rect(0, 0, 1080, 580);
  c.clip();
  city(c, 1080, 580);
  c.restore();
  c.textAlign = "left";
  c.fillStyle = "#ff6829";
  c.font = "bold 34px Arial";
  c.fillText("BiegaMy ONE    /    DANE DEMO", 62, 90);
  c.font = "112px Sprint";
  c.fillStyle = "white";
  c.fillText("WTORKOWE ODCINKI", 53, 260);
  metrics.forEach(([l, v, u], i) => {
    let x = 65 + (i % 2) * 510,
      y = 1010 + Math.floor(i / 2) * 164;
    c.font = "32px Arial";
    c.fillText(l, x, y);
    c.font = "74px Sprint";
    c.fillText(v + " " + u, x, y + 77);
  });
  $("dialog a").href = card.toDataURL();
  $("dialog").showModal();
};
