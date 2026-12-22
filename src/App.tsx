import { Component, Suspense, lazy, useCallback, useEffect, useRef, useState } from "react";
import type { CSSProperties, ReactNode } from "react";
import { CHAPTERS, jumpToHash, scrollToCase, scrollToEl, startEngine } from "./lib/engine";
import { P, asset, cardBus, hasWebGL, isPoster, openCard, prefersReducedMotion } from "./lib/state";

const Scene = lazy(() => import("./three/Scene"));

/** If the 3D scene fails to load or crashes, drop it and keep the rest of the page. */
class SceneBoundary extends Component<{ onFail: () => void; children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch() {
    this.props.onFail();
  }
  render() {
    return this.state.failed ? null : this.props.children;
  }
}

const LINKEDIN = "https://linkedin.com/in/sharathdaniel";
const GITHUB = "https://github.com/sharathdaniel";

const Arrow = ({ dir = "ne" }: { dir?: "ne" | "down" | "up" }) => (
  <svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true" className={dir === "down" ? "rotate-135" : dir === "up" ? "-rotate-45" : ""}>
    <path d="M4.5 11.5 11.5 4.5M5.5 4.5h6v6" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

const btnPrimary =
  "inline-flex items-center gap-2 rounded-full bg-brand px-5 py-3 text-[15px] font-medium text-graphite transition hover:bg-brand-bright";
const btnGhost =
  "inline-flex items-center gap-2 rounded-full border border-ash px-5 py-3 text-[15px] font-medium text-paper transition hover:border-brand-bright hover:text-brand-bright";

const Eyebrow = ({ children }: { children: ReactNode }) => <p className="eyebrow">{children}</p>;
const H2 = ({ children, className = "" }: { children: ReactNode; className?: string }) => (
  <h2 className={`font-display text-[clamp(34px,4.4vw,60px)] leading-[1.04] tracking-[-0.03em] text-balance text-paper ${className}`}>{children}</h2>
);
const wrap = "mx-auto w-full max-w-310 px-[clamp(20px,4vw,56px)]";

/** Digits roll into place like a counter. Screen readers get the plain value. */
function Roll({ value, pad = 1 }: { value: number; pad?: number }) {
  const ref = useRef<HTMLSpanElement>(null);
  const [shown, setShown] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => e.isIntersecting && setShown(true), { threshold: 0.4 });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  const text = String(value).padStart(pad, "0");
  return (
    <span ref={ref} className="inline-flex tabular-nums">
      <span className="sr-only">{text}</span>
      {text.split("").map((d, i) => (
        <span key={i} className="inline-block h-[1.15em] overflow-hidden leading-[1.15]" aria-hidden="true">
          <span
            className="flex flex-col transition-transform duration-[900ms] ease-[cubic-bezier(.2,.8,.2,1)]"
            style={{ transform: `translateY(-${(shown ? Number(d) : 0) * 1.15}em)`, transitionDelay: `${i * 90}ms` }}
          >
            {"0123456789".split("").map((n) => (
              <span key={n} className="h-[1.15em]">{n}</span>
            ))}
          </span>
        </span>
      ))}
    </span>
  );
}

/* Same order as the 3D cards */
const CARD_PROOFS = [
  { word: "HTML · SCSS", proof: "Semantic HTML with structured, framework-agnostic SCSS: tokens, mixins and utilities in a modular architecture." },
  { word: "Figma", proof: "Figma to production: Dev Mode handoff, with specifications turned into consistent, pixel-accurate components." },
  { word: "WCAG 2.1 AA", proof: "Interfaces built to WCAG 2.1 AA and tested with axe, WAVE, NVDA and the keyboard." },
  { word: "Angular", proof: "My main framework for six years: an Angular UI component library built from Figma and used across production screens." },
  { word: "Design tokens", proof: "StyleBase: one set of SCSS tokens drives the light and dark themes." },
  { word: "Storybook", proof: "A Storybook app of React and KendoReact components, styled with StyleBase tokens." },
  { word: "TypeScript", proof: "Typed components across the UI layer, in Angular at work and React in my own projects." },
  { word: "Kendo UI · Syncfusion", proof: "Themed Syncfusion and Kendo UI components to match each project's design." },
];

