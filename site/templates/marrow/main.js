// Marrow: a blood bank's control room. The vials are drawn by serumui.gpu; everything else is plain HTML.
import { mount } from "../../gpu/serum-gpu.js?v=9";
import { bloodGlass } from "../../gpu/blood-glass.js?v=9";
import { DAYS, MONTHS, ON_TIME, REQUESTS, SITES, SPOKEN, STATUSES, TYPES, WEEK, YEARS } from "./data.js";

const wasm = new URL("../../gpu/serum_gpu.wasm?v=9", import.meta.url).href;
const SAFE_DAYS = 3;
const URGENCY = ["Needed now", "Needed today", "Planned"];
const $ = (id) => document.getElementById(id);
const whole = (n) => Math.round(n).toLocaleString("en-US");
const sum = (list) => list.reduce((a, b) => a + b, 0);
const units = (n) => `${whole(n)} ${n === 1 ? "unit" : "units"}`;

let site = "all", chosen = -1, status = -1, month = MONTHS.length - 1, vials = null, glass = null, undo = null;
const donated = [0, 0];
const indexes = () => (site === "all" ? SITES.map((_, i) => i) : [+site]);
const total = (field, type) => sum(indexes().map((i) => SITES[i][field][type]));
const cover = (type) => total("stock", type) / total("use", type);
const mine = (request) => site === "all" || request.site === +site;
const waiting = () => REQUESTS.filter((r) => r.status === 0 && mine(r)).sort((a, b) => a.urgency - b.urgency || a.minutes - b.minutes);
const ago = (minutes) => (minutes < 1 ? "just now" : minutes < 60 ? `${minutes} min ago` : `${Math.floor(minutes / 60)} h ago`);

/* ---- changes ---- */
function take(type, count, at) {
  const from = SITES[at], old = Math.min(from.ageing[type], count);
  from.stock[type] -= count;
  // The oldest blood leaves first.
  from.ageing[type] -= old;
  return old;
}

function send(id) {
  const request = REQUESTS.find((r) => r.id === id), { type, units: count, site: at, place } = request;
  if (request.status || SITES[at].stock[type] < count) return;
  const old = take(type, count, at);
  request.status = 1;
  say(`${units(count)} of ${TYPES[type]} on the way to ${place}.`, () => {
    SITES[at].stock[type] += count;
    SITES[at].ageing[type] += old;
    request.status = 0;
  });
  draw();
}

function arrive(id) {
  const request = REQUESTS.find((r) => r.id === id);
  request.status = 2;
  say(`Request ${id} arrived at ${request.place}.`, () => { request.status = 1; });
  draw();
}

function give(type, count) {
  const at = site === "all" ? 0 : +site, home = SITES[at];
  const added = Math.min(count, home.room[type] - home.stock[type]);
  home.stock[type] += added;
  donated[at] += added;
  const left = count - added;
  say(added ? `${units(added)} of ${TYPES[type]} added at ${home.name}.${left ? ` There was no room for ${left} more.` : ""}` : `${home.name} has no room for more ${TYPES[type]}.`,
    added && (() => { home.stock[type] -= added; donated[at] -= added; }));
  draw();
}

/* ---- message with undo ---- */
let quiet = 0;
function say(text, back) {
  clearTimeout(quiet);
  undo = back || null;
  const toast = $("toast");
  toast.textContent = text;
  if (undo) {
    const button = Object.assign(document.createElement("button"), { type: "button", textContent: "Undo" });
    button.onclick = () => { undo?.(); undo = null; toast.classList.remove("on"); draw(); };
    toast.append(button);
  }
  toast.classList.add("on");
  const hide = () => { if (toast.matches(":hover, :focus-within")) quiet = setTimeout(hide, 2000); else toast.classList.remove("on"); };
  quiet = setTimeout(hide, 7000);
}

