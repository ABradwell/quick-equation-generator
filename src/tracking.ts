// Satellite tracking page (v2): the equations a ground station chains together, in pipeline
// order, each with a diagram, a live worked example and a link into the converter.

import { parseEquation, parseExpression } from './lib/parser.ts';
import { evaluate } from './lib/evaluate.ts';
import { renderDefinition, renderIdentifier, escapeHtml as esc } from './lib/render.ts';
import { fmtValue } from './lib/graph.ts';
import { formatInput } from './lib/notebook/model.ts';
import { TRACKING, TRACKING_SOURCES } from './lib/tracking/data.ts';
import type { TrackingEntry } from './lib/tracking/data.ts';
import { DIAGRAMS, elementsDiagram } from './lib/tracking/diagrams.ts';
import { GLOSSARY, GLOSSARY_GROUPS } from './lib/tracking/glossary.ts';
import type { TermId } from './lib/tracking/glossary.ts';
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

function termHead(id: TermId, link: boolean): string {
  const t = GLOSSARY[id];
  const name = link ? `<a href="#term-${id}">${esc(t.term)}</a>` : esc(t.term);
  return name + ('aka' in t && t.aka ? ` <span class="trk-aka">(${esc(t.aka)})</span>` : '');
}

/** Definition list of terms for a card. */
function termList(ids: TermId[]): string {
  return (
    '<dl>' +
    ids
      .map((id) => `<div><dt>${termHead(id, true)}</dt><dd>${esc(GLOSSARY[id].plain)}</dd></div>`)
      .join('') +
    '</dl>'
  );
}

const PRIMER =
  '<section class="card trk-primer" aria-labelledby="trk-primer-title"><div>' +
  '<h2 id="trk-primer-title">New to orbits? Start here</h2>' +
  '<p>A satellite is always falling toward Earth, but it moves sideways so fast (about 7.7 km/s in low orbit) that it keeps missing. The path it follows is an <strong>ellipse</strong>, a stretched circle, with Earth’s centre at one of its two <strong>foci</strong>. It goes fastest at the low point (<strong>perigee</strong>) and slowest at the high point (<strong>apogee</strong>).</p>' +
  '<p>Six numbers, the <strong>orbital elements</strong>, pin down an orbit completely:</p>' +
  '<ul class="trk-elements">' +
  '<li><span class="trk-var">a</span><span><strong>Semi-major axis:</strong> how big the orbit is. Sets how long one lap takes.</span></li>' +
  '<li><span class="trk-var">e</span><span><strong>Eccentricity:</strong> how stretched it is, from 0 (circle) up towards 1.</span></li>' +
  '<li><span class="trk-var">i</span><span><strong>Inclination:</strong> how far the orbit is tilted from the equator.</span></li>' +
  '<li><span class="trk-var">Ω</span><span><strong>RAAN:</strong> which way that tilt faces, as the direction where the satellite crosses the equator going north.</span></li>' +
  '<li><span class="trk-var">ω</span><span><strong>Argument of perigee:</strong> where the low point sits within the tilted orbit.</span></li>' +
  '<li><span class="trk-var">M</span><span><strong>Mean anomaly:</strong> where the satellite is along the orbit at a given moment.</span></li>' +
  '</ul>' +
  '<p>Organisations such as Space-Track and CelesTrak publish these for every tracked object as <strong>TLE</strong> or <strong>OMM</strong> records, each valid at one moment called the <strong>epoch</strong>. A <strong>propagator</strong> (SGP4) moves the satellite forward to the time you care about, allowing for Earth’s bulge and air drag.</p>' +
  '<p>Orbits are simplest in a frame that does not spin with Earth, but your station spins with Earth. <strong>Sidereal time</strong> is the angle between the two, so it converts one to the other. Finally, from the station’s point of view you need three numbers: <strong>azimuth</strong> (compass direction), <strong>elevation</strong> (angle above the horizon) and <strong>range</strong> (distance).</p>' +
  '<p>Each card below is one step in that chain. Open <strong>Key terms</strong> on any card for the vocabulary it uses, or jump to the <a href="#glossary">glossary</a> at the bottom. Angles in the equations are in radians: type <code>51.64*pi/180</code> to enter degrees.</p>' +
  '</div><figure class="trk-figure" role="img" aria-label="An orbit tilted to the equator, crossing it at the ascending node, with perigee marked">' +
  elementsDiagram() +
  '<figcaption>The orbit (white) is tilted by the inclination i to the equator (green). It crosses the equator going north at the ascending node.</figcaption></figure></section>';

function glossarySection(): string {
  return (
    '<section class="card trk-glossary" id="glossary" aria-labelledby="glossary-title">' +
    '<h2 class="card-title" id="glossary-title">Glossary</h2>' +
    '<p class="trk-glossary-lead">Every term on this page in plain English, grouped by topic.</p>' +
    '<div class="trk-glossary-groups">' +
    GLOSSARY_GROUPS.map(
      (g) =>
        `<div class="trk-glossary-group"><h3>${esc(g.title)}</h3><dl>` +
        g.terms
          .map(
            (id) =>
              `<div><dt id="term-${id}">${termHead(id, false)}</dt><dd>${esc(GLOSSARY[id].plain)}</dd></div>`,
          )
          .join('') +
        '</dl></div>',
    ).join('') +
    '</div></section>'
  );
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
    `<details class="trk-terms" open><summary>Key terms</summary>${termList(entry.terms)}</details>` +
    `<details class="trk-symbols"><summary>Symbols and units</summary><ul>${symbols}${constants}</ul></details>` +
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
    PRIMER +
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
    '</ul></section>' +
    glossarySection();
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
