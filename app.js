// Yapay antrenman verisi: gerçek oyunculara ait değildir.
// Sabit tohum (seed) sayesinde her açılışta aynı veri üretilir.
const sigmoid = (z) => 1 / (1 + Math.exp(-z));
const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
let seed = 42;
const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

// o: oyuncu kodu, w: hafta, x: [dakika, sprint, uyku], y: sakatlık (0/1)
const data = [];
for (let player = 1; player <= 15; player++) {
  const baseMinutes = 190 + random() * 90;
  for (let week = 1; week <= 12; week++) {
    const surge = Math.max(0, week - 6) * 9; // sezon ortasından sonra artan yük
    const minutes = Math.round(clamp(baseMinutes + surge + (random() - 0.5) * 120, 90, 420));
    const sprints = Math.round(clamp(minutes * 0.21 + (random() - 0.5) * 22, 15, 100));
    const sleep = Math.round(clamp(7.1 + (random() - 0.5) * 3, 4, 9) * 10) / 10;
    // Verinin kuralı: yük arttıkça, uyku azaldıkça sakatlık olasılığı artar
    const chance = sigmoid(-2.4 + (minutes - 240) / 45 + (sprints - 52) / 16 - (sleep - 6.8) * 1.3);
    const code = "O-" + String(player).padStart(2, "0");
    data.push({ o: code, w: week, x: [minutes, sprints, sleep], y: random() < chance ? 1 : 0 });
  }
}
// Müşteri dosyasındaki iki örnek satır
Object.assign(data.find((d) => d.o === "O-07" && d.w === 12), { x: [210, 48, 6.5], y: 0 });
Object.assign(data.find((d) => d.o === "O-11" && d.w === 12), { x: [320, 71, 5], y: 1 });

// Lojistik regresyon. 1-9. haftalar eğitim, 10-12. haftalar sınama verisi.
const train = data.filter((d) => d.w <= 9);
const test = data.filter((d) => d.w > 9);

// Standartlaştırma: farklı birimleri aynı ölçeğe getirir (yalnızca eğitim verisinden).
const mean = [0, 1, 2].map((i) => train.reduce((s, d) => s + d.x[i], 0) / train.length);
const std = [0, 1, 2].map((i) => Math.sqrt(train.reduce((s, d) => s + (d.x[i] - mean[i]) ** 2, 0) / train.length));
const standardize = (x) => x.map((value, i) => (value - mean[i]) / std[i]);

let weights = [0, 0, 0];
let bias = 0;
const risk = (x) => sigmoid(bias + standardize(x).reduce((s, v, i) => s + v * weights[i], 0));

// Eğitim (gradyan inişi): hatayı azaltacak yönde ağırlıkları güncelle.
const LEARNING_RATE = 0.2;
const PENALTY = 0.01; // L2 cezası: ağırlıkların aşırı büyümesini engeller
for (let step = 0; step < 3000; step++) {
  const gradient = [0, 0, 0];
  let biasGradient = 0;
  for (const d of train) {
    const error = risk(d.x) - d.y;
    standardize(d.x).forEach((v, i) => (gradient[i] += error * v));
    biasGradient += error;
  }
  weights = weights.map((w, i) => w - LEARNING_RATE * (gradient[i] / train.length + PENALTY * w));
  bias -= (LEARNING_RATE * biasGradient) / train.length;
}

// Açıklama: bu oyuncuda riski en çok artıran etkenler
function why(x) {
  const names = ["antrenman süresi", "sprint sayısı", "uyku"];
  const reasons = standardize(x)
    .map((v, i) => [v * weights[i], names[i] + (v > 0 ? " yüksek" : " az")])
    .filter(([effect]) => effect > 0.2)
    .sort((a, b) => b[0] - a[0])
    .map(([, label]) => label);
  return reasons.join(", ") || "belirgin bir etken yok";
}

