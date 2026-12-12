// Practice drills. In `start`, a "|" marks the cursor position (removed on load).
export interface Drill {
  id: string;
  lesson: string; // manual slug, e.g. "03-operators"
  title: string;
  hint: string; // keys that solve it
  start: string;
  target: string;
  par?: number; // max keystrokes for a "par" score
}

export const LESSONS: Record<string, string> = {
  "01-modes": "Modes",
  "02-motion": "Motion",
  "03-operators": "Operators",
  "04-text-objects": "Text objects",
  "05-undo-redo": "Undo, redo, repeat",
  "06-search": "Search & replace",
  "07-visual": "Visual mode",
  "09-lazyvim": "Power moves",
};

export const DRILLS: Drill[] = [
  // 01 modes
  { id: "insert-start", lesson: "01-modes", title: "Insert at line start", hint: "I", start: "  return x;|", target: "  // return x;", par: 5 },
  { id: "append-end", lesson: "01-modes", title: "Append a semicolon", hint: "A;<Esc>", start: "|let a = 1", target: "let a = 1;", par: 3 },
  { id: "open-below", lesson: "01-modes", title: "Open a line below", hint: "o", start: "|one\nthree", target: "one\ntwo\nthree", par: 5 },
  { id: "open-above", lesson: "01-modes", title: "Open a line above", hint: "O", start: "one\n|three", target: "one\ntwo\nthree", par: 5 },
  // 02 motion
  { id: "end-word", lesson: "02-motion", title: "Jump to word end and append", hint: "ea", start: "|foo bar", target: "foos bar", par: 4 },
  { id: "find-char", lesson: "02-motion", title: "Find a char and replace it", hint: "f,r;", start: "|const x = 1, y = 2", target: "const x = 1; y = 2", par: 4 },
  { id: "goto-last", lesson: "02-motion", title: "Go to last line and delete it", hint: "Gdd", start: "|keep\nkeep\ndrop", target: "keep\nkeep", par: 3 },
  { id: "till-char", lesson: "02-motion", title: "Delete till the paren", hint: "dt(", start: "|oldName(arg)", target: "(arg)", par: 3 },
  // 03 operators
  { id: "dd", lesson: "03-operators", title: "Delete a line", hint: "dd", start: "alpha\n|bug\nbeta", target: "alpha\nbeta", par: 2 },
  { id: "D", lesson: "03-operators", title: "Delete to end of line", hint: "D", start: "value = 42| // TODO remove", target: "value = 42", par: 1 },
  { id: "dw", lesson: "03-operators", title: "Delete a word", hint: "dw", start: "the |very quick fox", target: "the quick fox", par: 2 },
  { id: "cw", lesson: "03-operators", title: "Change a word", hint: "cw", start: "let |foo = 1", target: "let bar = 1", par: 6 },
  { id: "ddp", lesson: "03-operators", title: "Swap two lines", hint: "ddp", start: "|second\nfirst", target: "first\nsecond", par: 3 },
  { id: "yyp", lesson: "03-operators", title: "Duplicate a line", hint: "yyp", start: "|row", target: "row\nrow", par: 3 },
  { id: "indent", lesson: "03-operators", title: "Indent a paragraph", hint: ">ip", start: "if (x) {\n|a();\nb();\n}", target: "if (x) {\n  a();\n  b();\n}", par: 5 },
  { id: "J", lesson: "03-operators", title: "Join two lines", hint: "J", start: "|hello\nworld", target: "hello world", par: 1 },
  { id: "tilde", lesson: "03-operators", title: "Uppercase a word", hint: "gUiw", start: "use |strict", target: "use STRICT", par: 4 },
  // 04 text objects
  { id: "ci-quote", lesson: "04-text-objects", title: "Change inside quotes", hint: "ci\"", start: 'name = "|old value"', target: 'name = "new"', par: 7 },
  { id: "di-paren", lesson: "04-text-objects", title: "Empty the parentheses", hint: "di(", start: "call(a, |b, c)", target: "call()", par: 3 },
  { id: "da-brace", lesson: "04-text-objects", title: "Delete a block with braces", hint: "da{", start: "x = {| a: 1 };", target: "x = ;", par: 3 },
  { id: "ciw", lesson: "04-text-objects", title: "Change inside word", hint: "ciw", start: "return fa|lse;", target: "return true;", par: 8 },
  // 05 undo / repeat
  { id: "dot", lesson: "05-undo-redo", title: "Repeat with dot", hint: "A;<Esc>j.j.", start: "|a()\nb()\nc()", target: "a();\nb();\nc();", par: 7 },
  { id: "undo", lesson: "05-undo-redo", title: "Delete, then undo", hint: "ddu", start: "|keep me", target: "keep me", par: 3 },
  { id: "macro", lesson: "05-undo-redo", title: "Macro on 3 lines", hint: "qaI- <Esc>jq2@a", start: "|one\ntwo\nthree", target: "- one\n- two\n- three", par: 12 },
  // 06 search
  { id: "subst-all", lesson: "06-search", title: "Replace all", hint: ":%s/foo/bar/g", start: "|foo foo\nfoo", target: "bar bar\nbar", par: 15 },
  { id: "search-del", lesson: "06-search", title: "Search, then delete the line", hint: "/err<CR>dd", start: "|ok\nok\nerr here\nok", target: "ok\nok\nok", par: 7 },
  { id: "star", lesson: "06-search", title: "Next match of word, change it", hint: "*cwy", start: "|x = 1\nx = x", target: "x = 1\ny = x", par: 6 },
  // 07 visual
  { id: "vblock-insert", lesson: "07-visual", title: "Visual block insert", hint: "<C-v>jjI# <Esc>", start: "|a\nb\nc", target: "# a\n# b\n# c", par: 7 },
  { id: "vline-del", lesson: "07-visual", title: "Delete two lines visually", hint: "Vjd", start: "top\n|x\ny\nend", target: "top\nend", par: 3 },
  { id: "v-upper", lesson: "07-visual", title: "Uppercase a selection", hint: "veU", start: "|loud words", target: "LOUD words", par: 3 },
  // 09 power
  { id: "comment-g", lesson: "09-lazyvim", title: "Delete all matching lines", hint: ":g/log/d", start: "|a\nlog 1\nb\nlog 2", target: "a\nb", par: 10 },
  { id: "sort", lesson: "09-lazyvim", title: "Sort lines", hint: ":sort", start: "|cherry\napple\nbanana", target: "apple\nbanana\ncherry", par: 6 },
];

export interface Sample {
  text: string;
  explain: string;
}

export const SANDBOX = `// yankr sandbox: try anything.
function greet(name) {
  const msg = "hello, " + name;
  console.log(msg);
  return msg;
}

const items = ["foo", "bar", "baz"];
for (const item of items) {
  greet(item);
}
`;
