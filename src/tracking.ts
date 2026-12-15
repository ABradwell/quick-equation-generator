// Satellite tracking page (v2): the equations a ground station chains together, in pipeline
// order, each with a diagram, a live worked example and a link into the converter.

import { parseEquation, parseExpression } from './lib/parser.ts';
import { evaluate } from './lib/evaluate.ts';
import { renderDefinition, renderIdentifier, escapeHtml as esc } from './lib/render.ts';
import { fmtValue } from './lib/graph.ts';
import { formatInput } from './lib/notebook/model.ts';
import { TRACKING, TRACKING_SOURCES } from './lib/tracking/data.ts';
import type { TrackingEntry } from './lib/tracking/data.ts';
import { DIAGRAMS } from './lib/tracking/diagrams.ts';
import { registerServiceWorker, setupInstall } from './lib/install.ts';
import type { Definition } from './lib/ast.ts';

const $ = <E extends HTMLElement = HTMLElement>(selector: string): E =>
  document.querySelector<E>(selector)!;

const store = {
  get(key: string): string | null {
    try {
      return localStorage.getItem(key);
    } catch {
      return null;
    }
  },
  set(key: string, value: string): void {
    try {
      localStorage.setItem(key, value);
    } catch {
      // storage unavailable: nothing on this page needs it
    }
  },
};

const DEG = 180 / Math.PI;

/** The result with its unit, plus degrees for angles and degrees per day for rates. */
function formatResult(value: number, unit: string): string {
  if (!Number.isFinite(value)) return `<span class="trk-bad">${esc(fmtValue(value))}</span>`;
  const main = `${esc(fmtValue(Number(value.toPrecision(9))))} ${esc(unit)}`;
  if (unit === 'rad')
    return `${main} <span class="trk-alt">= ${fmtValue(Number((value * DEG).toPrecision(6)))}°</span>`;
  if (unit === 'rad/s') {
    const perDay = value * DEG * 86400;
    const perSec = value * DEG;
    const alt =
      Math.abs(perSec) >= 0.1
        ? `${fmtValue(Number(perSec.toPrecision(4)))}°/s`
        : `${fmtValue(Number(perDay.toPrecision(4)))}°/day`;
    return `${main} <span class="trk-alt">= ${alt}</span>`;
  }
  if (unit === 'm' && Math.abs(value) >= 1e4) {
    return `${main} <span class="trk-alt">= ${fmtValue(Number((value / 1000).toPrecision(6)))} km</span>`;
  }
  if (unit === 's' && Math.abs(value) >= 120) {
    return `${main} <span class="trk-alt">= ${fmtValue(Number((value / 60).toPrecision(4)))} min</span>`;
  }
  return main;
}

