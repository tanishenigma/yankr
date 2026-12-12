// Rich tooltips: <el data-tip="Title" data-tip-body="Longer explanation">.
// Shown on hover and keyboard focus, positioned above (or below when there is no room).
// Replaces native title="" tooltips, which are slow, tiny and unstyled.

let tip: HTMLDivElement | null = null;
let current: HTMLElement | null = null;
let timer = 0;

function ensure(): HTMLDivElement {
  if (tip) return tip;
  tip = document.createElement("div");
  tip.className = "tip";
  tip.setAttribute("role", "tooltip");
  tip.id = "yankr-tip";
  tip.hidden = true;
  document.body.appendChild(tip);
  return tip;
}

function place(el: HTMLElement, t: HTMLDivElement): void {
  const r = el.getBoundingClientRect();
  const tw = t.offsetWidth, th = t.offsetHeight;
  const gap = 10;
  let x = r.left + r.width / 2 - tw / 2;
  x = Math.max(12, Math.min(x, innerWidth - tw - 12));
  let y = r.top - th - gap;
  let below = false;
  if (y < 12) { y = r.bottom + gap; below = true; }
  t.style.transform = `translate(${Math.round(x)}px, ${Math.round(y)}px)`;
  t.dataset.side = below ? "below" : "above";
  t.style.setProperty("--ax", `${Math.round(r.left + r.width / 2 - x)}px`);
}

function show(el: HTMLElement): void {
  const head = el.dataset.tip;
  if (!head) return;
  const t = ensure();
  t.replaceChildren();
  const h = document.createElement("strong");
  h.textContent = head;
  t.appendChild(h);
  const body = el.dataset.tipBody;
  if (body) {
    const p = document.createElement("span");
    p.textContent = body;
    t.appendChild(p);
  }
  t.hidden = false;
  current = el;
  el.setAttribute("aria-describedby", t.id);
  place(el, t);
  requestAnimationFrame(() => t.classList.add("on"));
}

function hide(): void {
  clearTimeout(timer);
  if (current) current.removeAttribute("aria-describedby");
  current = null;
  if (!tip) return;
  tip.classList.remove("on");
  tip.hidden = true;
}

function target(e: Event): HTMLElement | null {
  const n = e.target as Element | null;
  return n && n.closest ? (n.closest("[data-tip]") as HTMLElement | null) : null;
}

export function mountTooltips(): void {
  if (tip) return;
  ensure();
  document.addEventListener("pointerover", (e) => {
    if ((e as PointerEvent).pointerType === "touch") return;
    const el = target(e);
    if (!el || el === current) return;
    clearTimeout(timer);
    timer = window.setTimeout(() => show(el), 350);
  });
  document.addEventListener("pointerout", (e) => {
    const el = target(e);
    if (el && !(e as PointerEvent).relatedTarget || (el && !el.contains((e as PointerEvent).relatedTarget as Node))) hide();
  });
  document.addEventListener("focusin", (e) => { const el = target(e); if (el) show(el); });
  document.addEventListener("focusout", hide);
  document.addEventListener("keydown", (e) => { if (e.key === "Escape" || e.key.length === 1) hide(); }, true);
  document.addEventListener("scroll", hide, true);
  document.addEventListener("pointerdown", hide, true);
}
