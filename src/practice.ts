import "./styles.css";
import "./practice.css";
import { initTheme } from "./themes";
import { mountPalette } from "./palette";
import { DRILLS, LESSONS, SANDBOX, type Drill } from "./drills";

initTheme();
mountPalette();

const STORE = "yankr:practice";
const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;

function loadDone(): Set<string> {
  try {
    const raw = localStorage.getItem(STORE);
    return new Set(raw ? (JSON.parse(raw) as string[]) : []);
  } catch {
    return new Set();
  }
}
function saveDone(s: Set<string>) {
  try {
    localStorage.setItem(STORE, JSON.stringify([...s]));
  } catch {
    /* ignore */
  }
}

const done = loadDone();
const params = new URLSearchParams(location.search);
const exCmd = params.get("cmd");
const mode: "drill" | "sandbox" | "cmd" = exCmd ? "cmd" : params.has("sandbox") ? "sandbox" : "drill";

let idx = Math.max(0, DRILLS.findIndex((d) => d.id === params.get("d")));
let keys = 0;
let startTime = 0;
let timer = 0;
let solved = false;
let solvedMs = 0;
let lastKeys: string[] = [];

const EXPLAIN: [RegExp, string][] = [
  [/^%?s\//, "Substitute: replace the pattern with the replacement (g = every match on the line, % = whole file)."],
  [/^g\//, ":g runs a command on every line matching the pattern."],
  [/^v\//, ":v runs a command on every line NOT matching the pattern."],
  [/^sort/, ":sort sorts lines alphabetically."],
  [/^\d+,?\d*d/, "Delete the given line range."],
  [/^normal/, ":normal runs Normal-mode keys as if typed."],
  [/^\d+$/, "A bare number jumps to that line."],
];

function keyName(e: KeyboardEvent): string | null {
  if (["Shift", "Control", "Alt", "Meta", "CapsLock"].includes(e.key)) return null;
  const ARROWS: Record<string, string> = { ArrowLeft: "←", ArrowRight: "→", ArrowUp: "↑", ArrowDown: "↓", Backspace: "⌫", Tab: "⇥" };
  const k = e.key === "Escape" ? "<Esc>" : e.key === "Enter" ? "<CR>" : e.key === " " ? "␣" : ARROWS[e.key] ?? (e.key.length > 1 ? `<${e.key}>` : e.key);
  return e.ctrlKey ? `<C-${e.key}>` : k;
}

function parseStart(d: Drill) {
  const at = d.start.indexOf("|");
  return { text: d.start.replace("|", ""), pos: Math.max(0, at) };
}

function fmtTime(ms: number) {
  return (ms / 1000).toFixed(1) + "s";
}

function renderList() {
  const nav = $("drills");
  let html = "";
  let cur = "";
  DRILLS.forEach((d, i) => {
    if (d.lesson !== cur) {
      if (cur) html += "</ol>";
      cur = d.lesson;
      html += `<h3>${LESSONS[d.lesson] ?? d.lesson}</h3><ol>`;
    }
    html += `<li><a href="?d=${d.id}" data-i="${i}" class="${i === idx ? "cur" : ""} ${done.has(d.id) ? "done" : ""}">${d.title}</a></li>`;
  });
  nav.innerHTML = html + "</ol>";
  $("progress").textContent = `${done.size}/${DRILLS.length} done`;
}

function esc(s: string) {
  return s.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);
}

async function boot() {
  const [{ EditorState }, view, { vim, Vim, getCM }, lang] = await Promise.all([
    import("@codemirror/state"),
    import("@codemirror/view"),
    import("@replit/codemirror-vim"),
    import("@codemirror/language"),
  ]);
  const { EditorView, lineNumbers, drawSelection, highlightActiveLine, keymap } = view;
  // easter egg: :wq / :x leave for the "you exited Vim" page instead of running
  // params.input is what the user typed (keeps "q!" and abbreviations); fall back to the command name
  const bye = (c: string) => (_cm: unknown, p?: { input?: string }) => {
    const typed = (p?.input ?? "").replace(/^:/, "").trim();
    location.href = "/saved/?c=" + encodeURIComponent(/^[a-zA-Z]+!?$/.test(typed) ? typed : c);
  };
  for (const [name, prefix] of [["quit", "q"], ["wq", "wq"], ["xit", "x"], ["exit", "exi"], ["qall", "qa"], ["quitall", "quita"], ["wqall", "wqa"], ["xall", "xa"], ["cquit", "cq"]] as const)
    Vim.defineEx(name, prefix, bye(name));
  Vim.map("ZZ", ":wq<CR>", "normal");
  Vim.map("ZQ", ":q!<CR>", "normal");

  const theme = EditorView.theme({
    "&": { color: "var(--text)", backgroundColor: "var(--mantle)", height: "100%" },
    ".cm-content": { fontFamily: "var(--mono)", caretColor: "var(--text)" },
    ".cm-scroller": { fontFamily: "var(--mono)", lineHeight: "1.6" },
    ".cm-gutters": { backgroundColor: "var(--mantle)", color: "var(--overlay0)", border: "none" },
    ".cm-activeLine": { backgroundColor: "var(--surface0)" },
    ".cm-activeLineGutter": { backgroundColor: "var(--surface0)", color: "var(--text)" },
    ".cm-fat-cursor": { background: "var(--text) !important", color: "var(--base) !important" },
    "&:not(.cm-focused) .cm-fat-cursor": { background: "none !important", outline: "solid 1px var(--text)" },
    ".cm-cursor": { borderLeftColor: "var(--text)" },
    ".cm-selectionBackground, &.cm-focused .cm-selectionBackground": { backgroundColor: "var(--surface2) !important" },
    ".cm-searchMatch": { backgroundColor: "var(--surface1)", outline: "1px solid var(--yellow)" },
    ".cm-panels": { backgroundColor: "var(--crust)", color: "var(--text)" },
    ".cm-vim-panel input": { color: "var(--text)", fontFamily: "var(--mono)" },
  });

  const onChange = EditorView.updateListener.of((u) => {
    if (u.docChanged) check();
    if (u.docChanged || u.selectionSet) updatePos();
  });

  const ed = new EditorView({
    parent: $("editor"),
    state: EditorState.create({
      doc: "",
      extensions: [vim(), lineNumbers(), drawSelection(), highlightActiveLine(), lang.indentUnit.of("  "), keymap.of([]), theme, onChange, EditorState.tabSize.of(2)],
    }),
  });
  const cm = getCM(ed)!;

  const modeEl = $("mode");
  cm.on("vim-mode-change", (e: { mode: string; subMode?: string }) => {
    const m = e.mode === "visual" ? "visual" : e.mode === "insert" || e.mode === "replace" ? "insert" : "normal";
    modeEl.dataset.m = m;
    modeEl.textContent = (e.subMode ? `${e.mode} ${e.subMode}` : e.mode).toUpperCase();
  });

  ed.contentDOM.addEventListener(
    "keydown",
    (e) => {
      const k = keyName(e);
      if (!k || e.altKey || e.metaKey) return;
      if (solved && mode === "drill") return; // freeze keys + time once solved
      if (!startTime && mode === "drill") startTimer();
      keys++;
      lastKeys.push(k);
      if (lastKeys.length > 12) lastKeys.shift();
      $("keys").textContent = lastKeys.join("");
      renderStats();
    },
    true,
  );

  function updatePos() {
    const head = ed.state.selection.main.head;
    const line = ed.state.doc.lineAt(head);
    $("pos").textContent = `${line.number}:${head - line.from + 1}`;
  }

  function setDoc(text: string, pos: number) {
    ed.dispatch({ changes: { from: 0, to: ed.state.doc.length, insert: text }, selection: { anchor: Math.min(pos, text.length) } });
    const vs = cm.state.vim;
    if (vs && (vs.insertMode || vs.visualMode)) Vim.handleKey(cm, "<Esc>", "user");
    if (vs) Vim.handleKey(cm, "<Esc>", "user"); // clear any pending operator
    ed.dispatch({ selection: { anchor: Math.min(pos, text.length) } });
  }

  function renderStats() {
    const d = DRILLS[idx];
    if (mode !== "drill") {
      $("stats").textContent = `${keys} keys`;
      return;
    }
    const par = d.par ? ` / par ${d.par}` : "";
    const over = d.par && keys > d.par ? " over" : "";
    const elapsed = solved ? solvedMs : startTime ? Date.now() - startTime : 0;
    $("stats").innerHTML = `<span class="kc${over}">${keys}${par}</span> · <span id="time">${fmtTime(elapsed)}</span>`;
  }

  function startTimer() {
    startTime = Date.now();
    clearInterval(timer);
    timer = window.setInterval(() => {
      const t = document.getElementById("time");
      if (t) t.textContent = fmtTime(Date.now() - startTime);
    }, 100);
  }

  function renderTarget() {
    const d = DRILLS[idx];
    const cur = ed.state.doc.toString().split("\n");
    const tgt = d.target.split("\n");
    $("target").innerHTML = tgt
      .map((l, i) => `<div class="${cur[i] === l ? "ok" : "diff"}">${esc(l) || "&nbsp;"}</div>`)
      .concat(cur.length > tgt.length ? [`<div class="extra">− ${cur.length - tgt.length} extra line(s)</div>`] : [])
      .join("");
  }

  function check() {
    if (mode !== "drill") return;
    renderTarget();
    if (solved) return;
    const d = DRILLS[idx];
    if (ed.state.doc.toString() !== d.target) return;
    solved = true;
    clearInterval(timer);
    const t = startTime ? Date.now() - startTime : 0;
    solvedMs = t;
    ($("next") as HTMLButtonElement).hidden = false;
    done.add(d.id);
    saveDone(done);
    renderList();
    const par = d.par ? (keys <= d.par ? " · under par!" : ` · par ${d.par}`) : "";
    toast(`Solved in ${keys} keys · ${fmtTime(t)}${par} · Tab or Enter for next`);
    $("task").classList.add("solved");
  }

  $("next").addEventListener("click", () => { load(idx + 1); ed.focus(); });

  function load(i: number) {
    idx = (i + DRILLS.length) % DRILLS.length;
    const d = DRILLS[idx];
    const { text, pos } = parseStart(d);
    solved = false;
    solvedMs = 0;
    ($("next") as HTMLButtonElement).hidden = true;
    keys = 0;
    startTime = 0;
    clearInterval(timer);
    lastKeys = [];
    $("keys").textContent = "";
    $("task").classList.remove("solved");
    $("task-title").textContent = d.title;
    $("lesson").textContent = LESSONS[d.lesson] ?? d.lesson;
    $("hint").textContent = d.hint;
    $("hint").hidden = true;
    history.replaceState(null, "", `?d=${d.id}`);
    setDoc(text, pos);
    renderList();
    renderTarget();
    renderStats();
    ed.focus();
  }

  function toast(msg: string) {
    const el = $("toast");
    el.textContent = msg;
    el.classList.add("show");
    clearTimeout((toast as any).t);
    (toast as any).t = setTimeout(() => el.classList.remove("show"), 4000);
  }

  window.addEventListener(
    "keydown",
    (e) => {
      if (e.altKey && !e.ctrlKey && !e.metaKey) {
        const act: Record<string, () => void> = {
          KeyN: () => load(idx + 1),
          KeyP: () => load(idx - 1),
          KeyR: () => (mode === "drill" ? load(idx) : setDoc(SANDBOX, 0)),
          KeyH: () => ($("hint").hidden = !$("hint").hidden),
          KeyE: () => ed.focus(),
        };
        const f = act[e.code];
        if (f && (mode === "drill" || e.code === "KeyR" || e.code === "KeyE")) {
          e.preventDefault();
          e.stopPropagation();
          f();
        }
        return;
      }
      // Next drill once solved: Tab works in any vim mode, Enter outside insert mode.
      if (solved && mode === "drill" && (e.key === "Tab" || (e.key === "Enter" && modeEl.dataset.m !== "insert"))) {
        e.preventDefault();
        e.stopPropagation();
        load(idx + 1);
      }
    },
    true,
  );

  $("drills").addEventListener("click", (e) => {
    const a = (e.target as HTMLElement).closest("a[data-i]") as HTMLElement | null;
    if (!a) return;
    e.preventDefault();
    load(Number(a.dataset.i));
  });

  document.body.dataset.mode = mode;
  if (mode === "drill") {
    load(idx);
  } else {
    $("task-title").textContent = mode === "cmd" ? `:${exCmd}` : "Sandbox";
    $("lesson").textContent = mode === "cmd" ? "Free play" : "Free play";
    setDoc(SANDBOX, 0);
    renderStats();
    if (mode === "cmd" && exCmd) {
      const ex = exCmd.replace(/^:/, "");
      const why = EXPLAIN.find(([re]) => re.test(ex))?.[1] ?? "Ran this Ex command on the sample buffer.";
      try {
        Vim.handleEx(cm as any, ex);
        $("explain").textContent = why + " Press u to undo it and try again.";
      } catch (err) {
        $("explain").textContent = `Could not run :${ex} (${(err as Error).message}).`;
      }
    } else {
      $("explain").textContent = "Edit freely. Alt+r restores the sample text.";
    }
    ed.focus();
  }
  updatePos();
  $("loading").remove();
}

boot().catch((err) => {
  $("loading").textContent = "Editor failed to load: " + (err as Error).message;
});