/* ---- overview ---- */
function headline() {
  const lowest = TYPES.map((_, i) => i).sort((a, b) => cover(a) - cover(b))[0], days = cover(lowest);
  $("headline").textContent = days < SAFE_DAYS
    ? `${days.toFixed(1)} days of ${SPOKEN[lowest]} left`
    : "Every type is above three days";
}

function tubes() {
  const box = $("tubes");
  if (!box.children.length) {
    box.innerHTML = TYPES.map((type, i) => `<button type="button" data-type="${i}"><b>${type}</b><span></span><small></small></button>`).join("");
    box.addEventListener("click", (e) => {
      const button = e.target.closest("button");
      if (!button) return;
      chosen = chosen === +button.dataset.type ? -1 : +button.dataset.type;
      const r = button.getBoundingClientRect(), all = $("vials").getBoundingClientRect();
      vials?.pulse((r.left + r.width * 0.3 - all.left) / all.width, 0.5);
      draw();
    });
    const light = (e) => vials?.send("hot", +(e.target.closest("button")?.dataset.type ?? (chosen < 0 ? 99 : chosen)));
    box.addEventListener("pointerover", light);
    box.addEventListener("focusin", light);
    box.addEventListener("pointerleave", () => vials?.send("hot", chosen < 0 ? 99 : chosen));
  }
  TYPES.forEach((type, i) => {
    const button = box.children[i], stock = total("stock", i), room = total("room", i), days = cover(i), low = days < SAFE_DAYS;
    button.classList.toggle("low", low);
    button.setAttribute("aria-pressed", chosen === i);
    button.setAttribute("aria-label", `${SPOKEN[i]}: ${units(stock)}, ${days.toFixed(1)} days${low ? ", low" : ""}`);
    button.children[1].textContent = whole(stock);
    button.children[2].textContent = `${days.toFixed(1)} days`;
    // Without a GPU these two draw a plain bar and its line.
    button.style.setProperty("--level", stock / room);
    button.style.setProperty("--mark", (total("use", i) * SAFE_DAYS) / room);
    vials?.send("level", i, stock / room, (total("use", i) * SAFE_DAYS) / room);
  });
  vials?.send("hot", chosen < 0 ? 99 : chosen);
}

function queue() {
  const list = waiting().filter((r) => chosen < 0 || r.type === chosen);
  $("queue-title").textContent = chosen < 0 ? "Waiting for blood" : `Waiting for ${TYPES[chosen]}`;
  $("clear").hidden = chosen < 0;
  $("queue").innerHTML = list.length
    ? list.map((r) => {
        const short = r.units - SITES[r.site].stock[r.type];
        return `<li><span class="type">${TYPES[r.type]}</span><div><b>${r.place}</b><small${r.urgency ? "" : ' class="now"'}>${URGENCY[r.urgency]}, ${ago(r.minutes)}</small></div>
          <button type="button" data-send="${r.id}" ${short > 0 ? "disabled" : ""} aria-label="${short > 0 ? `${short} short for ${r.place}` : `Send ${units(r.units)} to ${r.place}`}">${short > 0 ? `${short} short` : `Send ${r.units}`}</button></li>`;
      }).join("")
    : '<li class="none">Nobody is waiting.</li>';
}

function facts() {
  const here = indexes(), stock = sum(TYPES.map((_, i) => total("stock", i)));
  const given = sum(here.map((i) => YEARS.now[i][11] + donated[i])), last = sum(here.map((i) => YEARS.before[i][11]));
  const weight = here.map((i) => sum(YEARS.now[i])), share = (k) => sum(here.map((i, n) => ON_TIME[i][k] * weight[n])) / sum(weight);
  const change = (given / last - 1) * 100, points = share(1);
  const rows = [
    ["On the shelf", whole(stock), `${whole((stock / sum(TYPES.map((_, i) => total("room", i)))) * 100)}% of the room we have`],
    ["Given in December", whole(given), `${change < 0 ? "Down" : "Up"} ${Math.abs(change).toFixed(1)}% on last year`],
    ["Arrived in time", `${share(0).toFixed(1)}%`, `${points < 0 ? "Down" : "Up"} ${Math.abs(points).toFixed(1)} points since November`],
    ["Expires within three days", whole(sum(TYPES.map((_, i) => total("ageing", i)))), "Leaves the shelf first"],
  ];
  $("facts").innerHTML = rows.map(([name, value, note]) => `<div><dt>${name}</dt><dd><b>${value}</b><span>${note}</span></dd></div>`).join("");
}

