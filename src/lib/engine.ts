import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Lenis from "lenis";
import { P } from "./state";

gsap.registerPlugin(ScrollTrigger);

export let lenis: Lenis | null = null;

export const CHAPTERS = [
  { id: "about", label: "About" },
  { id: "skills", label: "Skills" },
  { id: "stylebase", label: "Own work" },
  { id: "work", label: "Client work" },
  { id: "experience", label: "Experience" },
  { id: "process", label: "Process" },
  { id: "contact", label: "Contact" },
] as const;

const smooth = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

type Setters = {
  about: (n: number) => void;
  work: (n: number) => void;
  process: (n: number) => void;
  chapter: (id: string) => void;
};

/** Scrolls to a section, updates the URL and moves keyboard focus there. */
export function scrollToEl(id: string) {
  const el = document.getElementById(id);
  if (!el) return;
  if (lenis) lenis.scrollTo(el, { offset: 0 });
  else el.scrollIntoView();
  history.pushState(null, "", id === "top" ? location.pathname + location.search : `#${id}`);
  el.focus({ preventScroll: true });
}

/** Sections render after the browser looks for the #hash, so jump to it ourselves on load. */
export function jumpToHash() {
  const el = location.hash.length > 1 && document.getElementById(location.hash.slice(1));
  if (!el || window.scrollY > 0) return;
  if (lenis) lenis.scrollTo(el, { immediate: true, force: true });
  else el.scrollIntoView();
}

const isFlat = (id: string) => !!document.getElementById(id)?.classList.contains("flat");

/** Pinning hides whatever is taller than the screen, so chapters that do not fit scroll normally. */
function fitChapters() {
  const vh = window.innerHeight;
  document.querySelectorAll<HTMLElement>(".chapter[data-len]").forEach((ch) => {
    ch.classList.remove("flat");
    let flat = "mobileFlat" in ch.dataset && window.innerWidth < 768;
    if (!flat) {
      const inner = ch.querySelector<HTMLElement>(".chapter-inner")!;
      const box = inner.getBoundingClientRect().top;
      for (const child of inner.children) {
        if (getComputedStyle(child).position === "absolute") continue;
        const r = child.getBoundingClientRect();
        let bottom = r.bottom;
        // Work cards are absolutely positioned and can be taller than their track
        const track = child.querySelector(".work-track");
        if (track) {
          const tallest = Math.max(...[...track.children].map((c) => (c as HTMLElement).offsetHeight));
          bottom = Math.max(bottom, track.getBoundingClientRect().top + tallest);
        }
        if (r.top - box < -1 || bottom - box > vh + 1) flat = true;
      }
    }
    ch.classList.toggle("flat", flat);
  });
  P.skillsFlat = isFlat("skills") ? 1 : 0;
}

