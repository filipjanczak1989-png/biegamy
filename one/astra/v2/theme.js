const params = new URLSearchParams(location.search);
const root = document.documentElement;
function apply(mode) {
  root.dataset.mode = mode === "light" ? "light" : "dark";
}
let saved;
try {
  saved = localStorage.getItem("astra2");
} catch {}
apply(params.get("theme") || saved);
