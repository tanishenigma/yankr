// Easter egg: ":wq" in the command menu (or the practice editor) lands here.
import "./themes.css";
import "./saved.css";
import { initTheme } from "./themes";
initTheme();

const term = document.getElementById("term")!;
const after = document.getElementById("after")!;
const rain = document.getElementById("rain")!;
const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;

// ?c=<command> picks the script. Every way out of Vim lands here.
const cmd = (new URLSearchParams(location.search).get("c") ?? "wq").replace(/^:/, "");
const SAVES = /^(wq|x|ZZ|wqa|wqall|xa|xall|xit|exit)/;
const DISCARD = /^(q|quit|qa|qall|quita|quitall)!$|^ZQ$/;
const shown = /^Z/.test(cmd) ? cmd : ":" + cmd;
let LINES: string[];
let quip: string;
if (/^cq|^cquit/.test(cmd)) {
  LINES = ["$ vim yankr.txt", '"yankr.txt" 1L, 42B', shown, "", "[process exited with code 1]"];
  quip = "Quit with an error code. Dramatic, but you are out.";
} else if (SAVES.test(cmd) && !DISCARD.test(cmd)) {
  LINES = ["$ vim yankr.txt", '"yankr.txt" 1L, 42B', shown, '"yankr.txt" 1L, 42B written', "", "[process exited with code 0]"];
  quip = "You even saved first. Responsible.";
} else if (DISCARD.test(cmd)) {
  LINES = ["$ vim yankr.txt", '"yankr.txt" 1L, 42B', shown, "(changes discarded, no regrets)", "", "[process exited with code 0]"];
  quip = "Quit without saving. Bold.";
} else {
  LINES = ["$ vim yankr.txt", '"yankr.txt" 1L, 42B', shown, "", "[process exited with code 0]"];
  quip = "No changes, no problem. The hardest part of Vim is over.";
}
// A random joke about the traditional way of exiting Vim (pulling the plug).
const JOKES = [
  "Somewhere, a power cable is breathing a sigh of relief.",
  "No power cords were harmed in the making of this exit.",
  "You skipped the sacred ritual of yanking the plug and apologising to the computer.",
  "Your computer will see another day. The plug stays in the wall.",
  "Unplugging the computer was never the answer. You knew that all along. Mostly.",
  "The power button is jealous. You did it with just your fingers.",
  "Plot twist: you did not need a screwdriver, a fire extinguisher or a priest.",
];
const memeEl = document.getElementById("meme");
if (memeEl) memeEl.textContent = JOKES[Math.floor(Math.random() * JOKES.length)];
const quipEl = document.getElementById("quip");
if (quipEl) quipEl.textContent = quip;

// Phase 1: only the terminal session. Phase 2: the terminal goes away and only the message remains.
function finish(): void {
  const showMessage = () => {
    term.hidden = true;
    after.hidden = false;
    if (!reduce) {
      const glyphs = [":wq", "ZZ", "dd", "yy", "gg", "ciw", "u", "hjkl"];
      for (let i = 0; i < 28; i++) {
        const s = document.createElement("span");
        s.textContent = glyphs[i % glyphs.length];
        s.style.left = Math.round(Math.random() * 100) + "%";
        s.style.animationDelay = (Math.random() * 4).toFixed(2) + "s";
        s.style.animationDuration = (5 + Math.random() * 5).toFixed(2) + "s";
        rain.appendChild(s);
      }
    }
    (document.getElementById("home") as HTMLElement).focus();
  };
  if (reduce) showMessage();
  else setTimeout(showMessage, 1100);
}

// Lines stack up together like a real terminal session.
if (reduce) {
  term.textContent = LINES.join("\n");
  finish();
} else {
  let i = 0;
  const step = () => {
    if (i >= LINES.length) return finish();
    term.textContent += (i ? "\n" : "") + LINES[i++];
    setTimeout(step, i === 3 ? 600 : 330);
  };
  step();
}

addEventListener("keydown", (e) => {
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  if (e.key === "Enter" || e.key === "Escape" || e.key === "Backspace") { location.href = "/"; }
  else if (e.key === "p") location.href = "/practice/";
  else if (e.key === "t") location.href = "/type/";
});
