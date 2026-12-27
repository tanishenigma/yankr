import { readFileSync, readdirSync } from "node:fs";
import { resolve, relative, sep } from "node:path";
import { marked } from "marked";
import type { Plugin } from "vite";
import { SITE_URL, SITE_NAME, LASTMOD, PAGES, type PageMeta } from "../src/site";
import { humanKeys } from "../src/humanKeys";
import type { ClientEntry } from "../src/types";

const esc = (s: string): string =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const ld = (o: unknown): string =>
  `<script type="application/ld+json">${JSON.stringify(o).replace(/</g, "\\u003c")}</script>`;

interface Lesson { slug: string; num: number; title: string; html: string }

function loadLessons(root: string): Lesson[] {
  const dir = resolve(root, "src/manual/vim");
  return readdirSync(dir)
    .filter((f) => f.endsWith(".md"))
    .sort()
    .map((f) => {
      const md = readFileSync(resolve(dir, f), "utf8");
      const slug = f.replace(/\.md$/, "");
      const num = parseInt(slug, 10);
      const title = (md.match(/^#\s+(.+)$/m)?.[1] ?? slug).trim();
      return { slug, num: Number.isNaN(num) ? 0 : num, title, html: marked.parse(md, { async: false }) as string };
    });
}

function loadEntries(root: string): ClientEntry[] {
  return (JSON.parse(readFileSync(resolve(root, "src/generated/index.json"), "utf8")) as { entries: ClientEntry[] }).entries;
}

const SCOPES: [string, string][] = [["vim", "Vim"], ["nvim", "Neovim"], ["lazyvim", "LazyVim"], ["plugin", "Plugins"], ["tmux", "tmux"], ["emacs", "Emacs"], ["shell", "Shell"], ["git", "Git"]];
const MODES = ["normal", "insert", "visual", "operator", "command"];

/** Static mirror of the markup src/manual.ts builds (manual.ts replaces it on load). */
function manualHtml(lessons: Lesson[], entries: ClientEntry[]): { main: string; toc: string } {
  let main =
    `<header class="manual-head"><p class="eyebrow">yankr / learn</p>` +
    `<h1 class="manual-title">Vim: the 20% that does 80%</h1>` +
    `<nav class="manual-tools" aria-label="Manuals"><a href="/learn/" aria-current="page">Vim</a>` +
    [["tmux", "tmux"], ["emacs", "Emacs"], ["shell", "Shell"], ["git", "Git"]].map(([id, n]) => `<a href="/learn/?tool=${id}">${n}</a>`).join("") +
    `</nav><p class="manual-sub">Short lessons, then every command. Model first, keys second.</p></header>`;
  for (const l of lessons) {
    const body = l.html.replace(/<h1>([\s\S]*?)<\/h1>/, `<h2 class="lesson-title" id="${l.slug}-h">$1</h2>`);
    main += `<section class="lesson" id="${l.slug}" aria-labelledby="${l.slug}-h"><div class="lesson-num">${String(l.num).padStart(2, "0")}</div>${body}</section>`;
  }
  main += `<section class="lesson reference" id="reference" aria-labelledby="reference-h"><div class="lesson-num">≡</div><h2 class="lesson-title" id="reference-h">All commands</h2><p>${entries.length} keybinds from the search index.</p>`;
  for (const [scope, scopeName] of SCOPES) {
    const inScope = entries.filter((e) => (scope === "plugin" ? e.scope.startsWith("plugin:") : e.scope === scope));
    if (!inScope.length) continue;
    main += `<div class="ref-scope"><h3 class="ref-scope-h">${scopeName}</h3>`;
    const modes = [...MODES, ...new Set(inScope.map((e) => e.mode).filter((m) => !MODES.includes(m)))];
    for (const mode of modes) {
      const list = inScope.filter((e) => e.mode === mode);
      if (!list.length) continue;
      main += `<div class="ref-group"><h4>${esc(mode)}</h4><table class="ref-table"><thead><tr><th scope="col">Keys</th><th scope="col">Action</th></tr></thead><tbody>`;
      for (const e of list) {
        const human = humanKeys(e.keys, e.editor);
        main += `<tr><td class="ref-keys"><code class="kbd">${esc(e.keys)}</code>${human !== e.keys ? `<span class="ref-human">${esc(human)}</span>` : ""}</td><td>${esc(e.title)}${scope === "plugin" ? `<span class="ref-plugin">${esc(e.scope.slice(7))}</span>` : ""}</td></tr>`;
      }
      main += `</tbody></table></div>`;
    }
    main += `</div>`;
  }
  main += `</section>`;
  const items = [...lessons.map((l) => ({ slug: l.slug, label: String(l.num), title: l.title })), { slug: "reference", label: "≡", title: "All commands" }];
  const toc =
    `<a class="toc-home" href="/" title="Back to search (/)">yankr</a><ol>` +
    items.map((i) => `<li><a href="#${i.slug}" data-slug="${i.slug}"><span class="toc-num">${i.label}</span><span class="toc-title">${esc(i.title)}</span></a></li>`).join("") +
    `</ol>`;
  return { main, toc };
}

function headTags(p: PageMeta): string {
  const url = SITE_URL + p.path;
  const img = `${SITE_URL}/og.png`;
  return [
    `<title>${esc(p.title)}</title>`,
    `<meta name="description" content="${esc(p.description)}">`,
    `<link rel="canonical" href="${url}">`,
    `<link rel="icon" href="/favicon.svg" type="image/svg+xml">`,
    `<meta name="theme-color" content="#1e1e2e" media="(prefers-color-scheme: dark)">`,
    `<meta name="theme-color" content="#eff1f5" media="(prefers-color-scheme: light)">`,
    `<meta property="og:site_name" content="${SITE_NAME}">`,
    `<meta property="og:type" content="website">`,
    `<meta property="og:title" content="${esc(p.title)}">`,
    `<meta property="og:description" content="${esc(p.description)}">`,
    `<meta property="og:url" content="${url}">`,
    `<meta property="og:image" content="${img}">`,
    `<meta property="og:image:width" content="1200">`,
    `<meta property="og:image:height" content="630">`,
    `<meta property="og:image:alt" content="❯ yankr: find any vim keybind instantly">`,
    `<meta name="twitter:card" content="summary_large_image">`,
    `<meta name="twitter:title" content="${esc(p.title)}">`,
    `<meta name="twitter:description" content="${esc(p.description)}">`,
    `<meta name="twitter:image" content="${img}">`,
  ].join("\n");
}

function jsonLd(p: PageMeta, lessons: Lesson[]): string {
  const url = SITE_URL + p.path;
  const publisher = { "@type": "Organization", name: SITE_NAME, url: SITE_URL + "/" };
  if (p.path === "/")
    return ld({
      "@context": "https://schema.org",
      "@type": "WebSite",
      name: SITE_NAME,
      url: SITE_URL + "/",
      description: p.description,
      potentialAction: {
        "@type": "SearchAction",
        target: { "@type": "EntryPoint", urlTemplate: `${SITE_URL}/?q={search_term_string}` },
        "query-input": "required name=search_term_string",
      },
    });
  if (p.path === "/learn/")
    return (
      ld({
        "@context": "https://schema.org",
        "@type": "Course",
        name: "Learn Vim: the 20% that does 80%",
        description: p.description,
        url,
        provider: publisher,
        inLanguage: "en",
        isAccessibleForFree: true,
        educationalLevel: "Beginner",
        teaches: ["Vim", "Neovim", "LazyVim", "keyboard-driven text editing"],
        hasCourseInstance: { "@type": "CourseInstance", courseMode: "online", courseWorkload: "PT1H" },
        offers: { "@type": "Offer", price: 0, priceCurrency: "USD", category: "Free" },
        hasPart: lessons.map((l) => ({ "@type": "LearningResource", name: l.title, url: `${url}#${l.slug}` })),
      }) +
      ld({
        "@context": "https://schema.org",
        "@type": "TechArticle",
        headline: "Vim command reference: every Vim, Neovim and LazyVim keybind",
        url: `${url}#reference`,
        inLanguage: "en",
        dateModified: LASTMOD,
        author: publisher,
        publisher,
        proficiencyLevel: "Beginner",
      })
    );
  return ld({
    "@context": "https://schema.org",
    "@type": "WebApplication",
    name: p.title.split(" | ")[0],
    url,
    description: p.description,
    applicationCategory: p.path === "/type/" ? "EducationalApplication" : "DeveloperApplication",
    operatingSystem: "Any (web browser)",
    browserRequirements: "Requires JavaScript",
    isAccessibleForFree: true,
    offers: { "@type": "Offer", price: 0, priceCurrency: "USD" },
    publisher,
  });
}

function popularHtml(entries: ClientEntry[]): string {
  const tier1 = entries.filter((e) => e.tier === 1);
  const rows = tier1.map((e) => `<li><code>${esc(e.keys)}</code> ${esc(e.title)}</li>`).join("");
  return (
    `<noscript><p class="noscript">yankr needs JavaScript for live search. Browse the <a href="/learn/">Vim lessons</a> or the <a href="/learn/#reference">full Vim command reference</a> instead.</p></noscript>` +
    `<details class="popular"><summary>Popular keybinds</summary><section aria-labelledby="popular-h"><h2 id="popular-h" class="sr-only">Popular keybinds</h2><ul>${rows}</ul>` +
    `<p><a href="/learn/#reference">See all ${entries.length} keybinds</a></p></section></details>`
  );
}

function sitemap(lessons: Lesson[]): string {
  const locs = [
    ...PAGES.map((p) => SITE_URL + p.path),
    ...[...lessons.map((l) => l.slug), "reference"].map((s) => `${SITE_URL}/learn/#${s}`),
  ];
  return (
    `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n` +
    locs.map((l) => `  <url><loc>${esc(l)}</loc><lastmod>${LASTMOD}</lastmod></url>`).join("\n") +
    `\n</urlset>\n`
  );
}

export function seoPlugin(): Plugin {
  let root = process.cwd();
  let isBuild = false;
  return {
    name: "yankr-seo",
    configResolved(c) {
      root = c.root;
      isBuild = c.command === "build";
    },
    transformIndexHtml: {
      order: "pre",
      handler(html, ctx) {
        const file = relative(root, ctx.filename).split(sep).join("/");
        const page = PAGES.find((p) => p.file === file);
        if (!page) return html;
        const lessons = loadLessons(root);
        // head: replace placeholder title/description with full SEO tags
        html = html
          .replace(/<title>[\s\S]*?<\/title>\s*/, "")
          .replace(/<meta name="description"[^>]*>\s*/, "")
          .replace("</head>", `${headTags(page)}\n${jsonLd(page, lessons)}\n</head>`);
        if (!isBuild) return html;
        const entries = loadEntries(root);
        if (page.path === "/learn/") {
          const { main, toc } = manualHtml(lessons, entries);
          html = html
            .replace(/(<main id="manual"[^>]*>)(<\/main>)/, `$1${main}$2`)
            .replace(/(<nav id="toc"[^>]*>)(<\/nav>)/, `$1${toc}$2`);
        } else if (page.path === "/") {
          html = html.replace("<!--seo:popular-->", popularHtml(entries));
        }
        return html;
      },
    },
    generateBundle() {
      if (!isBuild) return;
      this.emitFile({ type: "asset", fileName: "sitemap.xml", source: sitemap(loadLessons(root)) });
      this.emitFile({ type: "asset", fileName: "robots.txt", source: `User-agent: *\nAllow: /\n\nSitemap: ${SITE_URL}/sitemap.xml\n` });
    },
  };
}