/* ---- donations by month ---- */
const series = (year) => MONTHS.map((_, m) => sum(indexes().map((i) => YEARS[year][i][m] + (year === "now" && m === 11 ? donated[i] : 0))));
let columns = [];
function year() {
  const box = $("year"), w = box.clientWidth, h = box.clientHeight, now = series("now"), before = series("before");
  if (!w) return;
  const step = 10 ** Math.floor(Math.log10(Math.max(...now, ...before))), top = Math.ceil(Math.max(...now, ...before) / step) * step;
  const x = (m) => 44 + (m / 11) * (w - 62), y = (v) => 12 + (1 - v / top) * (h - 44);
  // A curve that never rises above its own points.
  const path = (list) => list.map((v, m) => (m ? `C${(x(m - 1) + x(m)) / 2} ${y(list[m - 1])} ${(x(m - 1) + x(m)) / 2} ${y(v)} ${x(m)} ${y(v)}` : `M${x(0)} ${y(v)}`)).join("");
  columns = MONTHS.map((_, m) => x(m));
  const lines = [0, 0.5, 1].map((k) => `<line x1="44" x2="${w - 18}" y1="${y(top * k)}" y2="${y(top * k)}"/><text x="34" y="${y(top * k) + 4}" text-anchor="end">${top * k >= 1000 ? `${(top * k) / 1000}k` : top * k}</text>`).join("");
  const every = w < 460 ? 2 : 1;
  box.innerHTML = `<svg width="${w}" height="${h}" aria-hidden="true"><defs><linearGradient id="fade" x1="0" x2="0" y1="0" y2="1"><stop stop-color="var(--blood)" stop-opacity=".75"/><stop offset="1" stop-color="var(--blood)" stop-opacity="0"/></linearGradient></defs>
    <g class="grid">${lines}${MONTHS.map((name, m) => (m % every ? "" : `<text x="${x(m)}" y="${h - 6}" text-anchor="middle">${name}</text>`)).join("")}</g>
    <path d="${path(now)}L${x(11)} ${y(0)}L${x(0)} ${y(0)}Z" fill="url(#fade)"/><path class="before" d="${path(before)}"/><path class="now" d="${path(now)}"/>
    <line class="at" x1="${x(month)}" x2="${x(month)}" y1="12" y2="${y(0)}"/><circle cx="${x(month)}" cy="${y(now[month])}" r="6"/></svg>`;
  const change = (now[month] / before[month] - 1) * 100, text = `${MONTHS[month]}: ${whole(now[month])}, ${change < 0 ? "down" : "up"} ${Math.abs(change).toFixed(1)}% on last year`;
  $("year-read").textContent = text;
  box.setAttribute("aria-valuenow", month + 1);
  box.setAttribute("aria-valuetext", text);
}
$("year").addEventListener("pointermove", (e) => {
  const at = e.clientX - $("year").getBoundingClientRect().left;
  const near = columns.reduce((best, x, m) => (Math.abs(x - at) < Math.abs(columns[best] - at) ? m : best), 0);
  if (near !== month) { month = near; year(); }
});
$("year").addEventListener("keydown", (e) => {
  const to = { ArrowLeft: month - 1, ArrowDown: month - 1, ArrowRight: month + 1, ArrowUp: month + 1, Home: 0, End: 11 }[e.key];
  if (to === undefined) return;
  e.preventDefault();
  month = Math.min(11, Math.max(0, to));
  year();
});

