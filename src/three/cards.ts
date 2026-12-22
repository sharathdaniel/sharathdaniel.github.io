import * as THREE from "three";

export type CardDef = { word: string; back?: { big: string; small: string }; group: 0 | 1 | 2 };

/** Eight orbiting cards. The first four flip in About; group = Skills column. */
export const CARDS: CardDef[] = [
  { word: "HTML · SCSS", back: { big: "13", small: "years building UI" }, group: 2 },
  { word: "Figma", back: { big: "Figma", small: "to production" }, group: 0 },
  { word: "WCAG 2.1 AA", back: { big: "AA", small: "accessible by default" }, group: 1 },
  { word: "Angular", back: { big: "Lead", small: "UI workstream" }, group: 2 },
  { word: "Design tokens", group: 0 },
  { word: "Storybook", group: 0 },
  { word: "TypeScript", group: 2 },
  { word: "Kendo UI · Syncfusion", group: 0 },
];

const W = 512;
const H = 336;

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function glass(ctx: CanvasRenderingContext2D) {
  ctx.clearRect(0, 0, W, H);
  const g = ctx.createLinearGradient(0, 0, W, H);
  g.addColorStop(0, "rgba(238,242,246,0.16)");
  g.addColorStop(0.45, "rgba(30,40,54,0.62)");
  g.addColorStop(1, "rgba(21,30,41,0.78)");
  roundRect(ctx, 4, 4, W - 8, H - 8, 34);
  ctx.fillStyle = g;
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = "rgba(238,242,246,0.22)";
  ctx.stroke();
  // top sheen
  roundRect(ctx, 6, 6, W - 12, 3, 2);
  ctx.fillStyle = "rgba(238,242,246,0.25)";
  ctx.fill();
}

function tex(canvas: HTMLCanvasElement) {
  const t = new THREE.CanvasTexture(canvas);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

export function frontTexture(word: string) {
  const c = document.createElement("canvas");
  c.width = W;
  c.height = H;
  const ctx = c.getContext("2d")!;
  glass(ctx);
  // small icon square
  roundRect(ctx, 44, 44, 58, 58, 14);
  ctx.lineWidth = 3;
  ctx.strokeStyle = "rgba(238,242,246,0.45)";
  ctx.stroke();
  ctx.fillStyle = "rgba(238,242,246,0.7)";
  ctx.beginPath();
  ctx.arc(73, 73, 7, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#EEF2F6";
  let size = 50;
  ctx.font = `500 ${size}px Geist, system-ui, sans-serif`;
  while (ctx.measureText(word).width > W - 88 && size > 26) {
    size -= 2;
    ctx.font = `500 ${size}px Geist, system-ui, sans-serif`;
  }
  ctx.textBaseline = "alphabetic";
  ctx.fillText(word, 44, H - 52);
  return tex(c);
}

export function backTexture(big: string, small: string) {
  const c = document.createElement("canvas");
  c.width = W;
  c.height = H;
  const ctx = c.getContext("2d")!;
  glass(ctx);
  ctx.fillStyle = "#9BB6D8";
  let size = 150;
  ctx.font = `600 ${size}px "Bricolage Grotesque", Geist, sans-serif`;
  while (ctx.measureText(big).width > W - 88 && size > 60) {
    size -= 6;
    ctx.font = `600 ${size}px "Bricolage Grotesque", Geist, sans-serif`;
  }
  ctx.textAlign = "center";
  ctx.fillText(big, W / 2, H / 2 + size * 0.28);
  ctx.fillStyle = "#9AA6B5";
  ctx.font = `500 26px Geist, system-ui, sans-serif`;
  ctx.fillText(small.toUpperCase(), W / 2, H - 46);
  return tex(c);
}

export const CARD_ASPECT = H / W;
