import "./themes.css";

export interface Theme { id: string; name: string; dark: boolean; swatch: string[] }

/** swatch: base, text, mauve, blue, green, red */
export const THEMES: Theme[] = [
  { id: "catppuccin-mocha", name: "Catppuccin Mocha", dark: true, swatch: ["#1e1e2e", "#cdd6f4", "#cba6f7", "#89b4fa", "#a6e3a1", "#f38ba8"] },
  { id: "catppuccin-macchiato", name: "Catppuccin Macchiato", dark: true, swatch: ["#24273a", "#cad3f5", "#c6a0f6", "#8aadf4", "#a6da95", "#ed8796"] },
  { id: "catppuccin-frappe", name: "Catppuccin Frappé", dark: true, swatch: ["#303446", "#c6d0f5", "#ca9ee6", "#8caaee", "#a6d189", "#e78284"] },
  { id: "catppuccin-latte", name: "Catppuccin Latte", dark: false, swatch: ["#eff1f5", "#4c4f69", "#8839ef", "#1e66f5", "#40a02b", "#d20f39"] },
  { id: "tokyonight", name: "Tokyo Night", dark: true, swatch: ["#1a1b26", "#c0caf5", "#bb9af7", "#7aa2f7", "#9ece6a", "#f7768e"] },
  { id: "tokyonight-day", name: "Tokyo Night Day", dark: false, swatch: ["#e1e2e7", "#3760bf", "#7847bd", "#2e7de9", "#587539", "#f52a65"] },
  { id: "gruvbox-dark", name: "Gruvbox Dark", dark: true, swatch: ["#282828", "#ebdbb2", "#d3869b", "#83a598", "#b8bb26", "#fb4934"] },
  { id: "gruvbox-light", name: "Gruvbox Light", dark: false, swatch: ["#fbf1c7", "#3c3836", "#8f3f71", "#076678", "#79740e", "#9d0006"] },
  { id: "nord", name: "Nord", dark: true, swatch: ["#2e3440", "#eceff4", "#b48ead", "#5e81ac", "#a3be8c", "#bf616a"] },
  { id: "rose-pine", name: "Rosé Pine", dark: true, swatch: ["#191724", "#e0def4", "#c4a7e7", "#9ccfd8", "#9ccfd8", "#eb6f92"] },
  { id: "rose-pine-dawn", name: "Rosé Pine Dawn", dark: false, swatch: ["#faf4ed", "#575279", "#907aa9", "#286983", "#286983", "#b4637a"] },
  { id: "kanagawa", name: "Kanagawa", dark: true, swatch: ["#1f1f28", "#dcd7ba", "#957fb8", "#7e9cd8", "#98bb6c", "#e82424"] },
  { id: "dracula", name: "Dracula", dark: true, swatch: ["#282a36", "#f8f8f2", "#bd93f9", "#8be9fd", "#50fa7b", "#ff5555"] },
  { id: "everforest", name: "Everforest", dark: true, swatch: ["#2d353b", "#d3c6aa", "#d699b6", "#7fbbb3", "#a7c080", "#e67e80"] },
  { id: "onedark", name: "One Dark", dark: true, swatch: ["#282c34", "#abb2bf", "#c678dd", "#61afef", "#98c379", "#e06c75"] },
  { id: "solarized-dark", name: "Solarized Dark", dark: true, swatch: ["#002b36", "#93a1a1", "#6c71c4", "#268bd2", "#859900", "#dc322f"] },
  { id: "vercel-dark", name: "Vercel Dark", dark: true, swatch: ["#0a0a0a", "#ededed", "#ededed", "#d4d4d4", "#62c073", "#ff6166"] },
  { id: "vercel-light", name: "Vercel Light", dark: false, swatch: ["#ffffff", "#171717", "#171717", "#404040", "#107d32", "#e5484d"] },
  { id: "solarized-light", name: "Solarized Light", dark: false, swatch: ["#fdf6e3", "#073642", "#6c71c4", "#268bd2", "#859900", "#dc322f"] },
  { id: "github-dark", name: "GitHub Dark", dark: true, swatch: ["#0d1117", "#e6edf3", "#d2a8ff", "#79c0ff", "#7ee787", "#ff7b72"] },
  { id: "monokai", name: "Monokai", dark: true, swatch: ["#272822", "#f8f8f2", "#ae81ff", "#66d9ef", "#a6e22e", "#f92672"] },
  { id: "ayu-mirage", name: "Ayu Mirage", dark: true, swatch: ["#1f2430", "#cccac2", "#dfbfff", "#73d0ff", "#d5ff80", "#f28779"] },
  { id: "ayu-dark", name: "Ayu Dark", dark: true, swatch: ["#0b0e14", "#bfbdb6", "#d2a6ff", "#59c2ff", "#aad94c", "#f07178"] },
  { id: "night-owl", name: "Night Owl", dark: true, swatch: ["#011627", "#d6deeb", "#c792ea", "#82aaff", "#addb67", "#ef5350"] },
  { id: "palenight", name: "Palenight", dark: true, swatch: ["#292d3e", "#bfc7d5", "#c792ea", "#82aaff", "#c3e88d", "#ff5370"] },
  { id: "nightfox", name: "Nightfox", dark: true, swatch: ["#192330", "#cdcecf", "#9d79d6", "#719cd6", "#81b29a", "#c94f6d"] },
  { id: "oxocarbon", name: "Oxocarbon", dark: true, swatch: ["#161616", "#f2f4f8", "#be95ff", "#78a9ff", "#42be65", "#ee5396"] },
  { id: "synthwave", name: "Synthwave '84", dark: true, swatch: ["#262335", "#f0eafc", "#c792ea", "#36f9f6", "#72f1b8", "#fe4450"] },
  { id: "zenburn", name: "Zenburn", dark: true, swatch: ["#3f3f3f", "#dcdccc", "#dc8cc3", "#8cd0d3", "#7f9f7f", "#cc9393"] },
  { id: "poimandres", name: "Poimandres", dark: true, swatch: ["#1b1e28", "#e4f0fb", "#a48cf2", "#89ddff", "#5de4c7", "#d0679d"] },
  { id: "github-light", name: "GitHub Light", dark: false, swatch: ["#ffffff", "#1f2328", "#8250df", "#0969da", "#1a7f37", "#cf222e"] },
  { id: "ayu-light", name: "Ayu Light", dark: false, swatch: ["#fcfcfc", "#4a5057", "#8a5cb8", "#2a86c8", "#4c9a1f", "#d94a4a"] },
  { id: "one-light", name: "One Light", dark: false, swatch: ["#fafafa", "#383a42", "#a626a4", "#4078f2", "#50a14f", "#e45649"] },
  { id: "everforest-light", name: "Everforest Light", dark: false, swatch: ["#fdf6e3", "#434f55", "#c14f9d", "#2f81b0", "#6f8300", "#e0403f"] },
  { id: "dayfox", name: "Dayfox", dark: false, swatch: ["#f6f2ee", "#3d2b5a", "#6e33ce", "#2848a9", "#396847", "#a5222f"] },
  { id: "material-lighter", name: "Material Lighter", dark: false, swatch: ["#fafafa", "#455a64", "#7c4dff", "#4a6fa5", "#5b8a2e", "#e53935"] },
  { id: "night-owl-light", name: "Night Owl Light", dark: false, swatch: ["#fbfbfb", "#403f53", "#994cc3", "#288ed7", "#08916a", "#de3d3b"] },
  { id: "paper", name: "Paper", dark: false, swatch: ["#f5f0e6", "#2b2b2b", "#7a4c9a", "#2a5d9c", "#4a7a3a", "#b5382b"] },
];