/** Example input text. Angles in radians that are whole-ish degrees read as `51.64*pi/180`. */
function exampleInput(value: number, about: string): string {
  if (value !== 0 && /\(rad\b/.test(about)) {
    const deg = value * DEG;
    const rounded = Math.round(deg * 1e4) / 1e4;
    if (Math.abs(deg - rounded) < 1e-9 * Math.max(1, Math.abs(deg))) return `${rounded}*pi/180`;
  }
  return formatInput(value);
}

function converterLink(src: string, values: Record<string, string>): string {
  const params = new URLSearchParams({ eq: src, v: JSON.stringify(values) });
  return `/?${params}`;
}

function renderCard(entry: TrackingEntry, def: Definition, index: string): string {
  const inputs = def.params
    .map(
      (p) =>
        `<label class="trk-input"><span class="trk-var">${renderIdentifier(p)}</span>` +
        `<input data-var="${esc(p)}" value="${esc(exampleInput(entry.example[p], entry.vars[p]))}" ` +
        `autocomplete="off" spellcheck="false" aria-label="${esc(`${p}: ${entry.vars[p]}`)}"></label>`,
    )
    .join('');
  const symbols = def.params
    .map(
      (p) => `<li><span class="trk-var">${renderIdentifier(p)}</span> ${esc(entry.vars[p])}</li>`,
    )
    .join('');
  const constants = Object.entries(entry.constants ?? {})
    .map(([, c]) => `<li class="trk-const">${esc(fmtValue(c.value))} ${esc(c.about)}</li>`)
    .join('');
  return (
    `<article class="card trk-card" id="${esc(entry.id)}">` +
    `<header class="trk-card-head"><span class="trk-num">${esc(index)}</span>` +
    `<h3>${esc(entry.title)}</h3></header>` +
    `<figure class="trk-figure" role="img" aria-label="${esc(entry.caption)}">` +
    DIAGRAMS[entry.diagram]() +
    `<figcaption>${esc(entry.caption)}</figcaption></figure>` +
    `<div class="trk-math">${renderDefinition(def)}</div>` +
    `<p class="trk-about">${esc(entry.about)}</p>` +
    `<p class="trk-use"><strong>In tracking.</strong> ${esc(entry.use)}</p>` +
    `<details class="trk-symbols"><summary>Symbols</summary><ul>${symbols}${constants}</ul></details>` +
    `<div class="trk-example"><div class="trk-ex-head"><span class="eyebrow">Example</span>` +
    (entry.exampleNote ? `<span class="trk-ex-note">${esc(entry.exampleNote)}</span>` : '') +
    `</div><div class="trk-inputs">${inputs}</div>` +
    `<p class="trk-result" aria-live="polite"></p></div>` +
    `<a class="btn trk-open" href="${esc(converterLink(entry.src, {}))}">Open in converter</a>` +
    `</article>`
  );
}

function render(): void {
  const host = $('#tracking');
  let html =
    '<nav class="card trk-pipeline" aria-label="Pipeline"><ol>' +
    TRACKING.map(
      (s, i) =>
        `<li><a href="#stage-${esc(s.id)}"><span class="trk-step">${i + 1}</span>${esc(s.title)}</a></li>`,
    ).join('') +
    '</ol></nav>';

  const defs = new Map<TrackingEntry, Definition>();
  TRACKING.forEach((stage, si) => {
    html +=
      `<section class="trk-stage" id="stage-${esc(stage.id)}" aria-labelledby="stage-${esc(stage.id)}-title">` +
      `<div class="trk-stage-head"><span class="trk-step">${si + 1}</span>` +
      `<div><h2 id="stage-${esc(stage.id)}-title">${esc(stage.title)}</h2>` +
      `<p>${esc(stage.lead)}</p></div></div><div class="trk-grid">`;
    stage.entries.forEach((entry, ei) => {
      const def = parseEquation(entry.src);
      defs.set(entry, def);
      html += renderCard(entry, def, `${si + 1}.${ei + 1}`);
    });
    html += '</div></section>';
  });

  html +=
    '<section class="card trk-sources" aria-labelledby="trk-sources-title">' +
    '<h2 class="card-title" id="trk-sources-title">Sources</h2>' +
    '<p class="trk-sources-lead">In practice a tracker runs the SGP4 propagator on CelesTrak or Space-Track elements, rotates TEME to Earth-fixed with sidereal time, and computes look angles from the station. The equations above are the two-body and J₂ core that SGP4 builds on, and the geometry after it.</p><ul>' +
    TRACKING_SOURCES.map(
      (s) =>
        `<li><a href="${esc(s.url)}" target="_blank" rel="noopener">${esc(s.title)}</a> <span>${esc(s.note)}</span></li>`,
    ).join('') +
    '</ul></section>';
  host.innerHTML = html;

  for (const [entry, def] of defs) {
    const card = host.querySelector<HTMLElement>(`#${CSS.escape(entry.id)}`)!;
    const result = card.querySelector<HTMLElement>('.trk-result')!;
    const link = card.querySelector<HTMLAnchorElement>('.trk-open')!;
    const inputs = [...card.querySelectorAll<HTMLInputElement>('input[data-var]')];
    const update = () => {
      const env: Record<string, number> = {};
      const raw: Record<string, string> = {};
      let bad = '';
      for (const input of inputs) {
        const name = input.dataset.var!;
        raw[name] = input.value;
        try {
          env[name] = evaluate(parseExpression(input.value), {});
          input.removeAttribute('aria-invalid');
        } catch {
          input.setAttribute('aria-invalid', 'true');
          bad ||= name;
        }
      }
      link.href = converterLink(entry.src, raw);
      if (bad) {
        result.innerHTML = `<span class="trk-bad">Check the value for ${renderIdentifier(bad)}</span>`;
        return;
      }
      let value: number;
      try {
        value = evaluate(def.body, env);
      } catch {
        value = NaN;
      }
      result.innerHTML = `${renderIdentifier(def.name)} = ${formatResult(value, entry.unit)}`;
    };
    for (const input of inputs) input.addEventListener('input', update);
    update();
  }

  // Respect reduced motion: SVG animations are paused, not removed, so the picture stays.
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const applyMotion = () => {
    for (const s of host.querySelectorAll<SVGSVGElement>('svg.trk-svg')) {
      if (reduced.matches) {
        s.pauseAnimations();
        s.setCurrentTime(2);
      } else {
        s.unpauseAnimations();
      }
    }
  };
  reduced.addEventListener('change', applyMotion);
  applyMotion();
}

render();
if (location.hash) document.getElementById(location.hash.slice(1))?.scrollIntoView();

registerServiceWorker();
setupInstall(
  {
    button: $<HTMLButtonElement>('#install'),
    overlay: $('#install-overlay'),
    text: $('#install-text'),
    accept: $<HTMLButtonElement>('#install-accept'),
    dismiss: $<HTMLButtonElement>('#install-dismiss'),
  },
  store,
);
