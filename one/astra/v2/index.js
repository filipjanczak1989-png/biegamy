function device(i) {
  const path = i ? "bieg.html" : "dzien.html";
  $("#open").innerHTML =
    (i ? "Otwórz analizę" : "Sprawdź plan dnia") + icon("arrow-up-right");
  $("#open").href = path;
  $("iframe").src = path + "?theme=" + root.dataset.mode;
  $("#info").textContent = i
    ? "Przesuń palcem po wykresie i odszukaj na trasie moment, w którym tempo wzrosło."
    : "Wybierz dzień tygodnia, poznaj rytm odcinków i sprawdź, co trener zaplanował na niedzielę.";
  $$(".tabs button").forEach((b, k) => b.setAttribute("aria-pressed", k === i));
  flash($(".stage"));
}
$$(".tabs button").forEach((b, i) => (b.onclick = () => device(i)));
device(0);
window.addEventListener("mode", () =>
  device(+$("#open").href.includes("bieg")),
);
$(".reel button").onclick = () => {
  const alt = $(".hero").classList.toggle("alt");
  $("h1").innerHTML = alt
    ? "<span>Jeden cel.</span><span><em>Wiele kroków.</em></span>"
    : "<span>Twój bieg.</span><span><em>Nasze tempo.</em></span>";
  $("#seq").textContent = alt ? "02" : "01";
  flash($(".frame"));
};
const frames = $$(".frame");
window.addEventListener(
  "scroll",
  () => {
    if (reduced.matches) return;
    frames.forEach((f) => {
      const r = f.parentElement.getBoundingClientRect();
      if (r.bottom > 0 && r.top < innerHeight)
        f.style.transform = "translateY(" + Math.max(0, -r.top * 0.11) + "px)";
    });
  },
  { passive: true },
);
