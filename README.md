# sharathdaniel.com

Portfolio of Sharath Daniel, Senior UI Engineer. Built with React, Three.js (React Three Fiber), GSAP, Lenis and Tailwind CSS.

## Develop

```sh
yarn install
yarn dev      # http://localhost:3000
yarn lint     # typecheck
yarn build    # output in dist/
```

Pushing to `main` deploys to GitHub Pages.

## Structure

- `src/App.tsx`: page content and sections
- `src/lib/engine.ts`: smooth scrolling and scroll-driven animation
- `src/three/`: the 3D portrait and skill cards

## Good to know

- Sections pin while you scroll. If one is taller than the screen, `engine.ts` marks it `.flat` and it scrolls normally.
- `CARD_PROOFS` in `App.tsx` must keep the same order as `CARDS` in `three/cards.ts`.
- `public/poster.webp` (1440×900) and `public/poster-mobile.webp` (390×844 at 2x) stand in for the 3D scene while it loads. Open `/?poster` at those sizes to capture new ones after changing the cards.
