import { Suspense, lazy, useCallback, useEffect, useRef, useState } from "react";
import type { CSSProperties, ReactNode } from "react";
import { CHAPTERS, scrollToCase, scrollToEl, startEngine } from "./lib/engine";
import { asset, hasWebGL, isPoster, prefersReducedMotion } from "./lib/state";

const Scene = lazy(() => import("./three/Scene"));

const LINKEDIN = "https://linkedin.com/in/sharathdaniel";
const GITHUB = "https://github.com/sharathdaniel";

const Arrow = ({ dir = "ne" }: { dir?: "ne" | "down" | "up" }) => (
  <svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true" className={dir === "down" ? "rotate-135" : dir === "up" ? "-rotate-45" : ""}>
    <path d="M4.5 11.5 11.5 4.5M5.5 4.5h6v6" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

const btnPrimary =
  "inline-flex items-center gap-2 rounded-full bg-verdigris px-5 py-3 text-sm font-medium text-graphite transition hover:bg-[#7ad8c3]";
const btnGhost =
  "inline-flex items-center gap-2 rounded-full border border-ash px-5 py-3 text-sm font-medium text-paper transition hover:border-verdigris hover:text-verdigris";

const Eyebrow = ({ children }: { children: ReactNode }) => <p className="eyebrow">{children}</p>;
const H2 = ({ children, className = "" }: { children: ReactNode; className?: string }) => (
  <h2 className={`font-display text-[clamp(40px,5.4vw,76px)] leading-[1] tracking-[-0.01em] text-paper ${className}`}>{children}</h2>
);
const wrap = "mx-auto w-full max-w-310 px-[clamp(20px,4vw,56px)]";

/* ───────────────────────── Navigation ───────────────────────── */

function Nav() {
  const [hidden, setHidden] = useState(false);
  const [open, setOpen] = useState(false);
  const firstLink = useRef<HTMLAnchorElement>(null);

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
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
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
      className={`fixed inset-x-0 top-0 z-50 border-b border-ash/60 bg-graphite/70 backdrop-blur-md transition-transform duration-300 ${
        hidden && !open ? "-translate-y-full" : ""
      }`}
    >
      <nav aria-label="Main" className={`${wrap} flex h-16 items-center justify-between`}>
        <a href="#top" onClick={go("top")} className="font-medium tracking-[-0.01em] text-paper">
          Sharath Daniel
        </a>
        <div className="hidden items-center gap-8 md:flex">
          {links.map((l) => (
            <a key={l.id} href={`#${l.id}`} onClick={go(l.id)} className="text-sm text-stone transition hover:text-paper">
              {l.label}
            </a>
          ))}
          <a href={LINKEDIN} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 rounded-full border border-ash px-4 py-1.5 text-sm text-paper transition hover:border-verdigris hover:text-verdigris">
            LinkedIn <Arrow />
          </a>
        </div>
        <button
          type="button"
          className="rounded-full border border-ash px-4 py-1.5 text-sm md:hidden"
          aria-expanded={open}
          aria-controls="mobile-menu"
          onClick={() => setOpen((o) => !o)}
        >
          {open ? "Close" : "Menu"}
        </button>
      </nav>
      {open && (
        <div id="mobile-menu" className="fixed inset-0 top-16 z-40 flex h-[calc(100svh-4rem)] flex-col gap-2 bg-graphite px-6 pt-10 md:hidden">
          {links.map((l, i) => (
            <a key={l.id} ref={i === 0 ? firstLink : undefined} href={`#${l.id}`} onClick={go(l.id)} className="font-display text-5xl text-paper">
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
          <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-stone opacity-0 transition group-hover:opacity-100 group-focus-visible:opacity-100">
            {String(i + 1).padStart(2, "0")} {c.label}
          </span>
          <span className={`block w-0.5 rounded-full transition-all duration-500 ${active === c.id ? "h-8 bg-verdigris" : "h-4 bg-ash group-hover:bg-stone"}`} />
        </a>
      ))}
    </nav>
  );
}

/* ───────────────────────── Hero ───────────────────────── */

function Hero({ ready }: { ready: boolean }) {
  return (
    <section id="top" className="chapter" data-len="1.5" aria-labelledby="hero-title">
      <div className="chapter-inner relative flex min-h-svh items-end md:items-center">
        <picture className={`poster pointer-events-none absolute inset-0 transition-opacity duration-[600ms] ${ready ? "opacity-0" : "opacity-100"}`}>
          <source media="(max-width: 767px)" srcSet={asset("poster-mobile.webp")} />
          <img src={asset("poster.webp")} alt="" className="h-full w-full object-cover" fetchPriority="high" />
        </picture>
        <div className={`${wrap} relative pb-24 md:pb-0`}>
          <div id="hero-copy" className="max-w-[34rem]">
            <p className="eyebrow flex items-center gap-3">
              <span className="h-1.5 w-1.5 rounded-full bg-verdigris" aria-hidden="true" /> Senior UI Engineer
            </p>
            <h1 id="hero-title" className="mt-6 font-display text-[clamp(64px,9vw,128px)] leading-[0.92] tracking-[-0.015em] text-paper">
              Sharath
              <br />
              Daniel
            </h1>
            <p className="mt-7 max-w-[30ch] text-[clamp(17px,1.5vw,20px)] leading-normal text-paper/90">
              I turn Figma designs into accessible, reusable UI components and design systems.
            </p>
            <p className="mt-6 inline-flex items-center gap-2.5 rounded-full border border-ash bg-soot/60 px-3.5 py-1.5 text-[13px] text-stone">
              <span className="h-2 w-2 rounded-full bg-clay" aria-hidden="true" /> Available now · Munich area, hybrid or remote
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
          </div>
        </div>
        <div className="pointer-events-none absolute bottom-8 left-[clamp(20px,4vw,56px)] hidden items-center gap-3 md:flex" aria-hidden="true">
          <span className="block h-10 w-px overflow-hidden bg-ash">
            <span className="scroll-hint-line block h-full w-full bg-verdigris" />
          </span>
          <span className="eyebrow">Scroll</span>
        </div>
      </div>
    </section>
  );
}

/* ───────────────────────── 01 About ───────────────────────── */

const ABOUT_POINTS = [
  { title: "13 years", body: "of building interfaces for enterprise and government clients in the UK, US, UAE and India." },
  { title: "Figma to production:", body: "I work with designers to turn specifications into consistent, pixel-accurate components." },
  { title: "Accessible by default:", body: "WCAG 2.1 AA, tested with axe, WAVE and NVDA." },
  { title: "Leading the UI layer:", body: "I have led UI workstreams, reviewed code and mentored junior developers." },
];

function About({ step, still }: { step: number; still: boolean }) {
  return (
    <section id="about" className="chapter" data-len="2" aria-labelledby="about-title">
      <div className="chapter-inner flex items-center py-24">
        <div className={wrap}>
          <div className="max-w-xl">
            <Eyebrow>01 · About</Eyebrow>
            <H2 className="mt-5">
              <span id="about-title">Thirteen years between design and code.</span>
            </H2>
            <ol className={`mt-10 ${still ? "space-y-5" : "grid"}`}>
              {ABOUT_POINTS.map((p, i) => (
                <li
                  key={p.title}
                  className={`text-lg leading-relaxed text-paper/85 transition-all duration-500 ${
                    still ? "" : `col-start-1 row-start-1 ${i === step ? "translate-y-0 opacity-100" : "translate-y-3 opacity-0"}`
                  }`}
                >
                  {!still && (
                    <span className="mb-3 block font-mono text-xs text-verdigris" aria-hidden="true">
                      0{i + 1} / 04
                    </span>
                  )}
                  <b className="font-medium text-paper">{p.title}</b> {p.body}
                </li>
              ))}
            </ol>
            <p className="mt-10 font-mono text-xs uppercase tracking-[0.16em] text-stone">English (C1) · German (learning)</p>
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
    <section id="skills" className="chapter" data-len="1" data-mobile-flat aria-labelledby="skills-title">
      <div className="chapter-inner flex items-start pt-24 pb-16 md:pt-[14vh]">
        <div className={wrap}>
          <Eyebrow>02 · Skills</Eyebrow>
          <H2 className="mt-5">
            <span id="skills-title">What I bring to a team.</span>
          </H2>
          <div className="mt-10 grid gap-10 md:mt-[clamp(120px,17vh,200px)] md:grid-cols-3 md:gap-8">
            {SKILLS.map((col) => (
              <div key={col.title} data-col className="border-t border-ash pt-5">
                <h3 className="font-mono text-xs uppercase tracking-[0.18em] text-verdigris">{col.title}</h3>
                <ul className="mt-4 space-y-2.5">
                  {col.items.map((it) => (
                    <li key={it} data-item className="text-[17px] text-paper/90">
                      {it}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
          <p data-col className="mt-10 max-w-3xl rounded-2xl border border-ash bg-soot/50 px-5 py-4 text-[15px] leading-relaxed text-stone">
            <b className="font-medium text-paper">AI-assisted development</b> with Claude and Claude Code, including a custom workflow that
            splits planning and building across specialised agents.
          </p>
        </div>
      </div>
    </section>
  );
}

/* ───────────────────────── 03 StyleBase ───────────────────────── */

const THEMES = [
  { name: "Light", bg: "#F2EEE6", fg: "#121110", sub: "#5b5650", accent: "#1F7F6B", btnFg: "#ffffff", border: "#d9d3c8" },
  { name: "Dark", bg: "#1C1B19", fg: "#F2EEE6", sub: "#A8A29A", accent: "#5CC8B0", btnFg: "#121110", border: "#3a3834" },
  { name: "High contrast", bg: "#000000", fg: "#FFFFFF", sub: "#FFFFFF", accent: "#FFD400", btnFg: "#000000", border: "#FFFFFF" },
];

function StyleBase() {
  return (
    <section id="stylebase" className="chapter" data-len="1.5" aria-labelledby="sb-title">
      <div className="chapter-inner flex items-center py-24">
        <div className={`${wrap} grid items-center gap-14 lg:grid-cols-[1fr_1.1fr]`}>
          <div>
            <Eyebrow>03 · Own work</Eyebrow>
            <H2 className="mt-5">
              <span id="sb-title">StyleBase: one set of tokens, every theme.</span>
            </H2>
            <p className="mt-6 max-w-[52ch] text-lg leading-relaxed text-paper/85">
              A framework-agnostic SCSS foundation for token-driven design systems: tokens, mixins and utilities in a modular architecture,
              documented in Storybook.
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
              const i = idx - 1;
              return (
                <div
                  key={t.name}
                  className="theme-card absolute w-[min(290px,58vw)] rounded-2xl p-6 shadow-[0_40px_80px_-40px_rgba(0,0,0,0.8)]"
                  style={{ "--i": i, "--ai": Math.abs(i), background: t.bg, color: t.fg, border: `1.5px solid ${t.border}`, zIndex: i === 0 ? 2 : 1 } as CSSProperties}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-[11px] uppercase tracking-[0.16em]" style={{ color: t.sub }}>
                      {t.name}
                    </span>
                    <span className="h-6 w-6 rounded-full" style={{ background: t.accent }} />
                  </div>
                  <p className="mt-8 font-mono text-sm">color.accent</p>
                  <p className="font-mono text-xs" style={{ color: t.sub }}>
                    {t.accent}
                  </p>
                  <span className="mt-8 inline-flex rounded-full px-4 py-2 text-sm font-medium" style={{ background: t.accent, color: t.btnFg }}>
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

const W = { stroke: "#5CC8B0", strokeWidth: 1.5, fill: "none", strokeLinecap: "round" as const };
const Wire = ({ kind }: { kind: number }) => (
  <svg viewBox="0 0 320 190" className="h-auto w-full" aria-hidden="true">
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
    role: "Lead front-end developer",
    built: "Responsive interfaces for asset, inspection and maintenance workflows, with interactive dashboards.",
    stack: "Angular · TypeScript · SCSS",
  },
  {
    title: "Adventure travel platform",
    sector: "Tour operator · United States",
    role: "Lead front-end developer",
    built: "Figma designs turned into responsive pages and reusable Angular components.",
    stack: "Angular · TypeScript · SCSS",
  },
  {
    title: "Government e-services portals",
    sector: "Public sector · UAE",
    role: "UI developer",
    built: "UI for clearance, permit and vehicle safety applications.",
    stack: "HTML5 · CSS3 · Bootstrap · jQuery",
  },
];

function Work({ active }: { active: number }) {
  return (
    <section id="work" className="chapter" data-len="2" data-mobile-flat aria-labelledby="work-title">
      <div className="chapter-inner flex flex-col justify-center py-24">
        <div className={`${wrap} flex flex-wrap items-end justify-between gap-6`}>
          <div>
            <Eyebrow>04 · Client work</Eyebrow>
            <H2 className="mt-5">
              <span id="work-title">Selected projects.</span>
            </H2>
            <p className="mt-4 max-w-[52ch] text-stone">Client work is under NDA, so projects are described by sector and region.</p>
          </div>
          <p className="hidden font-mono text-sm text-stone md:block" aria-hidden="true">
            <span className="text-verdigris">0{active + 1}</span> / 0{CASES.length}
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
                  <h3 id={`case-${i}`} className="mt-2 font-display text-3xl text-paper">
                    {c.title}
                  </h3>
                  <dl className="mt-4 grid gap-3 text-[15px] sm:grid-cols-[auto_1fr] sm:gap-x-5">
                    <dt className="text-stone">My role</dt>
                    <dd className="text-paper/90">{c.role}</dd>
                    <dt className="text-stone">What I built</dt>
                    <dd className="text-paper/90">{c.built}</dd>
                    <dt className="text-stone">Stack</dt>
                    <dd className="font-mono text-[13px] text-verdigris">{c.stack}</dd>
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
    text: "Built an Angular component library from Figma, themed Syncfusion and Kendo UI, built to WCAG 2.1 AA, led the UI workstream and mentored two developers.",
  },
  {
    when: "2013 – 2020",
    role: "UI Developer",
    where: "Verbat Technologies",
    text: "Turned designs and wireframes into accessible, responsive portals for government and enterprise clients.",
  },
  { when: "2012", role: "BSc Computer Science", where: "University of Kerala", text: "Education." },
];

function Experience() {
  return (
    <section id="experience" className="chapter py-[clamp(96px,14vh,160px)]" aria-labelledby="exp-title">
      <div className={wrap}>
        <Eyebrow>05 · Experience</Eyebrow>
        <H2 className="mt-5">
          <span id="exp-title">Where I have worked.</span>
        </H2>
        <ol id="exp-list" className="relative mt-14 space-y-14 pl-8 md:pl-0">
          <span className="absolute bottom-0 left-0 top-2 w-px bg-ash md:left-[200px]" aria-hidden="true" />
          <span id="exp-line" className="absolute bottom-0 left-0 top-2 w-px origin-top bg-verdigris md:left-[200px]" aria-hidden="true" />
          {ROLES.map((r) => (
            <li key={r.role} data-role className="relative grid gap-2 md:grid-cols-[200px_1fr] md:gap-12">
              <span className="absolute -left-[36px] top-2 h-2 w-2 rounded-full bg-verdigris md:left-[196px]" aria-hidden="true" />
              <p className="font-mono text-sm text-stone md:pt-1">{r.when}</p>
              <div className="md:pl-2">
                <h3 className="font-display text-[clamp(28px,3vw,40px)] leading-tight text-paper">{r.role}</h3>
                <p className="mt-1 font-mono text-xs uppercase tracking-[0.16em] text-verdigris">{r.where}</p>
                {r.text !== "Education." && <p className="mt-3 max-w-[60ch] leading-relaxed text-paper/80">{r.text}</p>}
              </div>
            </li>
          ))}
        </ol>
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
    <section id="process" className="chapter" data-len="0.5" aria-labelledby="process-title">
      <div className="chapter-inner flex items-center py-24">
        <div className={wrap}>
          <Eyebrow>06 · Process</Eyebrow>
          <H2 className="mt-5">
            <span id="process-title">From design file to shipped component.</span>
          </H2>
          <ol className="relative mt-14 grid gap-4 md:grid-cols-5">
            <span className="absolute left-0 right-0 top-[38px] hidden h-px bg-ash md:block" aria-hidden="true" />
            <span
              className="absolute left-0 top-[38px] hidden h-px bg-verdigris shadow-[0_0_12px_#5CC8B0] transition-all duration-500 md:block"
              style={{ width: `${Math.min(100, (lit / STEPS.length) * 100)}%` }}
              aria-hidden="true"
            />
            {STEPS.map((s, i) => {
              const on = i < lit;
              return (
                <li key={s.name} className="relative">
                  <div
                    className={`glass rounded-2xl px-4 py-5 transition-all duration-500 ${
                      on ? "border-verdigris! shadow-[0_0_32px_-8px_rgba(92,200,176,0.55)]" : "opacity-60"
                    }`}
                  >
                    <span className="font-mono text-xs text-verdigris">0{i + 1}</span>
                    <p className="mt-1 text-lg font-medium text-paper">{s.name}</p>
                  </div>
                  <p className={`mt-3 px-1 text-sm leading-relaxed text-stone transition-all duration-500 ${on ? "opacity-100" : "opacity-0"}`}>
                    {s.name} {s.text}
                  </p>
                </li>
              );
            })}
          </ol>
        </div>
      </div>
    </section>
  );
}

/* ───────────────────────── Contact & footer ───────────────────────── */

function Contact() {
  return (
    <section id="contact" className="chapter flex min-h-svh items-center py-24" aria-labelledby="contact-title">
      <div className={wrap}>
        <div className="max-w-xl max-md:pt-[38vh]">
          <Eyebrow>07 · Contact</Eyebrow>
          <H2 className="mt-5">
            <span id="contact-title">Let's build accessible interfaces together.</span>
          </H2>
          <p className="mt-6 max-w-[44ch] text-lg leading-relaxed text-paper/85">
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
      <div className={`${wrap} flex flex-wrap items-center justify-between gap-4 text-sm text-stone`}>
        <p>Designed and built by Sharath Daniel. Built with React, Three.js and GSAP.</p>
        <a
          href="#top"
          onClick={(e) => {
            e.preventDefault();
            scrollToEl("top");
          }}
          className="inline-flex items-center gap-1.5 text-paper hover:text-verdigris"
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
  const [use3D] = useState(() => (motionOk && hasWebGL()) || isPoster());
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
    if (!motionOk || isPoster()) return;
    return startEngine({ about: setAbout, work: setWork, process: setLit, chapter: setChapter });
  }, [motionOk]);

  const onReady = useCallback(() => {
    setReady(true);
    (window as unknown as { __ready: boolean }).__ready = true;
  }, []);

  return (
    <>
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[60] focus:rounded-full focus:bg-verdigris focus:px-4 focus:py-2 focus:text-graphite">
        Skip to content
      </a>
      {mount3D && (
        <div
          className={`pointer-events-none fixed inset-0 z-0 transition-opacity duration-[600ms] ${ready ? "opacity-100" : "opacity-0"}`}
          role="img"
          aria-label="Decorative 3D relief of Sharath's portrait with glass skill cards orbiting it"
        >
          <Suspense fallback={null}>
            <Scene onReady={onReady} />
          </Suspense>
        </div>
      )}
      <Nav />
      {motionOk && <Rail active={chapter} />}
      <main id="main" className="relative z-10">
        <Hero ready={ready} />
        <About step={about} still={!motionOk} />
        <Skills />
        <StyleBase />
        <Work active={work} />
        <Experience />
        <Process lit={lit} />
        <Contact />
      </main>
      <Footer />
    </>
  );
}
