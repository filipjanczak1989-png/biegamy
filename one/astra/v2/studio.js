const studio = $("#studio"),
  card = $("#studio canvas"),
  poster = new Image();
poster.src = "../ruch.webp";
function createCard() {
  const n = $("#style").selectedIndex,
    h = [1920, 1350, 1080][$("#ratio").selectedIndex];
  card.width = 1080;
  card.height = h;
  const c = card.getContext("2d");
  const ink = n === 0 ? "#171411" : "#fff9ef",
    orange = n === 0 ? "#bd3908" : "#ff722e";
  c.fillStyle = ["#faf4e9", "#121214", "#12171d"][n];
  c.fillRect(0, 0, 1080, h);
  function text(t, x, y, size, color = ink, body = false) {
    c.fillStyle = color;
    c.font = body ? "bold " + size + "px Arial" : size + "px Stride";
    c.fillText(t, x, y, 960);
  }
  if (n === 1) {
    const sw = (1080 * poster.height) / h;
    c.drawImage(
      poster,
      Math.min(poster.width - sw, poster.width * 0.76 - sw * 0.55),
      0,
      sw,
      poster.height,
      0,
      0,
      1080,
      h,
    );
    const g = c.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, "#0008");
    g.addColorStop(0.3, "#0000");
    g.addColorStop(1, "#050506");
    c.fillStyle = g;
    c.fillRect(0, 0, 1080, h);
  }
  if (n === 2) {
    c.strokeStyle = "#25343c";
    c.lineWidth = 3;
    for (let y = -400; y < h + 400; y += 20) {
      c.beginPath();
      c.moveTo(0, y);
      c.bezierCurveTo(420, y + 460, 640, y - 510, 1080, y - 180);
      c.stroke();
    }
  }
  if ($("#route").checked || n === 2) {
    c.save();
    c.translate(540, h * 0.42);
    c.rotate(-0.27);
    c.scale(1.48, 1.48);
    c.translate(-505, -155);
    c.strokeStyle = orange;
    c.lineCap = "round";
    c.lineJoin = "round";
    c.lineWidth = 7;
    c.beginPath();
    if ($("#route").checked)
      pts.slice(20, 181).forEach((p) => c.lineTo(p.x, p.y));
    else {
      for (let i = 0; i < 200; i++)
        c.lineTo(220 + i * 2.85, 175 + (samples[i].s - 290) * 1.6);
    }
    c.stroke();
    c.restore();
  }
  text("BiegaMy ONE", 60, 97, 46, ink, true);
  text("DANE DEMO", 790, 92, 32, ink, true);
  if (n === 0)
    for (let i = 0; i < 3; i++) {
      c.fillStyle = orange;
      c.save();
      c.translate(100 + i * 72, h * 0.45);
      c.transform(1, 0, -0.32, 1, 0, 0);
      c.fillRect(0, -62 * (i + 1), 52, 62 * (i + 1));
      c.restore();
    }
  text(
    n === 1
      ? "MÓJ BIEG."
      : n === 2
        ? $("#route").checked
          ? "ŚLAD BIEGU"
          : "RYTM BIEGU"
        : "WTORKOWE ODCINKI",
    60,
    h * 0.7,
    86,
    orange,
  );
  text("10,00 KM", 45, h * 0.895, h * 0.23);
  text("48:00     /     4:48 MIN/KM", 63, h - 47, 38, ink, true);
  $("#studio a").href = card.toDataURL();
  $("#studio a").download = "BiegaMy-" + n + "-" + h + ".png";
}
async function openStudio() {
  stop();
  $("#route").checked = false;
  await document.fonts.ready;
  await poster.decode();
  createCard();
  studio.showModal();
}
$("#share").onclick = openStudio;
$("#create").onclick = () => {
  $("#win").close();
  openStudio();
};
$$("#studio select,#route").forEach((e) => (e.onchange = createCard));
