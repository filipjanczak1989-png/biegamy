$("#open").onclick = () => $("dialog").showModal();
$("#blocks").innerHTML =
  "<i></i>" + Array(6).fill("<b></b>").join("<u></u>") + "<i></i>";
const week = [
  "Spokojny bieg · 6 km · wykonano",
  "Odcinki · 10 km · wykonano",
  "Interwały · 6 × 800 m · dziś",
  "Odpoczynek",
  "Spokojny bieg · 7 km",
  "Odpoczynek",
  "Długi bieg · 14 km",
];
week.forEach((v, i) => {
  const b = document.createElement("button");
  b.innerHTML =
    ["Pn", "Wt", "Śr", "Cz", "Pt", "So", "Nd"][i] + "<br>" + (16 + i);
  b.setAttribute("aria-label", 16 + i + " czerwca, " + v);
  b.onclick = () => {
    for (const a of $("#week").children)
      a.setAttribute("aria-pressed", String(a === b));
    $("#chosen").textContent = v;
  };
  $("#week").append(b);
  if (i === 2) b.click();
});
