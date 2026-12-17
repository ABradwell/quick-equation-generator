# Equation Converter

Type math the way you would in Desmos and get a standalone function you can paste into
**Python, TypeScript, Go, Rust or Java**. The preview typesets as you type, one-variable
functions are graphed, and your previous equations are kept in the browser.

```
f(x) = x^2 + 2x + 1          →   def f(x: float) -> float: ...
g(t) = e^{-t^2/2}/\sqrt{2\pi} →   func g(t float64) float64 { ... }
```

## Getting started

Requires Node 22.18 or newer, which runs the TypeScript server and tests directly.

```sh
pnpm install   # dev tools only (TypeScript, ESLint, Prettier) – the app has no runtime dependencies
pnpm start     # builds, then serves http://localhost:5173  (PORT=8080 pnpm start to change)
```

| Script                              | What it does                                            |
| ----------------------------------- | ------------------------------------------------------- |
| `pnpm build`                        | Compile `src/` to JavaScript in `public/`               |
| `pnpm start`                        | Build, then start the static server                     |
| `pnpm dev`                          | Rebuild on change and restart the server on change      |
| `pnpm test`                         | Parser tests + compile-and-run tests for every language |
| `pnpm typecheck`                    | `tsc` over source, tests and server                     |
| `pnpm lint`                         | ESLint                                                  |
| `pnpm format` / `pnpm format:check` | Prettier                                                |

The generator tests compile the output with the real toolchains (`python3`, `tsc`, `go`,
`rustc`, `javac`) and compare every result against the JavaScript reference evaluator.
A language whose toolchain is not installed is skipped.

## What you can type

| Input                                                    | Meaning                                               |
| -------------------------------------------------------- | ----------------------------------------------------- |
| `f(x, y) = ...`                                          | Named function with explicit parameter order          |
| `y = ...`                                                | Function named `y`; parameters are the variables used |
| `x^2 + y^2 = 1`                                          | Implicit equation, returns left − right               |
| `2x`, `x(x+1)`, `2sin x`                                 | Implicit multiplication                               |
| `x^2`, `x**2`, `e^{-x}`                                  | Powers                                                |
| `sqrt(x)`, `\sqrt{x}`, `\sqrt[3]{x}`, `√x`               | Roots                                                 |
| `\frac{a}{b}`, `a/b`                                     | Division                                              |
| `\|x\|`, `abs(x)`                                        | Absolute value                                        |
| `sin cos tan sec csc cot`, `sin^{-1}`, `arcsin`, `sinh`… | Trig and hyperbolic                                   |
| `ln`, `log`, `log_2`, `exp`                              | Logs and exponential                                  |
| `floor ceil round sign mod min max atan2`                | Other functions                                       |
| `pi`, `π`, `tau`, `e`                                    | Constants                                             |
| `\alpha`, `theta`, `θ`, `x_1`, `v_{max}`                 | Greek letters and subscripts                          |
| `\sum_{n=1}^{N} ...`, `\prod_{k=1}^{n} ...`              | Sums and products                                     |
| `{x<0: -x, 0<x<1: x^2, 1}`                               | Piecewise (Desmos syntax)                             |
| `ke(mass, v) = mass v^2/2`                               | Multi-letter names, if declared as parameters         |

## Visual editor

The equation box is a visual editor, like Desmos: typing `/` stacks a fraction, `^` opens a
power, `sqrt` draws a radical. Its output is a LaTeX string that goes through the same parser,
preview, code generators, graph and history as before. A palette above the box has buttons for
fractions, powers, roots, brackets, sums, piecewise functions, common functions, symbols and a
Greek-letter popover; every button's tooltip names the keyboard shortcut. The **Visual | Text**
switch next to the label changes to the plain text box (with the error underline); your choice
is remembered. The palette works in both modes (in Text mode it inserts LaTeX at the caret).

