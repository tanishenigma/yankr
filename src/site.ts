/** Canonical origin of the deployed site. Change here only. */
export const SITE_URL = "https://yankr.xyz";
export const SITE_NAME = "yankr";
export const LASTMOD = "2026-12-12";

export interface PageMeta {
  path: string; // URL path, e.g. "/learn/"
  file: string; // html entry relative to project root
  title: string;
  description: string;
}

export const PAGES: PageMeta[] = [
  {
    path: "/",
    file: "index.html",
    title: "yankr: Vim keybind search for Vim, Neovim, LazyVim",
    description:
      "Search Vim, tmux, Emacs, shell and git shortcuts in plain English. Type what you want to do, get the exact shortcut, copy it, and learn it in seconds.",
  },
  {
    path: "/learn/",
    file: "learn/index.html",
    title: "Learn Vim: lessons and full command reference | yankr",
    description:
      "Learn Vim fast: short lessons on modes, motions, operators, text objects, search and windows, plus a complete Vim, Neovim and LazyVim command reference.",
  },
  {
    path: "/practice/",
    file: "practice/index.html",
    title: "Practice Vim: interactive drills in a real editor | yankr",
    description:
      "Practise Vim commands in a real in-browser Vim editor. Bite-sized drills with par keystroke scores, hints and a free sandbox to build muscle memory.",
  },
  {
    path: "/type/",
    file: "type/index.html",
    title: "Typing test for coders: English, code, keybinds | yankr",
    description:
      "A minimal terminal-style typing speed test for programmers. Practise English words, real code snippets and Vim keybinds, and track WPM and accuracy.",
  },
];
