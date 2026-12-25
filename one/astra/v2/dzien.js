function intervals(n, len) {
  return [
    ["Rozgrzewka", "12 min swobodnie", 12, 2],
    ...Array.from({ length: 2 * n - 1 }, (_, i) =>
      i % 2
        ? ["Trucht", "2 min luźno", 2, 1]
        : ["Odcinek " + (1 + i / 2), len + " m · 4:10 /km", 200 / 60, 5],
    ),
    ["Schłodzenie", "12 min spokojnie", 12, 2],
  ];
}
const rest = [["Odpoczynek", "Bez celu czasowego", 1, 1]];
const days = [
  [
    "Poniedziałek",
    "bike",
    "Rower",
    "45 min",
    "Swobodna jazda · niska intensywność",
    "Jedź lekko, na miękkim przełożeniu.",
    [
      ["Rozruch", "10 min", 10, 1],
      ["Jazda", "30 min", 30, 2],
      ["Powrót", "5 min", 5, 1],
    ],
  ],
  [
    "Wtorek",
    "activity",
    "Odcinki",
    "4 × 1 km",
    "10 km · tempo docelowe 4:10 /km",
    "Zachowaj równe tempo na każdym kilometrze.",
    [
      ["Rozgrzewka", "2 km", 2, 2],
      ...Array.from({ length: 8 }, (_, i) =>
        i % 2
          ? ["Trucht", "500 m", 0.5, 1]
          : ["Odcinek " + (1 + i / 2), "1 km · 4:10 /km", 1, 5],
      ),
      ["Schłodzenie", "2 km", 2, 2],
    ],
  ],
  [
    "Środa",
    "activity",
    "Interwały",
    "6 × 800 m",
    "54 min · 4:10 /km · wysoka intensywność",
    "Pierwsze dwa odcinki pobiegnij z zapasem. Na ostatnim utrzymaj rytm.",
    intervals(6, 800),
  ],
  [
    "Czwartek",
    "leaf",
    "Regeneracja",
    "Wolne",
    "Dzień bez treningu",
    "Jeśli masz ochotę, wybierz krótki spacer.",
    rest,
  ],
  [
    "Piątek",
    "dumbbell",
    "Siła",
    "35 min",
    "Stabilizacja · średnia intensywność",
    "Zadbaj o precyzję ruchu, szczególnie w ostatniej serii.",
    [
      ["Mobilizacja", "5 min", 5, 1],
      ["Ćwiczenia nóg", "15 min", 15, 3],
      ["Stabilizacja", "10 min", 10, 2],
      ["Rozluźnienie", "5 min", 5, 1],
    ],
  ],
  [
    "Sobota",
    "leaf",
    "Regeneracja",
    "Wolne",
    "Odpoczynek przed długim biegiem",
    "Przygotuj buty i zaplanuj trasę na jutro.",
    rest,
  ],
  [
    "Niedziela",
    "activity",
    "Długi bieg",
    "14 km",
    "5:40–6:00 /km · niska intensywność",
    "Biegnij tak, żeby móc swobodnie rozmawiać. Zostaw zapas na ostatnie kilometry.",
    [
      ["Rozruch", "2 km spokojnie", 2, 1],
      ["Bieg ciągły", "10 km · 5:40–6:00 /km", 10, 2],
      ["Schłodzenie", "2 km luźno", 2, 1],
    ],
  ],
];
function pick(i) {
  const [day, sport, name, size, desc, tip, steps] = days[i];
  const date = day + ", " + (16 + i) + " czerwca";
  $("#when").innerHTML = motif + (i === 2 ? "Dziś · " : "") + date;
  $("#title").innerHTML = name + " <em>" + size + "</em>";
  $("#aim").textContent = desc;
  $("#sync").innerHTML =
    icon("watch") +
    (i < 2
      ? "Zapis z zegarka"
      : sport === "leaf"
        ? "Bez synchronizacji"
        : i === 2
          ? "Plan na zegarku"
          : "Plan niewysłany");
  $("#coach").textContent = tip;
  $("#date").textContent = date + " · demo";
  $("#plan").textContent = name + " " + size;
  $("#steps").innerHTML = steps
    .map(([s, t]) => `<div class="between"><b>${s}</b>${t}</div>`)
    .join("");
  $("#tip").textContent = tip;
  $(".photo").className = "photo a" + i;
  $("#blocks").replaceChildren();
  steps.forEach(([s, t, width, h], j) => {
    const b = document.createElement("button");
    b.style.flex = width;
    b.style.setProperty("--h", h * 18 + "%");
    b.setAttribute("aria-label", s + ", " + t);
    b.onclick = () => {
      $$("#blocks button").forEach((x) =>
        x.setAttribute("aria-pressed", x === b),
      );
      $("#part").textContent = s;
      $("#target").textContent = t;
    };
    $("#blocks").append(b);
    if (j === Math.min(1, steps.length - 1)) b.click();
  });
  $("#scale").innerHTML =
    "<span>Początek</span><span>" +
    (i === 2 ? "54 min" : i === 1 ? "10 km" : size) +
    "</span>";
  $$("#week button").forEach((b, k) => b.setAttribute("aria-pressed", i === k));
  $("#advice").textContent =
    i === 2
      ? "Wczoraj też były odcinki. Jeśli nadal czujesz zmęczenie, omów dzisiejszy plan z trenerem przed wyjściem."
      : i === 6
        ? "Na niedzielę masz 14 km. Zaplanuj trasę z dostępem do wody."
        : i < 2
          ? "Trening zapisany. Zanotuj odczucia, zanim szczegóły ulecą z pamięci."
          : sport === "leaf"
            ? "Masz dzień wolny. To dobry moment, by uzupełnić dziennik snu."
            : "Przejrzyj kolejność ćwiczeń. Najwięcej czasu zajmie praca nóg.";
  flash($(".task"));
  flash($(".track"));
  flash($(".photo"));
}
days.forEach(([day, sport, name, size, desc, tip, steps], i) => {
  const b = document.createElement("button");
  b.setAttribute(
    "aria-label",
    day +
      " " +
      (16 + i) +
      " czerwca, " +
      name +
      " " +
      size +
      (i < 2 ? ", wykonano" : ""),
  );
  b.innerHTML = `<span>${["Pn", "Wt", "Śr", "Cz", "Pt", "So", "Nd"][i]} <b>${16 + i}</b></span>${icon(sport)}<span class="kind">${name}</span><span class="level">${Array.from({ length: 5 }, (_, k) => '<i class="' + (k < Math.max(...steps.map((s) => s[3])) ? "on" : "") + '"></i>').join("")}</span>${i < 2 ? icon("check") : '<span class="status">' + (i === 2 ? "Dziś" : "") + "</span>"}`;
  b.onclick = () => {
    pick(i);
    if ($(".panorama").getBoundingClientRect().top < 0)
      $(".panorama").scrollIntoView({ block: "start" });
  };
  $("#week").append(b);
});
pick(2);
$("#open").onclick = () => $("dialog").showModal();
$$(".ticks").forEach(
  (x, j) =>
    (x.innerHTML = Array.from(
      { length: j ? 12 : 5 },
      (_, i) => '<i class="' + (i < (j ? 5 : 2) ? "done" : "") + '"></i>',
    ).join("")),
);
const trends = [
  ["Forma", "/5", [3, 3, 4, 4, 3, 4, 4], "Własna ocena dyspozycji, od 1 do 5."],
  [
    "Obciążenie",
    " min",
    [28, 0, 45, 65, 45, 48, 0],
    "Czas ukończonych aktywności, bez oceny fizjologicznej. Dziś przed treningiem.",
  ],
  [
    "Regeneracja",
    "/5",
    [3, 4, 3, 4, 4, 3, 3],
    "Własna ocena wypoczynku, od 1 do 5.",
  ],
  [
    "Sen",
    "",
    [423, 461, 410, 489, 460, 451, 468],
    "Czas snu w godzinach i minutach.",
  ],
  [
    "HRV",
    " ms",
    [48, 52, null, 55, 49, 47, null],
    "Brak odczytu 14 i 18 czerwca. Przerwa na wykresie oznacza brak pomiaru.",
  ],
  [
    "Tętno spocz.",
    " bpm",
    [53, 52, 55, 50, 53, 52, 51],
    "Tętno spoczynkowe z zegarka.",
  ],
];
trends.forEach(([name, unit, a, description], k) => {
  const fmt = (v) =>
    v == null
      ? "Brak pomiaru"
      : k === 3
        ? Math.floor(v / 60) + " h " + String(v % 60).padStart(2, "0") + " min"
        : v + unit;
  const min = Math.min(...a.filter((x) => x != null)),
    max = Math.max(...a);
  const points = a.map((x, j) => [
    8 + j * 36,
    40 - (30 * (x - min)) / (max - min),
  ]);
  const b = document.createElement("button");
  const area = points
    .map(([x, y], j) =>
      j && a[j] != null && a[j - 1] != null
        ? `<polygon points="${points[j - 1].join(",")} ${x},${y} ${x},48 ${points[j - 1][0]},48" fill="currentColor" opacity=".14"/>`
        : "",
    )
    .join("");
  b.innerHTML = `<span>${name}</span><svg viewBox="0 0 232 50" aria-hidden="true">${area}${points.map(([x, y], j) => (a[j] == null ? `<circle cx="${x}" cy="25" r="5" stroke="currentColor" fill="none" stroke-dasharray="2 2"/>` : `${j && a[j - 1] != null ? `<line x1="${points[j - 1][0]}" y1="${points[j - 1][1]}" x2="${x}" y2="${y}" stroke="currentColor" stroke-width="2"/>` : ""}<circle cx="${x}" cy="${y}" r="${j === 6 ? 5 : 3}" fill="currentColor"/>`)).join("")}</svg><strong>${fmt(a[6])}</strong>`;
  b.onclick = () => {
    $$("#trends button").forEach((x) =>
      x.setAttribute("aria-pressed", x === b),
    );
    $("#note").innerHTML =
      description +
      '<div class="days">' +
      a.map((v, j) => `<span><b>${12 + j} VI</b>${fmt(v)}</span>`).join("") +
      "</div>";
    flash($("#note"));
  };
  $("#trends").append(b);
  if (k === 4) b.click();
});
function step(delta) {
  const nodes = $$("#blocks button");
  nodes[
    (nodes.indexOf($("#blocks [aria-pressed=true]")) + delta + nodes.length) %
      nodes.length
  ].click();
}
$(".prev").onclick = () => step(-1);
$(".next").onclick = () => step(1);