/** Sets up Lenis and every ScrollTrigger. Returns a cleanup function. */
export function startEngine(set: Setters): () => void {
  lenis = new Lenis({ lerp: 0.1, wheelMultiplier: 0.9 });
  lenis.on("scroll", ScrollTrigger.update);
  const raf = (time: number) => lenis?.raf(time * 1000);
  gsap.ticker.add(raf);
  gsap.ticker.lagSmoothing(0);

  const onPointer = (e: PointerEvent) => {
    P.pointerX = (e.clientX / window.innerWidth) * 2 - 1;
    P.pointerY = (e.clientY / window.innerHeight) * 2 - 1;
  };
  window.addEventListener("pointermove", onPointer, { passive: true });

  fitChapters();
  ScrollTrigger.addEventListener("refreshInit", fitChapters);

  type Pos = string | (() => string);
  /** Uses the first position while a chapter is pinned and the second when it scrolls normally. */
  const when = (id: string, pinned: string, flat: string) => () => (isFlat(id) ? flat : pinned);

  const ctx = gsap.context(() => {
    const track = (trigger: string, key: keyof typeof P, start: Pos = "top top", end: Pos = "bottom bottom", extra?: (p: number) => void) =>
      ScrollTrigger.create({
        trigger,
        start,
        end,
        onUpdate: (s) => {
          P[key] = s.progress;
          extra?.(s.progress);
        },
      });

    const heroStart = when("top", "top top", "bottom bottom");
    const heroEnd = when("top", "bottom bottom", "bottom top");
    track("#top", "hero", heroStart, heroEnd);
    let lastAbout = -1;
    track("#about", "about", "top top", "bottom bottom", (p) => {
      const n = Math.min(3, Math.floor(p * 4));
      if (n !== lastAbout) set.about((lastAbout = n));
    });
    track("#skills", "skills", when("skills", "top top", "top bottom"), when("skills", "bottom bottom", "top top"));
    track("#skills", "skillsOut", "bottom bottom", "bottom top");
    track("#experience", "exp", "top bottom", "bottom top");
    track("#contact", "contact", "top bottom", "center center");

    // Hero copy slides up and fades
    gsap.to("#hero-copy", {
      yPercent: -30,
      autoAlpha: 0,
      ease: "none",
      scrollTrigger: { trigger: "#top", start: heroStart, end: heroEnd, scrub: true },
    });

    // Skills columns rise in item by item after the cards land
    gsap
      .timeline({ scrollTrigger: { trigger: "#skills", start: when("skills", "top top", "top 75%"), end: when("skills", "bottom bottom", "top 25%"), scrub: true } })
      .from("#skills [data-col]", { autoAlpha: 0, y: 24, stagger: 0.12, duration: 0.3 }, 0.3)
      .from("#skills [data-item]", { autoAlpha: 0, y: 16, stagger: 0.03, duration: 0.2 }, 0.45);

    // StyleBase: one token card fans into two themes and back
    const sb = document.getElementById("stylebase")!;
    ScrollTrigger.create({
      trigger: sb,
      start: when("stylebase", "top top", "top 20%"),
      end: when("stylebase", "bottom bottom", "bottom 20%"),
      onUpdate: (s) => sb.style.setProperty("--s", String(smooth(0.08, 0.4, s.progress) * (1 - smooth(0.72, 0.98, s.progress)))),
    });

    // Experience: the line draws itself, roles rise in once
    gsap.fromTo(
      "#exp-line",
      { scaleY: 0 },
      { scaleY: 1, ease: "none", scrollTrigger: { trigger: "#exp-list", start: "top 70%", end: "bottom 60%", scrub: true } }
    );
    gsap.utils.toArray<HTMLElement>("#experience [data-role]").forEach((el) =>
      gsap.from(el, { autoAlpha: 0, y: 30, duration: 0.8, ease: "power2.out", scrollTrigger: { trigger: el, start: "top 85%", once: true } })
    );

    // Process: a light passes along the five steps
    let lastStep = -1;
    ScrollTrigger.create({
      trigger: "#process",
      start: when("process", "top top", "top 60%"),
      end: when("process", "bottom bottom", "bottom 95%"),
      onUpdate: (s) => {
        const n = Math.min(5, Math.floor(s.progress * 5.6));
        if (n !== lastStep) set.process((lastStep = n));
      },
    });

    // Chapter backgrounds and the progress rail
    CHAPTERS.forEach((c) =>
      ScrollTrigger.create({
        trigger: `#${c.id}`,
        start: "top center",
        end: "bottom center",
        onToggle: (s) => {
          if (!s.isActive) return;
          set.chapter(c.id);
        },
      })
    );
    ScrollTrigger.create({
      trigger: "#top",
      start: "top top",
      end: "bottom center",
      onToggle: (s) => {
        if (!s.isActive) return;
        set.chapter("top");
      },
    });

    // Work: sideways deal on wider screens only
    const mm = gsap.matchMedia();
    mm.add("(min-width: 768px)", () => {
      const cards = gsap.utils.toArray<HTMLElement>("#work [data-case]");
      let lastWork = -1;
      const reset = () =>
        cards.forEach((el) => {
          el.style.transform = "";
          el.style.filter = "";
          el.style.opacity = "";
          el.style.removeProperty("--detail");
        });
      const st = ScrollTrigger.create({
        trigger: "#work",
        start: "top top",
        end: "bottom bottom",
        onRefresh: (s) => s.vars.onUpdate?.(s),
        onUpdate: (s) => {
          if (isFlat("work")) return reset();
          const pos = s.progress * (cards.length - 1);
          cards.forEach((el, i) => {
            const d = i - pos;
            const ad = Math.abs(d);
            el.style.transform = `translateX(calc(-50% + ${d * 88}%)) translateZ(${-ad * 140}px) rotateY(${d * -26}deg)`;
            el.style.filter = ad > 0.05 ? `blur(${Math.min(4, ad * 2.5)}px)` : "none";
            el.style.opacity = String(1 - Math.min(0.55, ad * 0.45));
            el.style.setProperty("--detail", String(1 - smooth(0.15, 0.6, ad)));
          });
          const n = Math.round(pos);
          if (n !== lastWork) set.work((lastWork = n));
        },
      });
      st.refresh();
      return reset;
    });
  });

  // Heights are only final once the web fonts are in
  let live = true;
  document.fonts.ready.then(() => {
    if (!live) return;
    ScrollTrigger.refresh();
    jumpToHash();
  });

  return () => {
    live = false;
    ScrollTrigger.removeEventListener("refreshInit", fitChapters);
    ctx.revert();
    window.removeEventListener("pointermove", onPointer);
    gsap.ticker.remove(raf);
    lenis?.destroy();
    lenis = null;
  };
}

/** Scrolls so that work case i sits in the centre (keyboard focus follows). */
export function scrollToCase(i: number, count: number) {
  const el = document.getElementById("work");
  if (!el || !lenis || window.innerWidth < 768 || isFlat("work")) return;
  const top = el.getBoundingClientRect().top + window.scrollY;
  const dist = el.offsetHeight - window.innerHeight;
  lenis.scrollTo(top + (dist * i) / (count - 1), { duration: 0.8 });
}