function CardPanel() {
  const [open, setOpen] = useState(-1);
  const closeRef = useRef<HTMLButtonElement>(null);
  const returnTo = useRef<HTMLElement | null>(null);
  useEffect(() => {
    const on = (e: Event) => {
      const i = (e as CustomEvent<number>).detail;
      if (i >= 0 && open < 0) returnTo.current = document.activeElement as HTMLElement;
      setOpen(i);
    };
    cardBus.addEventListener("card", on);
    return () => cardBus.removeEventListener("card", on);
  }, [open]);
  useEffect(() => {
    if (open < 0) return;
    closeRef.current?.focus({ preventScroll: true });
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && openCard(-1);
    const onScroll = () => P.hero > 0.3 && P.contact < 0.7 && openCard(-1);
    window.addEventListener("keydown", onKey);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("scroll", onScroll);
      returnTo.current?.focus?.({ preventScroll: true });
    };
  }, [open]);
  if (open < 0) return null;
  const c = CARD_PROOFS[open];
  return (
    <div
      role="dialog"
      aria-labelledby="card-panel-title"
      className="glass fixed bottom-6 left-1/2 z-50 w-[min(420px,calc(100vw-32px))] -translate-x-1/2 rounded-2xl p-5 md:bottom-10 md:left-auto md:right-[8vw] md:translate-x-0"
    >
      <div className="flex items-start justify-between gap-4">
        <h2 id="card-panel-title" className="text-[20px] font-medium text-paper">
          {c.word}
        </h2>
        <button
          ref={closeRef}
          type="button"
          onClick={() => openCard(-1)}
          className="rounded-full border border-ash px-3 py-1 text-[13px] text-stone hover:border-brand-bright hover:text-paper"
        >
          Close <span className="sr-only">(Esc)</span>
        </button>
      </div>
      <p className="mt-3 text-[15px] leading-relaxed text-paper">{c.proof}</p>
      <p className="mt-4 font-mono text-[12px] uppercase tracking-[0.16em] text-stone" aria-hidden="true">
        Esc or click the card to put it back
      </p>
    </div>
  );
}

/** Keyboard route to the 3D cards: buttons that appear when focused. */
function CardKeys() {
  return (
    <div className="sr-only focus-within:not-sr-only focus-within:mt-6 focus-within:flex focus-within:flex-wrap focus-within:gap-2">
      <p className="w-full text-[13px] text-stone">Skill cards:</p>
      {CARD_PROOFS.map((c, i) => (
        <button key={c.word} type="button" onClick={() => openCard(i)} className="rounded-full border border-ash px-3 py-1 text-[13px] text-paper">
          {c.word}
        </button>
      ))}
    </div>
  );
}

/* ───────────────────────── Navigation ───────────────────────── */

const S_PATH =
  "M59.9 168.0Q51.4 168.0 42.2 166.8Q33.0 165.5 24.7 163.2Q16.4 160.9 9.8 157.7Q4.1 155.1 1.8 150.4Q-0.5 145.8 0.1 140.8Q0.7 135.7 3.7 131.8Q6.7 127.9 11.5 126.5Q16.4 125.1 22.4 127.9Q30.5 131.8 40.7 133.9Q50.9 136.1 59.9 136.1Q73.8 136.1 79.4 132.3Q84.9 128.5 84.9 123.0Q84.9 118.2 81.0 115.2Q77.1 112.3 67.1 110.2L42.5 104.9Q22.1 100.5 12.2 90.0Q2.3 79.5 2.3 62.7Q2.3 51.7 6.8 42.7Q11.4 33.8 19.8 27.4Q28.1 21.0 39.7 17.5Q51.2 14.0 65.4 14.0Q76.3 14.0 87.6 16.5Q98.9 19.0 107.3 23.8Q112.2 26.4 114.3 30.9Q116.4 35.3 115.9 40.0Q115.4 44.7 112.6 48.3Q109.8 51.9 105.0 53.1Q100.2 54.3 93.6 51.6Q87.4 48.8 79.8 47.3Q72.2 45.9 64.9 45.9Q57.0 45.9 51.5 47.8Q46.0 49.7 43.2 53.0Q40.4 56.4 40.4 60.8Q40.4 65.4 44.1 68.4Q47.8 71.5 57.7 73.5L82.2 78.8Q102.8 83.2 112.9 93.4Q123.0 103.6 123.0 119.9Q123.0 130.9 118.6 139.7Q114.1 148.6 105.9 154.9Q97.6 161.2 86.0 164.6Q74.4 168.0 59.9 168.0Z";