const KEY = "yankr:theme";
const LEGACY: Record<string, string> = { dark: "catppuccin-mocha", light: "catppuccin-latte" };

function normalize(id: string | null): string | null {
  if (!id) return null;
  const v = LEGACY[id] ?? id;
  return THEMES.some((t) => t.id === v) ? v : null;
}

function systemDefault(): string {
  try { return matchMedia("(prefers-color-scheme: light)").matches ? "catppuccin-latte" : "catppuccin-mocha"; }
  catch { return "catppuccin-mocha"; }
}

export function currentTheme(): string {
  return normalize(document.documentElement.dataset.theme ?? null) ?? systemDefault();
}

export function applyTheme(id: string, persist = true): void {
  const v = normalize(id);
  if (!v) return;
  document.documentElement.dataset.theme = v;
  if (persist) { try { localStorage.setItem(KEY, v); } catch { /* ignore */ } }
}

/** Apply the saved theme (if any). Without one, prefers-color-scheme picks mocha/latte via CSS. */
export function initTheme(): void {
  let saved: string | null = null;
  try { saved = localStorage.getItem(KEY); } catch { /* ignore */ }
  const v = normalize(saved);
  if (v) { document.documentElement.dataset.theme = v; if (v !== saved) applyTheme(v); }
  else if (document.documentElement.dataset.theme && !normalize(document.documentElement.dataset.theme)) delete document.documentElement.dataset.theme;
}

export function cycleTheme(dir: 1 | -1): void {
  const i = THEMES.findIndex((t) => t.id === currentTheme());
  applyTheme(THEMES[(i + dir + THEMES.length) % THEMES.length].id);
}
