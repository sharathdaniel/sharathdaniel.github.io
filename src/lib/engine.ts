import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Lenis from "lenis";
import { P } from "./state";

gsap.registerPlugin(ScrollTrigger);

export let lenis: Lenis | null = null;

export const CHAPTERS = [
  { id: "about", label: "About", bg: "#1c1b19" },
  { id: "skills", label: "Skills", bg: "#1c1b19" },
  { id: "stylebase", label: "StyleBase", bg: "#171a18" },
  { id: "work", label: "Work", bg: "#131b19" },
  { id: "experience", label: "Experience", bg: "#121110" },
  { id: "process", label: "Process", bg: "#151413" },
  { id: "contact", label: "Contact", bg: "#121110" },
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

export function scrollToEl(id: string) {
  const el = document.getElementById(id);
  if (!el) return;
  if (lenis) lenis.scrollTo(el, { offset: 0 });
  else el.scrollIntoView();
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

  const ctx = gsap.context(() => {
    const track = (trigger: string, key: keyof typeof P, start = "top top", end = "bottom bottom", extra?: (p: number) => void) =>
      ScrollTrigger.create({
        trigger,
        start,
        end,
        onUpdate: (s) => {
          P[key] = s.progress;
          extra?.(s.progress);
        },
      });

    track("#top", "hero");
    let lastAbout = -1;
    track("#about", "about", "top top", "bottom bottom", (p) => {
      const n = Math.min(3, Math.floor(p * 4));
      if (n !== lastAbout) set.about((lastAbout = n));
    });
    track("#skills", "skills");
    track("#skills", "skillsOut", "bottom bottom", "bottom top");
    track("#experience", "exp", "top bottom", "bottom top");
    track("#contact", "contact", "top bottom", "center center");

    // Hero copy slides up and fades
    gsap.to("#hero-copy", {
      yPercent: -30,
      autoAlpha: 0,
      ease: "none",
      scrollTrigger: { trigger: "#top", start: "top top", end: "bottom bottom", scrub: true },
    });

    // Skills columns rise in item by item after the cards land
    gsap
      .timeline({ scrollTrigger: { trigger: "#skills", start: "top top", end: "bottom bottom", scrub: true } })
      .from("#skills [data-col]", { autoAlpha: 0, y: 24, stagger: 0.12, duration: 0.3 }, 0.3)
      .from("#skills [data-item]", { autoAlpha: 0, y: 16, stagger: 0.03, duration: 0.2 }, 0.45);

    // StyleBase: one token card fans into three themes and back
    const sb = document.getElementById("stylebase")!;
    ScrollTrigger.create({
      trigger: sb,
      start: "top top",
      end: "bottom bottom",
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
      start: "top top",
      end: "bottom bottom",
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
          gsap.to(document.body, { backgroundColor: c.bg, duration: 0.8, overwrite: true });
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
        gsap.to(document.body, { backgroundColor: "#121110", duration: 0.8, overwrite: true });
      },
    });

    // Work: sideways deal on wider screens only
    const mm = gsap.matchMedia();
    mm.add("(min-width: 768px)", () => {
      const cards = gsap.utils.toArray<HTMLElement>("#work [data-case]");
      let lastWork = -1;
      const st = ScrollTrigger.create({
        trigger: "#work",
        start: "top top",
        end: "bottom bottom",
        onUpdate: (s) => {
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
      return () => {
        cards.forEach((el) => {
          el.style.transform = "";
          el.style.filter = "";
          el.style.opacity = "";
          el.style.removeProperty("--detail");
        });
      };
    });
  });

  return () => {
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
  if (!el || !lenis || window.innerWidth < 768) return;
  const top = el.getBoundingClientRect().top + window.scrollY;
  const dist = el.offsetHeight - window.innerHeight;
  lenis.scrollTo(top + (dist * i) / (count - 1), { duration: 0.8 });
}