function week() {
  const cells = WEEK.parts.map((_, p) => DAYS.map((_, d) => sum(indexes().map((i) => WEEK.sites[i][p][d])))), most = Math.max(...cells.flat());
  $("week").innerHTML = `<thead><tr><td></td>${DAYS.map((d) => `<th scope="col">${d}</th>`).join("")}</tr></thead><tbody>${WEEK.parts
    .map((part, p) => `<tr><th scope="row">${part}</th>${cells[p].map((n) => `<td style="--n:${(n / most).toFixed(2)}">${n}</td>`).join("")}</tr>`).join("")}</tbody>`;
}

/* ---- requests ---- */
function table() {
  const words = $("search").value.trim().toLowerCase().replace(/-/g, "\u2212");
  const all = REQUESTS.filter(mine);
  $("chips").innerHTML = ["All", ...STATUSES].map((name, i) => `<button type="button" data-status="${i - 1}" aria-pressed="${status === i - 1}">${name} ${i ? all.filter((r) => r.status === i - 1).length : all.length}</button>`).join("");
  const rows = all.filter((r) => (status < 0 || r.status === status) && `${r.id} ${r.place} ${TYPES[r.type]} ${SPOKEN[r.type]}`.toLowerCase().includes(words));
  $("table").innerHTML = `<thead><tr><th scope="col">Number</th><th scope="col">Hospital</th><th scope="col">Type</th><th scope="col">Units</th><th scope="col">From</th><th scope="col">Asked</th><th scope="col">Status</th><th scope="col"><span class="sr">Next step</span></th></tr></thead><tbody>${rows
    .map((r) => {
      const short = r.units - SITES[r.site].stock[r.type];
      const next = r.status === 0 ? `<button type="button" data-send="${r.id}" ${short > 0 ? "disabled" : ""}>${short > 0 ? `${short} short` : "Send"}</button>` : r.status === 1 ? `<button type="button" data-arrive="${r.id}">Mark arrived</button>` : "";
      return `<tr><td>${r.id}</td><th scope="row">${r.place}<small${r.urgency ? "" : ' class="now"'}>${URGENCY[r.urgency]}</small></th><td class="type">${TYPES[r.type]}</td><td>${r.units}</td><td>${SITES[r.site].name}</td><td>${ago(r.minutes)}</td><td><span class="state s${r.status}">${STATUSES[r.status]}</span></td><td>${next}</td></tr>`;
    }).join("") || '<tr><td colspan="8" class="none">No request matches.</td></tr>'}</tbody>`;
}

/* Redrawing replaces the buttons, so put the keyboard back where it was. */
function draw() {
  const held = document.activeElement, key = ["send", "arrive", "status"].find((k) => held?.dataset?.[k]), spot = key && held.closest("ul, table, .chips"), at = spot && [...spot.querySelectorAll("button")].indexOf(held);
  headline(); tubes(); queue(); facts(); year(); week(); table();
  const count = waiting().length, badge = document.querySelector("[data-waiting]");
  badge.textContent = count;
  badge.hidden = !count;
  if (spot && !spot.contains(document.activeElement)) {
    const buttons = [...spot.querySelectorAll("button:not(:disabled)")];
    buttons[Math.min(at, buttons.length - 1)]?.focus();
  }
}

document.addEventListener("click", (e) => {
  const { send: out, arrive: there, status: only } = e.target.closest("button")?.dataset ?? {};
  if (out) send(+out);
  if (there) arrive(+there);
  if (only) { status = +only; draw(); }
});
$("clear").onclick = () => { chosen = -1; draw(); $("tubes").firstElementChild.focus(); };
$("search").oninput = table;
$("site").onchange = (e) => { site = e.target.value; draw(); };