| Type                                | Result                                                                                          |
| ----------------------------------- | ----------------------------------------------------------------------------------------------- |
| `/`                                 | Fraction (the operand before the caret, or the selection, becomes the numerator)                |
| `^`, `_`                            | Superscript, subscript (arrow right leaves it)                                                  |
| `sqrt`, `nthroot`                   | Square root, nth root (index first)                                                             |
| `sum`, `prod`                       | Σ / Π with lower and upper limits                                                               |
| `(`, `[`, `{`, `\|`                 | Brackets that grow with their content; the closing key steps out                                |
| `theta`, `pi`, `alpha` ...          | Greek letters and constants; `sin`, `cos`, `ln` ... become function names                       |
| Arrows, Home, End                   | Move through the structure; Up/Down switch between numerator and denominator, limits, exponents |
| Shift + arrows, Ctrl/Cmd+A          | Select; typing or `/` `(` `^` wraps the selection                                               |
| Backspace / Delete                  | Delete, or step into / unwrap a structure                                                       |
| Ctrl/Cmd+Z, Ctrl/Cmd+Shift+Z (or Y) | Undo, redo                                                                                      |
| Ctrl/Cmd+C, X, V                    | Copy (as LaTeX), cut, paste LaTeX or plain text                                                 |

Click anywhere in the equation to place the caret and drag to select. In Visual mode the large
typeset preview is replaced by a one-line "Becomes f(x)" summary, since the editor is already
typeset. While slots are still empty you see "Keep typing..." instead of an error.

## Physics notebook