// Arayüz: uyarı kartları, hesaplayıcı, veri ekleme, güvenilirlik ve sekmeler.
const $ = (id) => document.getElementById(id);
const latest = {}; // her oyuncunun son haftası
data.forEach((d) => (latest[d.o] = d));
// Eşik her zaman 5-70 arasında kalır; geçersizse 25 alınır.
const threshold = () => clamp(Number($("t").value) || 25, 5, 70);
const level = (p) => {
  const n = Math.round(p * 100),
    T = threshold();
  return n >= T ? ["y", "Uyarı: yüksek risk"] : n >= T / 2 ? ["i", "İzle"] : ["o", "Düşük risk"];
};
const card = (d) => {
  const p = risk(d.x),
    [c, l] = level(p),
    n = Math.round(p * 100);
  return `<article class="box ${c}"><div class="row"><span class="code">${d.o}</span><b>${l}</b><span class="num">%${n}</span></div><div class="bar" style="--p:${n}%;--t:${threshold()}%"><i></i><s></s></div><div>Etken: ${why(d.x)}</div><small>${d.w}. hafta: antrenman ${d.x[0]} dk, ${d.x[1]} sprint, ${d.x[2]} sa uyku</small></article>`;
};
function draw() {
  const T = threshold(),
    h = Math.ceil(T / 2);
  $("tv").textContent = "%" + T;
  $("rule").innerHTML =
    `Uyarı: <b>%${T} ve üzeri</b><br>İzle: <b>%${h}–${T - 1}</b><br>Düşük risk: <b>%${h - 1} ve altı</b>`;
  const L = Object.values(latest).sort((a, c) => risk(c.x) - risk(a.x)),
    count = { y: 0, i: 0, o: 0 };
  L.forEach((d) => count[level(risk(d.x))[0]]++);
  $("list").innerHTML = L.map(card).join("");
  $("stats").innerHTML = [
    ["y", "Yüksek risk"],
    ["i", "İzle"],
    ["o", "Düşük risk"],
  ]
    .map(([c, l]) => `<div class="stat ${c}"><span class="num">${count[c]}</span>${l}</div>`)
    .join("");
  $("sum").textContent = count.y
    ? "Uyarı verilen oyuncuların antrenman yükünü kendileriyle birlikte gözden geçirin."
    : "Bu eşikte uyarı yok. Bu, sakatlık olmayacağı anlamına gelmez.";
  const x = [0, 1, 2].map((i) => +$("s" + i).value);
  x.forEach((v, i) => ($("v" + i).textContent = v));
  $("v0").textContent = `${x[0]} dk (${Math.floor(x[0] / 60)} sa ${x[0] % 60} dk)`;
  const p = risk(x),
    [c, l] = level(p),
    n = Math.round(p * 100);
  $("out").innerHTML =
    `<div class="${c}"><div class="ring" style="--p:${n}%"><span>%${n}</span></div><h3>${l}</h3><p>Etken: ${why(x)}</p></div>`;
  const g = [[], [], [], []];
  for (const d of test) {
    const a = level(risk(d.x))[0] === "y";
    g[a ? (d.y ? 0 : 2) : d.y ? 3 : 1].push(d);
  }
  const [hit, quiet, fake, miss] = g.map((a) => a.length),
    inj = hit + miss,
    warn = hit + fake;
  const box = (c, title, i) =>
    `<div class="box ${c}"><p><b>${title}</b> (${g[i].length} tahmin)</p>${[10, 11, 12]
      .map(
        (w) =>
          `<p>${w}. hafta</p><div class="chips">${
            g[i]
              .filter((d) => d.w === w)
              .map((d) => `<span class="code">${d.o}</span>`)
              .join("") || "Kimse"
          }</div>`,
      )
      .join("")}</div>`;
  $("perf").innerHTML =
    `<div class="box"><p>Uyarı eşiği: <b>%${T}</b></p><p>Yaşanan <b>${inj}</b> sakatlıktan <b>${hit}</b> tanesi için uyarı verilmişti.</p><p>Verilen <b>${warn}</b> uyarıdan <b>${fake}</b> tanesi boş alarmdı.</p></div>
<div class="two"><div><h3>Model haklı çıktı: ${hit + quiet} tahmin</h3>${box("o", "Uyardı, sakatlandı", 0)}${box("o", "Uyarmadı, sakatlanmadı", 1)}</div>
<div><h3>Model yanıldı: ${fake + miss} tahmin</h3>${box("i", "Boş alarm: uyardı, sakatlanmadı", 2)}${box("y", "Kaçırdı: uyarmadı, sakatlandı", 3)}</div></div>
<details><summary>Ders için teknik terimler</summary><p>Duyarlılık (uyarılan sakat / tüm sakat): ${hit}/${inj}</p><p>Kesinlik (doğru uyarı / tüm uyarı): ${hit}/${warn}</p><p>Gerçek kullanımda daha çok hafta, sakatlık geçmişi ve uzman doğrulaması gerekir.</p></details>`;
}
// Bir satırı denetler: sorun yoksa kaydeder ve "" döner, varsa nedeni döner.
function addRow(line) {
  const parts = line.split(",").map((v) => v.trim());
  if (parts.length !== 5 && parts.length !== 6) return "5 alan olmalı";
  if (!/^O-\d{2}$/.test(parts[0])) return "oyuncu kodu O-07 biçiminde olmalı";
  const values = parts.slice(1, 5);
  if (values.includes("")) return "boş alan var";
  const [week, minutes, sprints, sleep] = values.map(Number);
  if (!Number.isInteger(week) || week < 1) return "hafta 1 veya daha büyük tam sayı olmalı";
  if (!(minutes >= 0 && minutes <= 600)) return "dakika 0-600 arasında olmalı";
  if (!(sprints >= 0 && sprints <= 200)) return "sprint 0-200 arasında olmalı";
  if (!(sleep >= 0 && sleep <= 14)) return "uyku 0-14 arasında olmalı";
  latest[parts[0]] = { o: parts[0], w: week, x: [minutes, sprints, sleep] };
  return "";
}

