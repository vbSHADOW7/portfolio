# Vishnu Bharadwaj, portfolio

Live at https://vishnubharadwaj.vercel.app. Pushes to `main` deploy to production on Vercel.

Next.js (App Router) + TypeScript, plain CSS and CSS Modules, with a WebGL "project solar system" hero (three.js via React Three Fiber). Deployed on Vercel.

All copy lives in `src/content/content.ts`. Every claim there comes from the verified CV, LinkedIn and project repos; keep it that way.

## Scripts

| Command                                                        | What it does                                                                 |
| -------------------------------------------------------------- | ---------------------------------------------------------------------------- |
| `npm run dev`                                                  | Dev server on http://localhost:3000                                          |
| `npm run build`                                                | Production build (type-checks app, scripts and tests)                        |
| `npm run lint` / `npm run format`                              | ESLint / Prettier                                                            |
| `npm test`                                                     | Playwright: content, links, console errors, axe, reveals, hero behaviour     |
| `npm run check:links`                                          | Link crawl only                                                              |
| `BASE_URL=https://vishnubharadwaj.vercel.app npm test`         | Run the same suites against the live site                                    |
| `npm run screens` (or `SCREEN_WIDTHS=360,768 npm run screens`) | Stitched review screenshots into `screens/`                                  |
| `npm run build && npm run poster`                              | Re-render the hero poster stills and `posterLayout.json` from the live scene |

Run `npm run poster` after changing the hero scene, the case studies, or their order, so the poster (shown before the scene loads, and to visitors with reduced motion or no WebGL) matches the live system.

## Drop-in assets (no code changes needed)

- `public/Vishnu_Bharadwaj_CV.pdf`: adds a CV download to the nav, the menu and Contact.
- `public/me.jpg`: adds a photo to About.
- `public/img/<slug>/*.png` (e.g. `public/img/leafaid/`): real app screenshots become a phone gallery on that case study.
- A new entry in `caseStudies` adds a row on the home page, a case-study page and a moon in the hero (3 to 6 moons). Give it an `accent` and a `world`, then run `npm run poster`.

## Hero notes

- Desktop loads the scene once the page is idle; phones and touch devices keep the poster until the first interaction.
- `?noscene` forces the poster; `?poster=wide|tall` is the capture mode used by the poster script.
- The intro plays once per session (`sessionStorage`), orbits pause while a moon is hovered or focused, and the render loop stops off-screen or in a hidden tab.
- Scrolling away pulls the camera back and dims the system (still for reduced motion).
- Each project's `world` picks its surface map: `ocean` Earth, `verdant`/`rocky` the Moon, `desert`/`lava` Mars, `ice` Europa (`src/lib/worlds.ts`). The centre planet is Saturn.

## Other 3D touches

- `src/components/planet/PlanetView.tsx`: a small WebGL sphere (no three.js) for the 404 moon, the Earth horizon in Contact and the project moon on each case study. It loads when near the screen, pauses off-screen, draws one still frame for reduced motion, and leaves the painted fallback in place without WebGL.
- Selected work panels lean towards the mouse (fine pointers only, none for reduced motion).
- Education entries settle from a tilt as they scroll in (CSS scroll-driven animation; flat in browsers without it).

Fonts: Unbounded and Instrument Sans, SIL Open Font License (see `src/fonts/`).

Planet and moon surface maps in `public/textures/` (resized and colour-graded) are NASA imagery:

- Earth: NASA Goddard Scientific Visualization Studio, Blue Marble (no clouds; clouds are drawn in the shader).
- Moon: NASA Scientific Visualization Studio, CGI Moon Kit (LRO LROC colour map).
- Mars, Europa and Saturn: NASA 3D Resources (github.com/nasa/NASA-3D-Resources).

NASA imagery is generally not subject to copyright in the United States; see NASA's media usage guidelines.