/* ---- logging a donation ---- */
const form = $("form");
$("form-types").innerHTML = TYPES.map((t, i) => `<label><input type="radio" name="type" value="${i}" required aria-label="${SPOKEN[i]}" /><span>${t}</span></label>`).join("");
$("log").addEventListener("click", () => {
  const first = chosen < 0 ? TYPES.map((_, i) => i).sort((a, b) => cover(a) - cover(b))[0] : chosen;
  const type = form.querySelectorAll("[name=type]")[first];
  type.checked = true;
  form.returnValue = "";
  form.showModal();
  type.focus();
});
$("cancel").onclick = () => form.close();
form.addEventListener("click", (e) => { if (e.target === form) form.close(); });
form.addEventListener("close", () => { if (form.returnValue === "ok") give(+form.querySelector("[name=type]:checked").value, Math.floor(+$("units").value)); });

/* ---- export ---- */
$("export").onclick = () => {
  const cell = (v) => `"${String(v).replaceAll('"', '""')}"`;
  const rows = [["Number", "Hospital", "Type", "Units", "From", "Urgency", "Status"], ...REQUESTS.filter(mine).map((r) => [r.id, r.place, TYPES[r.type], r.units, SITES[r.site].name, URGENCY[r.urgency], STATUSES[r.status]])];
  const file = URL.createObjectURL(new Blob(["\ufeff" + rows.map((row) => row.map(cell).join(",")).join("\r\n")], { type: "text/csv" }));
  Object.assign(document.createElement("a"), { href: file, download: "marrow-requests.csv" }).click();
  setTimeout(() => URL.revokeObjectURL(file), 1000);
  say("Requests saved as marrow-requests.csv.");
};

/* ---- pages and theme ---- */
function route() {
  const requests = location.hash === "#requests";
  $("overview-view").hidden = requests;
  $("requests-view").hidden = !requests;
  document.querySelectorAll("nav a").forEach((a) => {
    if ((a.hash === "#requests") === requests) a.setAttribute("aria-current", "page"); else a.removeAttribute("aria-current");
  });
  if (["", "#overview", "#requests"].includes(location.hash)) scrollTo(0, 0);
  year();
}
addEventListener("hashchange", route);

function theme(name) {
  document.documentElement.dataset.theme = name;
  // The button names what it switches to.
  $("theme").textContent = name === "light" ? "Dark" : "Light";
  $("theme").setAttribute("aria-label", `Switch to ${name === "light" ? "dark" : "light"}`);
  vials?.retint();
  glass?.retint();
}
$("theme").onclick = () => {
  const name = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
  theme(name);
  try { localStorage.setItem("marrow-theme", name); } catch { /* The page also works without storage. */ }
};
try { theme(localStorage.getItem("marrow-theme") === "light" ? "light" : "dark"); } catch { /* Stays dark. */ }

/* ---- scenes ---- */
const canvas = $("vials"), tints = ["var(--page)", "var(--blood)", "#f6e9e2"];
function shape(call) {
  const w = canvas.clientWidth, h = canvas.clientHeight;
  if (w) call("shape", 34, h - 8, Math.min(38, (w / TYPES.length) * 0.31), 0, 0);
}
draw();
route();
new ResizeObserver(() => { if (vials) shape(vials.send); year(); }).observe(document.querySelector(".stock"));
document.fonts.ready.then(year);
try {
  vials = await mount(canvas, { wasm, prefix: "vials", tints, transparent: true, setup: (call) => { call("count", TYPES.length); shape(call); }, onError: plain });
  if (vials) { document.querySelector(".stock").dataset.live = ""; tubes(); }
} catch (error) {
  plain(error);
}
function plain(error) {
  // The bars in style.css take over.
  delete document.querySelector(".stock").dataset.live;
  vials = null;
  console.warn(error);
}
glass = await bloodGlass($("log"), { wasm, tints, drop: 200 });
