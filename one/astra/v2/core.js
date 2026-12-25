const $ = (q) => document.querySelector(q);
const arrow =
  '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M3 12h17m-7-7 7 7-7 7"/></svg>';
const logo = `<a class="brand" href="index.html">
<svg viewBox="72 101 179 60" width="137" height="46" role="img" aria-label="BiegaMy">
<defs><filter id="barwy" color-interpolation-filters="sRGB"><feColorMatrix values="-.11 0 .11 0 1  -.84 0 .84 0 1  -1.11 0 1.11 0 1  0 0 0 1 0"/></filter><clipPath id="znak"><path d="M72 101H251V129H243L238 161H72Z"/></clipPath></defs>
<image href="../znak.png" width="380" height="253" filter="url(#barwy)" clip-path="url(#znak)"/>
</svg>
<b>ONE</b></a>`;
const $$ = (s) => [...document.querySelectorAll(s)];
const icon = (n) =>
  `<svg aria-hidden="true" width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round">${icons[n]}</svg>`;
const light = () => root.dataset.mode === "light";
const reduced = matchMedia("(prefers-reduced-motion: reduce)");
const home = document.body.classList.contains("home");
const pages = home
  ? ["#platforma|Platforma", "#trenerzy|O nas", "#world|World"]
  : ["dzien.html|Mój dzień", "bieg.html|Analiza biegu"];
$("header").innerHTML =
  logo +
  "<nav>" +
  pages
    .map((s) => {
      let [href, t] = s.split("|");
      return `<a href="${href}" ${location.pathname.endsWith(href) ? 'aria-current="page"' : ""}>${t}</a>`;
    })
    .join("") +
  '</nav><div class="tools">' +
  (home ? "" : '<span class="demo">Dane demo</span>') +
  '<button id="theme" class="circle"></button>' +
  (home
    ? '<a class="action white" href="dzien.html">Otwórz demo ' +
      icon("arrow-up-right") +
      "</a>"
    : "") +
  "</div>";
function themeUI() {
  $("#theme").innerHTML = icon(light() ? "moon" : "sun");
  $("#theme").title = light()
    ? "Włącz Dark Performance"
    : "Włącz Light Editorial";
  $("#theme").setAttribute("aria-label", $("#theme").title);
}
themeUI();
$("#theme").onclick = () => {
  const change = () => {
    apply(light() ? "dark" : "light");
    try {
      localStorage.setItem("astra2", root.dataset.mode);
    } catch {}
    const url = new URL(location.href);
    url.searchParams.delete("theme");
    if (location.protocol.startsWith("http"))
      history.replaceState(null, "", url);
    themeUI();
    window.dispatchEvent(new Event("mode"));
  };
  if (document.startViewTransition && !reduced.matches)
    document.startViewTransition(change);
  else change();
};
$$("[data-icon]").forEach((x) =>
  x.insertAdjacentHTML("beforeend", icon(x.dataset.icon)),
);
const motif =
  '<span class="pace" aria-hidden="true"><i></i><i></i><i></i></span>';
$$(".eyebrow").forEach((x) => x.insertAdjacentHTML("afterbegin", motif));
const appear = new IntersectionObserver((entries) =>
  entries.forEach((e) => {
    if (e.isIntersecting) {
      e.target.classList.add("seen");
      appear.unobserve(e.target);
    }
  }),
);
$$(".reveal").forEach((e) => appear.observe(e));
function flash(e) {
  if (!reduced.matches)
    e.animate(
      [
        { opacity: 0.4, transform: "translateY(8px)" },
        { opacity: 1, transform: "none" },
      ],
      { duration: 320, easing: "ease-out" },
    );
}
function spark() {
  return (
    '<span class="spark" aria-hidden="true">' +
    Array.from(
      { length: 13 },
      (_, i) =>
        `<i style="--i:${i};--h:${10 + 38 * Math.sin((i / 12) * Math.PI) ** 2}px"></i>`,
    ).join("") +
    "</span>"
  );
}
$$(".assistant").forEach((x) => x.insertAdjacentHTML("afterbegin", spark()));
document.body.insertAdjacentHTML(
  "beforeend",
  '<div class="loader" aria-hidden="true">' + motif + "</div>",
);
window.addEventListener("load", () => $(".loader").remove());