/** The S terminal mark, inline so its parts can animate (see .logo in index.css). */
function Logo({ size, intro = false }: { size: number; intro?: boolean }) {
  return (
    <svg
      viewBox="0 0 400 400"
      width={size}
      height={size}
      aria-hidden="true"
      focusable="false"
      className={`logo shrink-0 ${intro ? "logo-intro" : ""}`}
    >
      <rect width="400" height="400" rx="96" fill="#151E29" />
      <circle className="logo-dot" cx="62" cy="57" r="18" fill="#3B82F6" />
      <circle className="logo-dot" cx="114" cy="57" r="18" fill="#3B82F6" />
      <g transform="translate(62 105)">
        <path className="logo-s" fill="#FFFFFF" d={S_PATH} />
        <g className="logo-chev" fill="none" stroke="#FFFFFF" strokeWidth="28" strokeLinecap="round" strokeLinejoin="round">
          <path pathLength={1} d="M149.0 29.4 L199.4 91.0 L149.0 152.6" />
          <path pathLength={1} d="M199.0 14.0 L262.0 91.0 L199.0 168.0" />
        </g>
      </g>
      <path
        className="logo-cursor"
        d="M340 292 L340 340 L292 340"
        fill="none"
        stroke="#3B82F6"
        strokeWidth="28"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function Nav() {
  const [hidden, setHidden] = useState(false);
  const [open, setOpen] = useState(false);
  const [current, setCurrent] = useState("");
  const firstLink = useRef<HTMLAnchorElement>(null);
  const menuButton = useRef<HTMLButtonElement>(null);
  const bar = useRef<HTMLSpanElement>(null);

  // Progress line and the section that is under the middle of the screen
  useEffect(() => {
    let raf = 0;
    const update = () => {
      raf = 0;
      const max = document.documentElement.scrollHeight - window.innerHeight;
      if (bar.current) bar.current.style.transform = `scaleX(${max > 0 ? Math.min(1, window.scrollY / max) : 0})`;
      const mid = window.innerHeight / 2;
      let hit = "";
      for (const id of ["about", "skills", "stylebase", "work", "experience", "process", "contact"]) {
        const r = document.getElementById(id)?.getBoundingClientRect();
        if (r && r.top <= mid && r.bottom > mid) hit = id;
      }
      const map: Record<string, string> = { about: "about", skills: "about", work: "work", stylebase: "work", contact: "contact" };
      setCurrent(map[hit] ?? "");
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      cancelAnimationFrame(raf);
    };
  }, []);

  useEffect(() => {
    let last = window.scrollY;
    const onScroll = () => {
      const y = window.scrollY;
      setHidden(y > 120 && y > last);
      last = y;
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    if (!open) return;
    firstLink.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setOpen(false);
      menuButton.current?.focus();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  const go = (id: string) => (e: React.MouseEvent) => {
    e.preventDefault();
    setOpen(false);
    scrollToEl(id);
  };

  const links = [
    { id: "work", label: "Work" },
    { id: "about", label: "About" },
    { id: "contact", label: "Contact" },
  ];

  return (
    <header
      className={`fixed inset-x-0 top-0 z-50 border-b border-ash/60 bg-graphite/70 backdrop-blur-md transition-transform duration-300 has-[:focus-visible]:translate-y-0 ${
        hidden && !open ? "-translate-y-full" : ""
      }`}
    >
      <nav aria-label="Main" className={`${wrap} flex h-16 items-center justify-between`}>
        <a href="#top" onClick={go("top")} className="logo-link flex items-center gap-2.5 font-medium tracking-[-0.01em] text-paper">
          <Logo size={28} intro />
          Sharath Daniel
        </a>
        <div className="hidden items-center gap-8 md:flex">
          {links.map((l) => (
            <a
              key={l.id}
              href={`#${l.id}`}
              onClick={go(l.id)}
              aria-current={current === l.id ? "location" : undefined}
              className={`relative py-1 text-[15px] transition hover:text-paper ${current === l.id ? "text-paper" : "text-stone"}`}
            >
              {l.label}
              <span
                className={`absolute -bottom-0.5 left-0 h-px w-full origin-left bg-brand transition-transform duration-300 ${current === l.id ? "scale-x-100" : "scale-x-0"}`}
                aria-hidden="true"
              />
            </a>
          ))}
          <a href={LINKEDIN} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 rounded-full border border-ash px-4 py-1.5 text-[15px] text-paper transition hover:border-brand-bright hover:text-brand-bright">
            LinkedIn <Arrow />
          </a>
        </div>
        <button
          ref={menuButton}
          type="button"
          className="rounded-full border border-ash px-4 py-1.5 text-[15px] md:hidden"
          aria-expanded={open}
          aria-controls="mobile-menu"
          onClick={() => setOpen((o) => !o)}
        >
          {open ? "Close" : current ? `Menu · ${links.find((l) => l.id === current)?.label}` : "Menu"}
        </button>
      </nav>
      <span ref={bar} className="absolute bottom-[-1px] left-0 h-px w-full origin-left scale-x-0 bg-brand" aria-hidden="true" />
      {open && (
        <div id="mobile-menu" className="fixed inset-0 top-16 z-40 flex h-[calc(100svh-4rem)] flex-col gap-2 bg-graphite px-6 pt-10 md:hidden">
          {links.map((l, i) => (
            <a key={l.id} ref={i === 0 ? firstLink : undefined} href={`#${l.id}`} onClick={go(l.id)} aria-current={current === l.id ? "location" : undefined} className={`font-display text-5xl ${current === l.id ? "text-brand" : "text-paper"}`}>
              {l.label}
            </a>
          ))}
          <a href={LINKEDIN} target="_blank" rel="noopener noreferrer" className={`${btnGhost} mt-8 self-start`}>
            LinkedIn <Arrow />
          </a>
        </div>
      )}
    </header>
  );
}

function Rail({ active }: { active: string }) {
  return (
    <nav aria-label="Chapters" className="fixed right-5 top-1/2 z-40 hidden -translate-y-1/2 flex-col gap-3 lg:flex">
      {CHAPTERS.map((c, i) => (
        <a
          key={c.id}
          href={`#${c.id}`}
          onClick={(e) => {
            e.preventDefault();
            scrollToEl(c.id);
          }}
          aria-current={active === c.id ? "true" : undefined}
          className="group flex items-center justify-end gap-3 py-0.5"
        >
          <span className="font-mono text-[12px] uppercase tracking-[0.16em] text-stone opacity-0 transition group-hover:opacity-100 group-focus-visible:opacity-100">
            {String(i + 1).padStart(2, "0")} {c.label}
          </span>
          <span className={`block w-0.5 rounded-full transition-all duration-500 ${active === c.id ? "h-8 bg-brand" : "h-4 bg-ash group-hover:bg-stone"}`} />
        </a>
      ))}
    </nav>
  );
}

/* ───────────────────────── Hero ───────────────────────── */

function Hero({ ready, cards }: { ready: boolean; cards: boolean }) {
  return (
    <section id="top" tabIndex={-1} className="chapter" data-len="1.5" aria-labelledby="hero-title">
      <div className="chapter-inner stack-end relative flex min-h-svh items-center">
        <picture className={`poster pointer-events-none absolute inset-0 transition-opacity duration-[600ms] ${ready ? "opacity-0" : "opacity-100"}`}>
          <source media="(max-width: 767px)" srcSet={asset("poster-mobile.webp")} />
          <img src={asset("poster.webp")} alt="" className="h-full w-full object-cover" fetchPriority="high" />
        </picture>
        <div className={`${wrap} stack-pb relative`}>
          <div id="hero-copy" className="max-w-[34rem]">
            <p className="eyebrow flex items-center gap-3">
              <span className="h-1.5 w-1.5 rounded-full bg-brand" aria-hidden="true" /> Senior UI Engineer
            </p>
            <h1 id="hero-title" className="mt-6 font-display text-[clamp(48px,8vw,112px)] leading-[0.95] tracking-[-0.035em] text-paper">
              Sharath
              <br />
              Daniel
            </h1>
            <p className="mt-7 max-w-[30ch] text-[20px] leading-normal text-paper">
              I turn Figma designs into accessible, reusable UI components and design systems.
            </p>
            <p className="mt-6 inline-flex items-center gap-2.5 rounded-full border border-ash bg-soot/60 px-3.5 py-1.5 text-[13px] text-stone">
              <span className="h-2 w-2 rounded-full bg-brand" aria-hidden="true" /> Available now · Munich area, hybrid or remote
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <a
                href="#work"
                onClick={(e) => {
                  e.preventDefault();
                  scrollToEl("work");
                }}
                className={btnPrimary}
              >
                See my work <Arrow dir="down" />
              </a>
              <a href={LINKEDIN} target="_blank" rel="noopener noreferrer" className={btnGhost}>
                LinkedIn <Arrow />
              </a>
            </div>
            {cards && <CardKeys />}
          </div>
        </div>
        <div className="pointer-events-none absolute bottom-8 left-[clamp(20px,4vw,56px)] hidden items-center gap-3 md:flex" aria-hidden="true">
          <span className="block h-10 w-px overflow-hidden bg-ash">
            <span className="scroll-hint-line block h-full w-full bg-brand" />
          </span>
          <span className="eyebrow">Scroll</span>
        </div>
      </div>
    </section>
  );
}

/* ───────────────────────── 01 About ───────────────────────── */

const ABOUT_POINTS = [
  { title: "13 years", roll: 13, body: "of building interfaces for enterprise and government clients in the UK, US, UAE and India." },
  { title: "Figma to production:", body: "I work with designers to turn specifications into consistent, pixel-accurate components." },
  { title: "Accessible by default:", body: "WCAG 2.1 AA, tested with axe, WAVE and NVDA." },
  { title: "Leading the UI layer:", body: "I have led UI workstreams, reviewed code and mentored junior developers." },
];

function About({ step, still }: { step: number; still: boolean }) {
  return (
    <section id="about" tabIndex={-1} className="chapter" data-len="2" aria-labelledby="about-title">
      <div className="chapter-inner stack-end flex items-center py-24">
        <div className={wrap}>
          <div className="max-w-xl">
            <Eyebrow>01 · About</Eyebrow>
            <H2 className="mt-5">
              <span id="about-title">Thirteen years between design and code.</span>
            </H2>
            <ol className={`about-steps mt-10 ${still ? "space-y-5" : "grid"}`}>
              {ABOUT_POINTS.map((p, i) => (
                <li
                  key={p.title}
                  className={`text-[17px] leading-relaxed text-paper transition-all duration-500 ${
                    still ? "" : `col-start-1 row-start-1 ${i === step ? "translate-y-0 opacity-100" : "translate-y-3 opacity-0"}`
                  }`}
                >
                  {!still && (
                    <span className="mb-3 block font-mono text-[13px] text-stone" aria-hidden="true">
                      <Roll value={i + 1} pad={2} /> / 04
                    </span>
                  )}
                  <b className="font-medium text-paper">{"roll" in p ? <><Roll value={p.roll as number} /> years</> : p.title}</b> {p.body}
                </li>
              ))}
            </ol>
            <p className="mt-10 text-[15px] text-stone">English (C1) · German (learning)</p>
          </div>
        </div>
      </div>
    </section>
  );
}

/* ───────────────────────── 02 Skills ───────────────────────── */

const SKILLS = [
  {
    title: "Design systems",
    items: ["Reusable component libraries", "Design tokens", "Storybook", "Theming Syncfusion and Kendo UI", "Figma Dev Mode and handoff"],
  },
  {
    title: "Accessibility",
    items: ["WCAG 2.1 AA", "Semantic HTML", "Keyboard and screen reader testing", "axe · WAVE · NVDA"],
  },
  {
    title: "Engineering",
    items: ["HTML · SCSS", "Angular (UI layer) · TypeScript", "Tailwind CSS · Bootstrap", "React (personal projects)", "Git · Azure DevOps · Jira"],
  },
];

function Skills() {
  return (
    <section id="skills" tabIndex={-1} className="chapter" data-len="1" data-mobile-flat aria-labelledby="skills-title">
      <div className="chapter-inner flex items-start pt-24 pb-16 md:pt-[14vh]">
        <div className={wrap}>
          <Eyebrow>02 · Skills</Eyebrow>
          <H2 className="mt-5">
            <span id="skills-title">What I bring to a team.</span>
          </H2>
          <div className="skills-cols mt-10 grid gap-10 md:grid-cols-3 md:gap-8">
            {SKILLS.map((col) => (
              <div key={col.title} data-col className="border-t border-ash pt-5">
                <h3 className="text-[17px] font-medium text-paper">{col.title}</h3>
                <ul className="mt-4 space-y-2.5">
                  {col.items.map((it) => (
                    <li key={it} data-item className="text-[17px] text-paper">
                      {it}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
          <p data-col className="skills-note mt-10 max-w-3xl rounded-2xl border border-ash bg-soot/50 px-5 py-4 text-[15px] leading-relaxed text-stone">
            <b className="font-medium text-paper">AI-assisted development</b> with Claude and Claude Code, including a custom workflow that
            splits planning and building across specialised agents.
          </p>
        </div>
      </div>
    </section>
  );
}

/* ───────────────────────── 03 StyleBase ───────────────────────── */

/* Values from the StyleBase light and dark token maps */
const THEMES = [
  { name: "Light", bg: "#FFFFFF", fg: "#0F172A", sub: "#334155", accent: "#4338CA", btnFg: "#FFFFFF", border: "#CBD5E1" },
  { name: "Dark", bg: "#0F172A", fg: "#F8FAFC", sub: "#CBD5E1", accent: "#4F46E5", btnFg: "#FFFFFF", border: "#475569" },
];

function StyleBase() {
  return (
    <section id="stylebase" tabIndex={-1} className="chapter" data-len="1.5" aria-labelledby="sb-title">
      <div className="chapter-inner flex items-center py-24">
        <div className={`${wrap} grid items-center gap-14 lg:grid-cols-[1fr_1.1fr]`}>
          <div>
            <Eyebrow>03 · Own work</Eyebrow>
            <H2 className="mt-5">
              <span id="sb-title">StyleBase: one set of tokens, light and dark.</span>
            </H2>
            <p className="mt-6 max-w-[52ch] text-[17px] leading-relaxed text-paper">
              A framework-agnostic SCSS foundation for token-driven design systems: tokens, mixins and utilities in a modular architecture,
              with live docs.
            </p>
            <p className="mt-4 max-w-[52ch] leading-relaxed text-stone">
              <b className="font-medium text-paper">Storybook app:</b> React components built with KendoReact and styled with StyleBase tokens.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <a href={`${GITHUB}/style-base`} target="_blank" rel="noopener noreferrer" className={btnGhost}>
                StyleBase on GitHub <Arrow />
              </a>
              <a href="https://sharathdaniel.com/style-base/" target="_blank" rel="noopener noreferrer" className={btnGhost}>
                Live docs <Arrow />
              </a>
              <a href="https://sharathdaniel.com/storybook-app/storybook/" target="_blank" rel="noopener noreferrer" className={btnGhost}>
                Storybook app <Arrow />
              </a>
            </div>
          </div>
          <div className="theme-stage relative grid h-[340px] place-items-center" aria-hidden="true">
            {THEMES.map((t, idx) => {
              const i = idx === 0 ? -0.55 : 0.55;
              return (
                <div
                  key={t.name}
                  className="theme-card absolute w-[min(290px,50vw)] rounded-2xl p-6 shadow-[0_40px_80px_-40px_rgba(0,0,0,0.8)]"
                  style={{ "--i": i, "--ai": Math.abs(i), background: t.bg, color: t.fg, border: `1.5px solid ${t.border}`, zIndex: idx + 1 } as CSSProperties}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-[12px] uppercase tracking-[0.16em]" style={{ color: t.sub }}>
                      {t.name}
                    </span>
                    <span className="h-6 w-6 rounded-full" style={{ background: t.accent }} />
                  </div>
                  <p className="mt-8 font-mono text-[15px]">btn-primary-bg</p>
                  <p className="font-mono text-xs" style={{ color: t.sub }}>
                    {t.accent}
                  </p>
                  <span className="mt-8 inline-flex rounded-full px-4 py-2 text-[15px] font-medium" style={{ background: t.accent, color: t.btnFg }}>
                    Primary action
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}

/* ───────────────────────── 04 Work ───────────────────────── */

const W = { stroke: "#9BB6D8", strokeWidth: 1.5, fill: "none", strokeLinecap: "round" as const };
const Wire = ({ kind }: { kind: number }) => (
  <svg viewBox="0 0 320 190" className="wire h-auto w-full" aria-hidden="true">
    <rect x="8" y="8" width="304" height="174" rx="10" {...W} opacity="0.5" />
    <line x1="8" y1="30" x2="312" y2="30" {...W} opacity="0.4" />
    {kind === 0 && (
      <>
        <rect x="20" y="42" width="60" height="128" rx="5" {...W} opacity="0.6" />
        <polyline points="96,150 130,118 160,128 196,86 232,98 296,52" {...W} />
        <line x1="96" y1="160" x2="300" y2="160" {...W} opacity="0.4" />
        {[0, 1, 2].map((r) => (
          <rect key={r} x={28} y={54 + r * 20} width="44" height="8" rx="3" {...W} opacity="0.5" />
        ))}
        <circle cx="196" cy="86" r="4" {...W} />
      </>
    )}
    {kind === 1 && (
      <>
        <rect x="20" y="42" width="280" height="56" rx="6" {...W} opacity="0.7" />
        <line x1="36" y1="62" x2="150" y2="62" {...W} />
        <line x1="36" y1="78" x2="110" y2="78" {...W} opacity="0.5" />
        {[0, 1, 2].map((c) => (
          <g key={c}>
            <rect x={20 + c * 96} y="110" width="88" height="60" rx="6" {...W} opacity="0.6" />
            <line x1={30 + c * 96} y1="156" x2={80 + c * 96} y2="156" {...W} opacity="0.5" />
          </g>
        ))}
      </>
    )}
    {kind === 2 && (
      <>
        {[0, 1, 2].map((s) => (
          <g key={s}>
            <circle cx={60 + s * 100} cy="50" r="8" {...W} opacity={s === 0 ? 1 : 0.5} />
            {s < 2 && <line x1={72 + s * 100} y1="50" x2={148 + s * 100} y2="50" {...W} opacity="0.4" />}
          </g>
        ))}
        {[0, 1, 2].map((r) => (
          <g key={r}>
            <line x1="40" y1={78 + r * 30} x2="100" y2={78 + r * 30} {...W} opacity="0.5" />
            <rect x="40" y={84 + r * 30} width="240" height="14" rx="4" {...W} opacity="0.7" />
          </g>
        ))}
        <rect x="200" y="166" width="80" height="0.1" {...W} />
      </>
    )}
  </svg>
);

const CASES = [
  {
    title: "Road asset management platform",
    sector: "Infrastructure · United Kingdom",
    role: "Lead Front-End Developer",
    built: "Responsive interfaces for asset, inspection and maintenance workflows, with interactive dashboards.",
    stack: "Angular · TypeScript · SCSS",
  },
  {
    title: "Adventure travel platform",
    sector: "Tour operator · United States",
    role: "Lead Front-End Developer",
    built: "Figma designs turned into responsive pages and reusable Angular components.",
    stack: "Angular · TypeScript · SCSS",
  },
  {
    title: "Government e-services portals",
    sector: "Public sector · UAE",
    role: "UI Developer",
    built: "UI for clearance, permit and vehicle safety applications.",
    stack: "HTML5 · CSS3 · Bootstrap · jQuery",
  },
];

function Work({ active }: { active: number }) {
  return (
    <section id="work" tabIndex={-1} className="chapter" data-len="2" data-mobile-flat aria-labelledby="work-title">
      <div className="chapter-inner flex flex-col justify-center py-24">
        <div className={`${wrap} flex flex-wrap items-end justify-between gap-6`}>
          <div>
            <Eyebrow>04 · Client work</Eyebrow>
            <H2 className="mt-5">
              <span id="work-title">Selected projects.</span>
            </H2>
            <p className="mt-4 max-w-[52ch] text-stone">Client work is under NDA, so projects are described by sector and region.</p>
          </div>
          <p className="work-count hidden font-mono text-[15px] text-stone md:block" aria-hidden="true">
            <span className="text-paper"><Roll value={active + 1} pad={2} /></span> / 0{CASES.length}
          </p>
        </div>
        <div className={`${wrap} mt-10`}>
          <div className="work-track">
            {CASES.map((c, i) => (
              <article
                key={c.title}
                data-case
                tabIndex={0}
                onFocus={() => scrollToCase(i, CASES.length)}
                aria-labelledby={`case-${i}`}
                className="case glass rounded-3xl p-5 md:p-6"
              >
                <div className="rounded-2xl bg-graphite/60 p-3">
                  <Wire kind={i} />
                </div>
                <div className="case-detail mt-5">
                  <p className="eyebrow">{c.sector}</p>
                  <h3 id={`case-${i}`} className="mt-2 text-[20px] font-medium tracking-[-0.01em] text-paper">
                    {c.title}
                  </h3>
                  <dl className="mt-4 grid gap-3 text-[15px] sm:grid-cols-[auto_1fr] sm:gap-x-5">
                    <dt className="text-stone">My role</dt>
                    <dd className="text-paper">{c.role}</dd>
                    <dt className="text-stone">What I built</dt>
                    <dd className="text-paper">{c.built}</dd>
                    <dt className="text-stone">Stack</dt>
                    <dd className="text-paper">{c.stack}</dd>
                  </dl>
                </div>
              </article>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

/* ───────────────────────── 05 Experience ───────────────────────── */

const ROLES = [
  {
    when: "2020 – 2026",
    role: "Lead Front-End Developer",
    where: "Experion Technologies",
    text: "Built an Angular component library from Figma, themed Syncfusion and Kendo UI, built to WCAG 2.1 AA and led the UI workstream.",
  },
  {
    when: "2013 – 2020",
    role: "UI Developer",
    where: "Verbat Technologies",
    text: "Turned designs and wireframes into accessible, responsive portals for government and enterprise clients, and mentored two developers.",
  },
  { when: "2012", role: "BSc Computer Science", where: "University of Kerala", text: "" },
];

function Experience() {
  return (
    <section id="experience" tabIndex={-1} className="chapter py-[clamp(96px,14vh,160px)]" aria-labelledby="exp-title">
      <div className={wrap}>
        <Eyebrow>05 · Experience</Eyebrow>
        <H2 className="mt-5">
          <span id="exp-title">Experience and education.</span>
        </H2>
        <div id="exp-list" className="relative mt-14 pl-8 md:pl-0">
          <span className="absolute bottom-0 left-0 top-2 w-px bg-ash md:left-[200px]" aria-hidden="true" />
          <span id="exp-line" className="absolute bottom-0 left-0 top-2 w-px origin-top bg-brand md:left-[200px]" aria-hidden="true" />
          <ol className="space-y-14">
            {ROLES.map((r) => (
              <li key={r.role} data-role className="relative grid gap-2 md:grid-cols-[200px_1fr] md:gap-12">
                <span className="absolute -left-[36px] top-2 h-2 w-2 rounded-full bg-brand md:left-[196px]" aria-hidden="true" />
                <p className="font-mono text-[13px] text-stone md:pt-1">{r.when}</p>
                <div className="md:pl-2">
                  <h3 className="text-[20px] font-medium tracking-[-0.01em] text-paper">{r.role}</h3>
                  <p className="mt-1 text-[15px] text-stone">{r.where}</p>
                  {r.text && <p className="mt-3 max-w-[60ch] leading-relaxed text-paper">{r.text}</p>}
                </div>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
}

/* ───────────────────────── 06 Process ───────────────────────── */

const STEPS = [
  { name: "Inspect", text: "the Figma file with the designer." },
  { name: "Tokenise", text: "colours, type and spacing." },
  { name: "Build", text: "reusable components." },
  { name: "Test", text: "with axe, WAVE, NVDA and the keyboard." },
  { name: "Review", text: "and document in Storybook." },
];

function Process({ lit }: { lit: number }) {
  return (
    <section id="process" tabIndex={-1} className="chapter" data-len="0.5" aria-labelledby="process-title">
      <div className="chapter-inner flex items-center py-24">
        <div className={wrap}>
          <Eyebrow>06 · Process</Eyebrow>
          <H2 className="mt-5">
            <span id="process-title">From design file to shipped component.</span>
          </H2>
          <div className="relative mt-14">
            <span className="absolute left-0 right-0 top-[38px] hidden h-px bg-ash md:block" aria-hidden="true" />
            <span
              className="absolute left-0 top-[38px] hidden h-px bg-brand transition-all duration-500 md:block"
              style={{ width: `${Math.min(100, (lit / STEPS.length) * 100)}%` }}
              aria-hidden="true"
            />
            <ol className="grid gap-4 md:grid-cols-5">
              {STEPS.map((s, i) => {
                const on = i < lit;
                return (
                  <li key={s.name} className="relative">
                    <div
                      className={`glass rounded-2xl px-4 py-5 transition-all duration-500 ${
                        on ? "border-brand!" : "border-line-strong!"
                      }`}
                    >
                      <span className="font-mono text-[13px] text-stone">0{i + 1}</span>
                      <p className="mt-1 text-[17px] font-medium text-paper">{s.name}</p>
                    </div>
                    <p className={`mt-3 px-1 text-[15px] leading-relaxed text-stone transition-all duration-500 ${on ? "opacity-100" : "opacity-0"}`}>
                      {s.name} {s.text}
                    </p>
                  </li>
                );
              })}
            </ol>
          </div>
        </div>
      </div>
    </section>
  );
}

/* ───────────────────────── Contact & footer ───────────────────────── */

function Contact() {
  return (
    <section id="contact" tabIndex={-1} className="chapter flex min-h-svh items-center py-24" aria-labelledby="contact-title">
      <div className={wrap}>
        <div className="max-w-xl stack-pad">
          <Eyebrow>07 · Contact</Eyebrow>
          <H2 className="mt-5">
            <span id="contact-title">Let's build accessible interfaces together.</span>
          </H2>
          <p className="mt-6 max-w-[44ch] text-[17px] leading-relaxed text-paper">
            Available now for Senior UI Engineer roles, hybrid in the Munich area or remote.
          </p>
          <div className="mt-10 flex flex-wrap gap-4">
            <a href={LINKEDIN} target="_blank" rel="noopener noreferrer" className={`${btnPrimary} px-7 py-4 text-base`}>
              LinkedIn <Arrow />
            </a>
            <a href={GITHUB} target="_blank" rel="noopener noreferrer" className={`${btnGhost} px-7 py-4 text-base`}>
              GitHub <Arrow />
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}

function Footer() {
  return (
    <footer className="relative border-t border-ash py-10">
      <div className={`${wrap} flex flex-wrap items-center justify-between gap-4 text-[15px] text-stone`}>
        <p className="flex items-center gap-2.5">
          <Logo size={22} />
          Designed and built by Sharath Daniel. Built with React, Three.js and GSAP.
        </p>
        <a
          href="#top"
          onClick={(e) => {
            e.preventDefault();
            scrollToEl("top");
          }}
          className="inline-flex items-center gap-1.5 text-paper hover:text-brand-bright"
        >
          Back to top <Arrow dir="up" />
        </a>
      </div>
    </footer>
  );
}

/* ───────────────────────── App ───────────────────────── */

export default function App() {
  const [motionOk] = useState(() => !prefersReducedMotion() || isPoster());
  const [use3D, setUse3D] = useState(() => (motionOk && hasWebGL()) || isPoster());
  const [mount3D, setMount3D] = useState(false);
  const [ready, setReady] = useState(false);
  const [about, setAbout] = useState(0);
  const [work, setWork] = useState(0);
  const [lit, setLit] = useState(motionOk ? 0 : STEPS.length);
  const [chapter, setChapter] = useState("top");

  useEffect(() => {
    if (!use3D) return;
    // Load three.js after the page has painted.
    const id = window.setTimeout(() => setMount3D(true), isPoster() ? 0 : 150);
    return () => window.clearTimeout(id);
  }, [use3D]);

  useEffect(() => {
    if (isPoster()) return;
    if (!motionOk) return jumpToHash();
    return startEngine({ about: setAbout, work: setWork, process: setLit, chapter: setChapter });
  }, [motionOk]);

  const onSceneFail = useCallback(() => {
    setUse3D(false);
    setMount3D(false);
    setReady(false); // brings the poster back
  }, []);

  const onReady = useCallback(() => {
    setReady(true);
    (window as unknown as { __ready: boolean }).__ready = true;
  }, []);

  return (
    <>
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[60] focus:rounded-full focus:bg-brand focus:px-4 focus:py-2 focus:text-graphite">
        Skip to content
      </a>
      {mount3D && (
        <div
          className={`pointer-events-none fixed inset-0 z-0 transition-opacity duration-[600ms] ${ready ? "opacity-100" : "opacity-0"}`}
          aria-hidden="true"
        >
          <SceneBoundary onFail={onSceneFail}>
            <Suspense fallback={null}>
              <Scene onReady={onReady} />
            </Suspense>
          </SceneBoundary>
        </div>
      )}
      <Nav />
      <main id="main" className="relative z-10">
        <Hero ready={ready} cards={use3D && ready} />
        <About step={about} still={!motionOk} />
        <Skills />
        <StyleBase />
        <Work active={work} />
        <Experience />
        <Process lit={lit} />
        <Contact />
      </main>
      <Footer />
      {motionOk && <Rail active={chapter} />}
      {use3D && <CardPanel />}
    </>
  );
}
