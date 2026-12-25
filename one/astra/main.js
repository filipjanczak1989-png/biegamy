const $ = (q) => document.querySelector(q);
const arrow =
  '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M3 12h17m-7-7 7 7-7 7"/></svg>';
const logo = `<a class="brand" href="index.html">
<svg viewBox="72 101 179 60" width="137" height="46" role="img" aria-label="BiegaMy">
<defs><filter id="barwy" color-interpolation-filters="sRGB"><feColorMatrix values="-.11 0 .11 0 1  -.84 0 .84 0 1  -1.11 0 1.11 0 1  0 0 0 1 0"/></filter><clipPath id="znak"><path d="M72 101H251V129H243L238 161H72Z"/></clipPath></defs>
<image href="znak.png" width="380" height="253" filter="url(#barwy)" clip-path="url(#znak)"/>
</svg>
<b>ONE</b></a>`;
const home = document.body.classList.contains("home");
$("header").innerHTML =
  logo +
  (home
    ? `<nav><a href="#platforma">Platforma</a><a href="bieg.html">Analiza biegu</a><a href="#ludzie">O nas</a></nav><a class="pill white" href="dzien.html">Otwórz demo ${arrow}</a>`
    : `<nav><a href="dzien.html">Mój dzień</a><a href="bieg.html">Analiza biegu</a></nav><small>Dane demo</small>`);
document.querySelectorAll("nav a").forEach((a) => {
  if (a.href === location.href) a.setAttribute("aria-current", "page");
});
document
  .querySelectorAll(".arr")
  .forEach((a) => a.insertAdjacentHTML("beforeend", arrow));
if (home) {
  const slides = [
    [
      "Twój bieg.",
      "Nasze tempo.",
      "Plan od trenera, analiza każdego kilometra i ludzie, z którymi chce się biegać.",
      "ruch",
      "Poznaj platformę",
      "#platforma",
    ],
    [
      "Twój plan.",
      "Każdy krok.",
      "Od rozgrzewki po ostatni odcinek. Zobacz, co masz dziś do zrobienia i dlaczego.",
      "tor",
      "Zobacz mój dzień",
      "dzien.html",
    ],
  ];
  let n = 0;
  function next() {
    n = 1 - n;
    const [title, accent, desc, img, label, href] = slides[n];
    $(".cover").style.backgroundImage = "url(" + img + ".webp)";
    $("h1").innerHTML = title + "<br><em>" + accent + "</em>";
    $(".lead").textContent = desc;
    $("#intro").innerHTML = label + arrow;
    $("#intro").href = href;
    $("#number").textContent = "0" + (n + 1);
    $(".line").style.setProperty("--shift", n * 100 + "%");
  }
  document.querySelectorAll(".round").forEach((b) => (b.onclick = next));
}
