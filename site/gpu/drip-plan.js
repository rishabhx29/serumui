// A list of tasks fed by a drip: blood runs down a tube beside it as tasks get done, and each has a vessel that fills.
import { pictureStage } from "./picture-stage.js?v=12";

const WORDS = ["Waiting", "In progress", "Done", "Stuck"];
const NAMES = ["waiting", "working", "done", "stuck"];
const BLOCKED = 16, NO_PARENT = 1000;

function make(tag, name, text = "") {
  const el = document.createElement(tag);
  el.className = name;
  el.textContent = text;
  return el;
}

/**
 * Fills `host` with the plan. `tasks` are `{ id, title, text, status, needs, open, parts }`, 32 with their parts. `status` is
 * "waiting", "working", "done" or "stuck", `needs` lists ids of earlier tasks, and `parts` are `{ title, text, status, tools }`.
 * A task with parts takes its status from them. `onChange(list)` hears the status of every task after a click.
 */
export async function dripPlan(host, { wasm, tasks, tints = ["#0a0708", "#c4101d", "#f6ece6"], backend = "auto", onChange, onError } = {}) {
  // Parts follow their task, so a row's place in this list is its number in Blood.
  const rows = tasks.flatMap(task => [{ task }, ...(task.parts ?? []).map(part => ({ task: part, parent: task }))]);
  if (rows.length > 32) throw new Error("drip-plan: at most 32 tasks and parts");
  const number = new Map(rows.map((row, i) => [row.task, i]));
  const byId = new Map(tasks.map(task => [task.id, task]));
  const before = task => (task.needs ?? []).map(id => byId.get(id)).filter(Boolean);
  const inner = make("div", "drip-inner"), list = make("ul", "drip-list");
  inner.append(list);
  host.classList.add("drip");
  host.append(inner);
  let view = null;

  const line = (row, i) => {
    const { task } = row, li = make("li", row.parent ? "drip-part" : "drip-task");
    row.bar = make("div", "drip-row");
    row.turn = make("button", "drip-turn");
    row.turn.type = "button";
    row.turn.onclick = () => turn(i);
    row.name = make("button", "drip-name", task.title);
    row.name.type = "button";
    row.word = make("span", "drip-word");
    row.fold = make("div", "drip-fold");
    const body = make("div", "drip-body");
    body.id = "drip-" + Math.random().toString(36).slice(2);
    if (task.text) body.append(make("p", "drip-text", task.text));
    if (task.tools?.length) {
      const tools = make("p", "drip-tools");
      tools.append(...task.tools.map(t => make("span", "", t)));
      body.append(tools);
    }
    if (task.parts?.length) {
      const inside = make("ul", "drip-parts");
      inside.append(...task.parts.map(part => line(rows[number.get(part)], number.get(part))));
      body.append(inside);
    }
    row.fold.append(body);
    row.name.setAttribute("aria-controls", body.id);
    row.name.onclick = () => open(row, row.name.getAttribute("aria-expanded") !== "true");
    row.bar.append(row.turn, row.name, row.word);
    li.append(row.bar, row.fold);
    open(row, !!task.open);
    return li;
  };
  function open(row, on) {
    row.name.setAttribute("aria-expanded", String(on));
    row.fold.classList.toggle("on", on);
    // What is folded away cannot be reached with the keyboard.
    row.fold.inert = !on;
  }
  tasks.forEach(task => list.append(line(rows[number.get(task)], number.get(task))));

  function show() {
    rows.forEach((row, i) => {
      const state = view.ask("progress", i), blocked = !!(state & BLOCKED), at = state & 3;
      const waits = blocked ? before(row.parent ?? row.task).filter(t => (view.ask("progress", number.get(t)) & 3) !== 2).map(t => t.title) : [];
      row.status = NAMES[at];
      row.bar.dataset.status = row.status;
      row.bar.classList.toggle("is-blocked", blocked);
      row.word.textContent = blocked ? (row.parent ? "" : "After " + waits[0] + (waits.length > 1 ? " +" + (waits.length - 1) : "")) : WORDS[at];
      row.turn.setAttribute("aria-label", row.task.title + ": " + WORDS[at] + (blocked ? ". Waits for " + waits.join(" and ") : ""));
      row.turn.setAttribute("aria-disabled", String(blocked));
    });
  }
  function turn(i) {
    if (!view) return;
    if (!view.ask("turn", i)) {
      // It has to wait. The row shakes its head.
      const { bar } = rows[i];
      bar.classList.remove("no");
      void bar.offsetWidth;
      bar.classList.add("no");
      return;
    }
    show();
    onChange?.(rows.map(row => ({ title: row.task.title, status: row.status })));
  }
  function place() {
    if (!view) return;
    const top = inner.getBoundingClientRect();
    rows.forEach((row, i) => {
      const r = row.turn.getBoundingClientRect(), y = r.top + r.height / 2;
      const fold = row.parent && rows[number.get(row.parent)].fold.getBoundingClientRect();
      view.send("place", i, r.left + r.width / 2 - top.left, y - top.top, +(!fold || y + 8 < fold.bottom));
    });
  }

  const drawn = await pictureStage(inner, {
    prefix: "drip", wasm, tints, backend, images: [], onError, kind: "",
    label: "Progress",
    setup(call) {
      rows.forEach(row => call("add", row.parent ? number.get(row.parent) : NO_PARENT));
      rows.forEach((row, i) => {
        call("set", i, Math.max(0, NAMES.indexOf(row.task.status)));
        if (!row.parent) before(row.task).forEach(first => call("need", i, number.get(first)));
      });
    },
    say: state => (state & 255) + " of " + (state >>> 8) + " tasks done",
  });
  if (!drawn) { inner.remove(); host.classList.remove("drip"); return null; }
  view = drawn;
  view.canvas.setAttribute("role", "img");
  view.canvas.tabIndex = -1;
  // Rows move while a fold opens, so their places follow every change of height.
  const sizes = new ResizeObserver(place);
  [inner, ...rows.map(row => row.fold)].forEach(el => sizes.observe(el));
  show();
  place();
  const off = view.remove;
  return Object.assign(view, {
    /** Moves on the first task that can be moved on, or with a negative number starts the plan again. */
    step(n) {
      if (n < 0) {
        rows.forEach((row, i) => view.send("set", i, Math.max(0, NAMES.indexOf(row.task.status))));
        show();
        return;
      }
      const next = rows.findIndex((row, i) => !row.task.parts?.length && !(view.ask("progress", i) & BLOCKED) && row.status !== "done");
      if (next < 0) return;
      if (rows[next].parent) open(rows[number.get(rows[next].parent)], true);
      turn(next);
    },
    turn,
    remove() { sizes.disconnect(); off(); inner.remove(); host.classList.remove("drip"); },
  });
}
