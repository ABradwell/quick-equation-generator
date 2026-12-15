// Shared renderer for the explainer pages (satellite tracking, reconnaissance orbits): stages of
// cards, each with a diagram, the typeset equation, plain-English key terms, a live worked
// example and a link into the converter, then sources and a glossary.

import { parseEquation, parseExpression } from '../parser.ts';
import { evaluate } from '../evaluate.ts';
import { renderDefinition, renderIdentifier, escapeHtml as esc } from '../render.ts';
import { fmtValue } from '../graph.ts';
import { formatInput } from '../notebook/model.ts';
import type { NotebookEntry } from '../notebook/data.ts';
import { GLOSSARY } from '../tracking/glossary.ts';
import type { TermGroup, TermId } from '../tracking/glossary.ts';
import { registerServiceWorker, setupInstall } from '../install.ts';
import type { Definition } from '../ast.ts';

/** One card: an equation plus everything a newcomer needs to read it. */
export interface CardEntry extends NotebookEntry {
  /** How the equation is used in practice. */
  use: string;
  /** Unit of the result, shown next to it. */
  unit: string;
  /** Words a newcomer needs explained, in the order they meet them (see glossary.ts). */
  terms: TermId[];
  /** One line under the diagram saying what to look at. */
  caption: string;
}

export interface CardStage<E extends CardEntry = CardEntry> {
  id: string;
  title: string;
  /** What this stage is about. */
  lead: string;
  entries: E[];
}

export interface Source {
  title: string;
  url: string;
  note: string;
}

export interface CardPageOptions<E extends CardEntry> {
  host: HTMLElement;
  /** HTML for the introduction card. */
  primer: string;
  stages: CardStage<E>[];
  diagram: (entry: E) => string;
  /** Lead-in for each card's practical note, e.g. "In tracking." */
  useLabel: string;
  sourcesLead: string;
  sources: Source[];
  glossary: TermGroup[];
}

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
export function termList(ids: TermId[]): string {
  return (
    '<dl>' +
    ids
      .map((id) => `<div><dt>${termHead(id, true)}</dt><dd>${esc(GLOSSARY[id].plain)}</dd></div>`)
      .join('') +
    '</dl>'
  );
}

function converterLink(src: string, values: Record<string, string>): string {
  const params = new URLSearchParams({ eq: src, v: JSON.stringify(values) });
  return `/?${params}`;
}

function glossarySection(groups: TermGroup[]): string {
  return (
    '<section class="card trk-glossary" id="glossary" aria-labelledby="glossary-title">' +
    '<h2 class="card-title" id="glossary-title">Glossary</h2>' +
    '<p class="trk-glossary-lead">Every term on this page in plain English, grouped by topic.</p>' +
    '<div class="trk-glossary-groups">' +
    groups
      .map(
        (g) =>
          `<div class="trk-glossary-group"><h3>${esc(g.title)}</h3><dl>` +
          g.terms
            .map(
              (id) =>
                `<div><dt id="term-${id}">${termHead(id, false)}</dt><dd>${esc(GLOSSARY[id].plain)}</dd></div>`,
            )
            .join('') +
          '</dl></div>',
      )
      .join('') +
    '</div></section>'
  );
}

function renderCard<E extends CardEntry>(
  entry: E,
  def: Definition,
  index: string,
  opts: CardPageOptions<E>,
): string {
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
    opts.diagram(entry) +
    `<figcaption>${esc(entry.caption)}</figcaption></figure>` +
    `<div class="trk-math">${renderDefinition(def)}</div>` +
    `<p class="trk-about">${esc(entry.about)}</p>` +
    `<p class="trk-use"><strong>${esc(opts.useLabel)}</strong> ${esc(entry.use)}</p>` +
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

export function renderCardPage<E extends CardEntry>(opts: CardPageOptions<E>): void {
  const { host, stages } = opts;
  let html =
    opts.primer +
    '<nav class="card trk-pipeline" aria-label="Sections"><ol>' +
    stages
      .map(
        (s, i) =>
          `<li><a href="#stage-${esc(s.id)}"><span class="trk-step">${i + 1}</span>${esc(s.title)}</a></li>`,
      )
      .join('') +
    '</ol></nav>';

  const defs = new Map<E, Definition>();
  stages.forEach((stage, si) => {
    html +=
      `<section class="trk-stage" id="stage-${esc(stage.id)}" aria-labelledby="stage-${esc(stage.id)}-title">` +
      `<div class="trk-stage-head"><span class="trk-step">${si + 1}</span>` +
      `<div><h2 id="stage-${esc(stage.id)}-title">${esc(stage.title)}</h2>` +
      `<p>${esc(stage.lead)}</p></div></div><div class="trk-grid">`;
    stage.entries.forEach((entry, ei) => {
      const def = parseEquation(entry.src);
      defs.set(entry, def);
      html += renderCard(entry, def, `${si + 1}.${ei + 1}`, opts);
    });
    html += '</div></section>';
  });

  html +=
    '<section class="card trk-sources" aria-labelledby="trk-sources-title">' +
    '<h2 class="card-title" id="trk-sources-title">Sources</h2>' +
    `<p class="trk-sources-lead">${esc(opts.sourcesLead)}</p><ul>` +
    opts.sources
      .map(
        (s) =>
          `<li><a href="${esc(s.url)}" target="_blank" rel="noopener">${esc(s.title)}</a> <span>${esc(s.note)}</span></li>`,
      )
      .join('') +
    '</ul></section>' +
    glossarySection(opts.glossary);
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
      // storage unavailable: nothing on these pages needs it
    }
  },
};

/** Jump to a linked card, then turn on offline support and the install button. */
export function finishPage(): void {
  if (location.hash) document.getElementById(location.hash.slice(1))?.scrollIntoView();
  const $ = <E extends HTMLElement = HTMLElement>(selector: string): E =>
    document.querySelector<E>(selector)!;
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
}
