/** Shared scroll state, written by ScrollTrigger and read by the 3D scene every frame. */
export const P = {
  hero: 0, // 0..1 while the hero is pinned
  about: 0, // 0..1 across the four About steps
  skills: 0, // 0..1 while Skills is pinned
  skillsFlat: 0, // 1 when Skills scrolls normally instead of pinning
  skillsOut: 0, // 0..1 as Skills scrolls away
  exp: 0, // 0..1 visibility of the Experience chapter
  contact: 0, // 0..1 as Contact enters
  pointerX: 0,
  pointerY: 0,
  open: -1, // index of the skill card lifted forward, or -1
};

/** Opens or closes a skill card; the 3D scene and the HTML panel both listen. */
export const cardBus = new EventTarget();
export const openCard = (i: number) => {
  P.open = i;
  cardBus.dispatchEvent(new CustomEvent("card", { detail: i }));
};

export const prefersReducedMotion = () =>
  typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

export const hasWebGL = () => {
  try {
    const c = document.createElement("canvas");
    return !!(c.getContext("webgl2") || c.getContext("webgl"));
  } catch {
    return false;
  }
};

export const isPoster = () => typeof window !== "undefined" && new URLSearchParams(location.search).has("poster");

export const asset = (p: string) => `${import.meta.env.BASE_URL}${p}`;