function showResult(added, errors) {
  $("msg").textContent =
    !added && !errors.length ? "En az bir satır girin." : `${added} satır eklendi. ${errors.join(". ")}`;
  if (added) $("msg").insertAdjacentHTML("beforeend", ' <a href="#uyarilar">Uyarıları gör</a>');
  if (added) toast(`${added} kayıt eklendi`);
  draw();
}

function toast(text) {
  const box = document.createElement("div");
  box.className = "toast";
  box.setAttribute("role", "status");
  box.textContent = text;
  document.body.append(box);
  setTimeout(() => box.remove(), 3000);
}

$("add").onclick = () => {
  let added = 0;
  const errors = [];
  $("csv").value.split("\n").forEach((line, i) => {
    if (!line.trim() || line.trim().startsWith("oyuncu")) return;
    const error = addRow(line);
    if (error) errors.push(`Satır ${i + 1}: ${error}`);
    else added++;
  });
  showResult(added, errors);
};

// Tek oyuncu formu (form sayfada varsa çalışır)
$("single")?.addEventListener("submit", (event) => {
  event.preventDefault();
  const form = new FormData(event.target);
  const line = ["oyuncu", "hafta", "dakika", "sprint", "uyku"].map((k) => form.get(k)).join(",");
  const error = addRow(line);
  showResult(error ? 0 : 1, error ? [error] : []);
  if (!error) event.target.reset();
});

["t", "s0", "s1", "s2"].forEach((i) => ($(i).oninput = draw));
const views = ["uyarilar", "hesapla", "veri", "model", "etik"];
function route() {
  const h = location.hash.slice(1),
    v = views.includes(h) ? h : views[0];
  document.querySelectorAll("[data-v]").forEach((e) => (e.hidden = e.dataset.v !== v));
  document
    .querySelectorAll("nav a")
    .forEach((a) =>
      a.hash === "#" + v
        ? a.setAttribute("aria-current", "page")
        : a.removeAttribute("aria-current"),
    );
  scrollTo(0, 0);
}
onhashchange = route;
draw();
route();