Below the editor is a notebook of 156 pre-built equations for space and physics work:
kinematics, forces, energy, gravitation, orbital mechanics (vis-viva, Hohmann transfers,
Kepler's equation), rocket propulsion (Tsiolkovsky, thrust, nozzle exhaust velocity),
atmosphere and reentry, rotation, relativity, heat and radiation, signals, and every equation
from the satellite tracking and spy satellite pages (one topic each). Search it or
filter by topic, and choose an equation to load it with worked example values in the Evaluate
panel, for example Earth's escape velocity or a LEO to GEO transfer. Each card's **Symbols**
list gives every parameter's meaning and SI unit.

**Save current equation** keeps your own equations, with their Evaluate inputs, under
**My equations** in the browser.

Equations live in `src/lib/notebook/data.ts`. Physical constants (G, c, g₀, σ, R, k_B, h) are
written as numbers, eccentricity is `ecc` because `e` is Euler's number, and mass flow rate is
`mdot`. `test/notebook.test.ts` checks that every entry parses, survives the visual editor,
generates code in every language, and reproduces a known reference value from its example.
Equations were selected with reference to [physics.info](https://physics.info/equations/) and
standard astrodynamics texts.

## Satellite tracking (v2)

`/tracking/` is a second page for tracking satellites from the ground. It walks the pipeline a
ground station runs, in order: read the orbit from a TLE or OMM record, propagate it (mean
anomaly, Kepler's equation, J₂ drift), rotate into Earth-fixed coordinates with sidereal time,
place the station on the WGS 84 ellipsoid, compute azimuth, elevation and range, work out
coverage and pass length, then correct for Doppler, mount speed and refraction.

The page opens with a short primer on orbits for newcomers and ends with a plain-English
glossary of 77 terms (`src/lib/tracking/glossary.ts`). Each of the 24 equations has a small animated diagram showing where it sits in the geometry, a
note on how trackers use it, the key terms it relies on explained in plain English, an editable worked example, and **Open in converter**, which loads
it into the main page (with its example values) to generate code. Angles are in radians; type
`51.64*pi/180` to enter degrees.

Equations live in `src/lib/tracking/data.ts` and diagrams in `src/lib/tracking/diagrams.ts`.
`test/tracking.test.ts` applies the notebook's checks (parse, visual editor round trip, code
generation, a known reference value per entry) and checks that every diagram renders. The page
lists its sources: Vallado et al.'s _Revisiting Spacetrack Report #3_ (SGP4), CelesTrak's notes
on the move from TLE to OMM, Vallado's _Fundamentals of Astrodynamics_, the GENSO pass-geometry
notes, the PREDICT manual and Bennett's refraction formula.

## Spy satellites

`/recon/` is a third page in the same card-and-diagram style, on reconnaissance satellites and
the orbits they use, built from published, unclassified sources. Six sections follow the design
trade-offs: optical resolution (diffraction limit, pixel GSD, off-nadir stretch, swath), very low
orbits and drag (drag, density scale height, decay, station-keeping delta-v), revisit
(sun-synchronous inclination, ground-track shift, off-nadir reach, constellations), radar
(SAR range, ground-range, stripmap and spotlight resolution), high orbits (SIGINT footprint from
GEO, Molniya speed and dwell) and inspection in GEO (drift rate, drift delta-v, inspection
resolution). It has 22 equations, a primer, and a glossary that shares terms with the tracking page.

Equations live in `src/lib/recon/data.ts` and diagrams in `src/lib/recon/diagrams.ts`; both card
pages render through `src/lib/cards/page.ts`. `test/recon.test.ts` applies the same checks as the
tracking tests. Sources include NRO's 2026 statements on its proliferated architecture, Albedo's
Clarity-1 VLEO results, ICEYE and Umbra's 2026 radar resolution announcements, and reporting on
GSSAP and Shijian-29 inspectors in GEO.

## Install as an app

The app is a Progressive Web App, so it can be installed and used offline. In Chrome or Edge,
an **Install app** button appears in the header and a small overlay offers to install it a few
seconds after the page loads ("Not now" hides the overlay for 14 days; the header button
stays). On iPhone and iPad the overlay explains Safari's Share → **Add to Home Screen**. Once
installed, it opens in its own window from the dock, Start menu or home screen.

`public/manifest.webmanifest` describes the app, `public/icons/` holds its icons, and
`public/sw.js` is the service worker: it fetches from the network first, so a new deploy shows
up on the next load, and falls back to the cached copy when offline. `src/lib/install.ts`
registers it and drives the install button and overlay. Installing needs HTTPS or
`localhost`, so `pnpm start` works for trying it locally.

## Deployment (Vercel)

The app is static files only. Vercel installs the dev dependencies with pnpm (from `pnpm-lock.yaml`), runs `pnpm build` to
compile `src/` into `public/`, and serves `public/`. `vercel.json` sets this up and blocks common bot-probe paths (`.env`, `wp-admin`, `*.php`…).

1. Import the repository at [vercel.com/new](https://vercel.com/new). Leave the framework
   preset as **Other**; the settings in `vercel.json` take over.
2. Deploy. Every push to `main` deploys to production and every pull request gets a preview.
3. In **Project → Settings → Domains**, add the subdomain (for example
   `equations.aidenbradwell.com`). If the domain's DNS is managed by Vercel this is
   automatic; otherwise add a `CNAME` record pointing to `cname.vercel-dns.com`.

`server.ts` is only for local development and is not deployed.

## Project layout

```
server.ts                    tiny static server (node:http only)
public/                      index.html, style.css; build output (app.js, lib/) is git-ignored
src/
  app.ts                     page wiring
  lib/ast.ts                 AST types
  lib/parser.ts              math notation → AST
  lib/evaluate.ts            reference evaluator (graph + tests)
  lib/render.ts              AST → typeset HTML preview
  lib/editor/                visual editor: model, latex, tree, view, palette, util
  lib/notebook/              physics notebook: equation data, search, panel
  lib/install.ts             service worker registration and the install-app overlay
  lib/tracking/              satellite tracking page: equation data and SVG diagrams
  tracking.ts                satellite tracking page wiring (public/tracking/index.html)
  lib/recon/                 spy satellites page: equation data and SVG diagrams
  lib/cards/page.ts          shared card-page renderer for the tracking and spy satellite pages
  recon.ts                   spy satellites page wiring (public/recon/index.html)
  lib/generators/*.ts        AST → Python / TypeScript / Go / Rust / Java
docs/AST.md                  AST format shared by all of the above
docs/EDITOR.md               visual editor design
test/                        node:test suites (run directly by Node's type stripping)
```

Adding a language means writing one `generate(def)` function (see `docs/AST.md`) and
registering it in `src/lib/generators/index.ts`.
