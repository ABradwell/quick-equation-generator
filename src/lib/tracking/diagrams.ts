// One small SVG per tracking equation, showing where the equation sits in the geometry.
//
// Each diagram is a pure function returning an SVG string (so the tests can render them in
// Node). Motion uses SVG's own <animate>/<animateMotion>, which the page pauses for people who
// prefer reduced motion. Colours come from CSS classes (d-*) in public/style.css, so the
// diagrams follow the light and dark themes.

import type { DiagramId } from './data.ts';

export const W = 320;
export const H = 200;
export const TAU = Math.PI * 2;

let uid = 0;
/** A document-unique id, because the same diagram can appear on several cards. */
export const id = (name: string): string => `trk-${name}-${(uid++).toString(36)}`;

export const f = (v: number): string => String(Math.round(v * 10) / 10);
export const pts = (list: [number, number][]): string =>
  list.map(([x, y]) => `${f(x)},${f(y)}`).join(' ');

export const svg = (body: string): string =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" class="trk-svg">${body}</svg>`;

export const text = (x: number, y: number, s: string, cls = 'd-label', anchor = 'middle'): string =>
  `<text x="${f(x)}" y="${f(y)}" class="${cls}" text-anchor="${anchor}">${s}</text>`;

/** An italic math symbol label. */
export const sym = (x: number, y: number, s: string, anchor = 'middle'): string =>
  text(x, y, s, 'd-sym', anchor);

export const earth = (cx: number, cy: number, r: number): string =>
  `<circle cx="${f(cx)}" cy="${f(cy)}" r="${f(r)}" class="d-earth"/>` +
  `<ellipse cx="${f(cx)}" cy="${f(cy)}" rx="${f(r)}" ry="${f(r * 0.35)}" class="d-earth-line"/>`;

export const dot = (x: number, y: number, cls = 'd-sat', r = 4): string =>
  `<circle cx="${f(x)}" cy="${f(y)}" r="${r}" class="${cls}"/>`;

/** Solve Kepler's equation by Newton iteration (diagram geometry only). */
export function eccentricAnomaly(M: number, e: number): number {
  let E = e < 0.8 ? M : Math.PI;
  for (let k = 0; k < 30; k++) E -= (E - e * Math.sin(E) - M) / (1 - e * Math.cos(E));
  return E;
}

/**
 * Positions on an ellipse at equal steps of time, so linear interpolation between them moves
 * the satellite at its real (Keplerian) speed: fast at perigee, slow at apogee.
 * The focus (Earth) is at (fx, fy) and perigee points along `rot` radians.
 */
export function keplerPoints(
  fx: number,
  fy: number,
  a: number,
  e: number,
  rot = 0,
  steps = 96,
): [number, number][] {
  const b = a * Math.sqrt(1 - e * e);
  const out: [number, number][] = [];
  for (let k = 0; k <= steps; k++) {
    const E = eccentricAnomaly((k / steps) * TAU, e);
    // Perifocal frame: x towards perigee, y 90° ahead (drawn upward, so negate for SVG).
    const px = a * (Math.cos(E) - e);
    const py = -b * Math.sin(E);
    out.push([
      fx + px * Math.cos(rot) - py * Math.sin(rot),
      fy + px * Math.sin(rot) + py * Math.cos(rot),
    ]);
  }
  return out;
}

/** A satellite that follows `points` in `dur` seconds, at equal time per step. */
export const movingSat = (points: [number, number][], dur: number, cls = 'd-sat', r = 4): string =>
  `<circle r="${r}" class="${cls}" cx="0" cy="0">` +
  `<animateMotion dur="${dur}s" repeatCount="indefinite" calcMode="linear" values="${points
    .map(([x, y]) => `${f(x)},${f(y)}`)
    .join(';')}"/></circle>`;

export const closedPath = (points: [number, number][]): string =>
  `M${points.map(([x, y]) => `${f(x)},${f(y)}`).join('L')}Z`;

/** An angle arc of radius r at (cx, cy) from a0 to a1 (radians, maths convention, y up). */
export function arc(
  cx: number,
  cy: number,
  r: number,
  a0: number,
  a1: number,
  cls = 'd-arc',
): string {
  const x0 = cx + r * Math.cos(a0);
  const y0 = cy - r * Math.sin(a0);
  const x1 = cx + r * Math.cos(a1);
  const y1 = cy - r * Math.sin(a1);
  const large = Math.abs(a1 - a0) > Math.PI ? 1 : 0;
  const sweep = a1 > a0 ? 0 : 1;
  return `<path d="M${f(x0)},${f(y0)}A${f(r)},${f(r)} 0 ${large} ${sweep} ${f(x1)},${f(y1)}" class="${cls}"/>`;
}

export const line = (x1: number, y1: number, x2: number, y2: number, cls = 'd-line'): string =>
  `<line x1="${f(x1)}" y1="${f(y1)}" x2="${f(x2)}" y2="${f(y2)}" class="${cls}"/>`;

export const arrowDefs = (name: string): string =>
  `<defs><marker id="${name}" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">` +
  `<path d="M0,0L10,5L0,10z" class="d-arrowhead"/></marker></defs>`;

// ------------------------------------------------------------------ diagrams

function orbitSize(): string {
  const cx = 124;
  const cy = 100;
  const orbits = [
    { r: 36, dur: 3, label: 'LEO · 15.5 rev/day' },
    { r: 62, dur: 6.8, label: 'MEO · 2 rev/day' },
    { r: 90, dur: 12, label: 'GEO · 1 rev/day' },
  ];
  let body = earth(cx, cy, 20);
  for (const o of orbits) {
    body += `<circle cx="${cx}" cy="${cy}" r="${o.r}" class="d-orbit"/>`;
    const ring: [number, number][] = [];
    for (let k = 0; k <= 72; k++) {
      const t = (k / 72) * TAU;
      ring.push([cx + o.r * Math.cos(t), cy - o.r * Math.sin(t)]);
    }
    body += movingSat(ring, o.dur, 'd-sat', 3.5);
  }
  body += line(cx, cy, cx + 90 * Math.cos(-0.5), cy - 90 * Math.sin(-0.5), 'd-guide-accent');
  body += sym(cx + 52, cy + 38, 'a');
  orbits.forEach((o, k) => {
    body += text(312, 30 + k * 16, o.label, 'd-label-small', 'end');
  });
  body += text(312, 150, 'faster mean motion', 'd-label-muted', 'end');
  body += text(312, 164, '→ smaller orbit', 'd-label-muted', 'end');
  return svg(body);
}

function apsides(): string {
  const a = 122;
  const e = 0.7;
  const c = a * e;
  const b = a * Math.sqrt(1 - e * e);
  const cx = 168;
  const cy = 98;
  const fx = cx - c; // Earth at the left focus, perigee on the left
  const pts96 = keplerPoints(fx, cy, a, e, Math.PI);
  let body = `<ellipse cx="${cx}" cy="${cy}" rx="${a}" ry="${f(b)}" class="d-orbit"/>`;
  body += earth(fx, cy, 18);
  body += line(fx - 18, cy, cx - a, cy, 'd-accent-line');
  body += line(fx + 18, cy, cx + a, cy, 'd-guide-accent');
  body += dot(cx - a, cy, 'd-point');
  body += dot(cx + a, cy, 'd-point');
  body += text(cx - a + 2, cy - 12, 'perigee', 'd-label', 'start');
  body += sym(cx - a + 8, cy + 18, 'h<tspan class="d-sub" dy="3">p</tspan>');
  body += text(cx + a - 2, cy - 12, 'apogee', 'd-label', 'end');
  body += sym(cx + 60, cy + 16, 'h<tspan class="d-sub" dy="3">a</tspan>');
  body += dot(cx, cy, 'd-center', 2.5);
  body += movingSat(pts96, 7);
  return svg(body);
}

function meanAnomaly(): string {
  const cx = 196;
  const cy = 100;
  const R = 78;
  const e = 0.55;
  const ring: [number, number][] = [];
  for (let k = 0; k <= 96; k++) {
    const t = (k / 96) * TAU;
    ring.push([cx + R * Math.cos(t), cy - R * Math.sin(t)]);
  }
  const ellipse = keplerPoints(cx, cy, R, e, 0);
  const hand = id('hand');
  let body = `<circle cx="${cx}" cy="${cy}" r="${R}" class="d-orbit-muted"/>`;
  body += `<path d="${closedPath(ellipse)}" class="d-orbit"/>`;
  body += earth(cx, cy, 12);
  body +=
    `<g id="${hand}"><line x1="${cx}" y1="${cy}" x2="${cx + R}" y2="${cy}" class="d-guide-accent"/>` +
    `<animateTransform attributeName="transform" type="rotate" from="0 ${cx} ${cy}" to="-360 ${cx} ${cy}" dur="8s" repeatCount="indefinite"/></g>`;
  body += movingSat(ring, 8, 'd-sat-ghost', 4);
  body += movingSat(ellipse, 8, 'd-sat', 4);
  body += text(18, 176, 'mean position (uniform)', 'd-label-muted', 'start');
  body += text(18, 190, 'real position (Kepler)', 'd-label', 'start');
  body += `<circle cx="10" cy="172" r="3.5" class="d-sat-ghost"/><circle cx="10" cy="186" r="3.5" class="d-sat"/>`;
  body += sym(cx + 26, cy - 8, 'M');
  return svg(body);
}

/** Shared geometry for the Kepler and anomaly diagrams. */
function ellipseGeometry(E: number) {
  const a = 88;
  const e = 0.6;
  const b = a * Math.sqrt(1 - e * e);
  const cx = 176;
  const cy = 100;
  const fx = cx + a * e; // Earth at the right focus, perigee on the right
  const px = cx + a * Math.cos(E);
  const py = cy - b * Math.sin(E);
  const qx = px;
  const qy = cy - a * Math.sin(E);
  const nu = Math.atan2(cy - py, px - fx);
  return { a, e, b, cx, cy, fx, px, py, qx, qy, nu };
}

function kepler(): string {
  const E = 1.15;
  const g = ellipseGeometry(E);
  let body = `<circle cx="${g.cx}" cy="${g.cy}" r="${g.a}" class="d-orbit-muted"/>`;
  body += `<ellipse cx="${g.cx}" cy="${g.cy}" rx="${g.a}" ry="${f(g.b)}" class="d-orbit"/>`;
  body += line(g.cx - g.a, g.cy, g.cx + g.a, g.cy, 'd-axis');
  body += earth(g.fx, g.cy, 9);
  body += dot(g.cx, g.cy, 'd-center', 2.5);
  body += line(g.cx, g.cy, g.qx, g.qy, 'd-accent-line');
  body += line(g.qx, g.qy, g.px, g.py, 'd-guide');
  body += arc(g.cx, g.cy, 26, 0, E, 'd-arc-accent');
  body += sym(g.cx + 32, g.cy - 20, 'E');
  body += dot(g.qx, g.qy, 'd-point', 3);
  body += dot(g.px, g.py, 'd-sat');
  body += text(g.cx - 4, g.cy + 15, 'centre', 'd-label-small', 'end');
  body += text(g.fx, g.cy + 22, 'Earth', 'd-label-small');
  body += text(g.qx + 8, g.qy - 4, 'on circle', 'd-label-small', 'start');
  body += text(12, 190, 'M = E − e sin E', 'd-sym', 'start');
  return svg(body);
}

function anomalies(): string {
  const E = 1.15;
  const g = ellipseGeometry(E);
  let body = `<circle cx="${g.cx}" cy="${g.cy}" r="${g.a}" class="d-orbit-faint"/>`;
  body += `<ellipse cx="${g.cx}" cy="${g.cy}" rx="${g.a}" ry="${f(g.b)}" class="d-orbit"/>`;
  body += line(g.cx - g.a, g.cy, g.cx + g.a, g.cy, 'd-axis');
  body += earth(g.fx, g.cy, 9);
  body += dot(g.cx, g.cy, 'd-center', 2.5);
  body += line(g.cx, g.cy, g.qx, g.qy, 'd-guide');
  body += line(g.qx, g.qy, g.px, g.py, 'd-guide');
  body += line(g.fx, g.cy, g.px, g.py, 'd-accent-line');
  body += arc(g.cx, g.cy, 22, 0, E, 'd-arc');
  body += sym(g.cx + 27, g.cy - 15, 'E', 'start');
  body += arc(g.fx, g.cy, 18, 0, g.nu, 'd-arc-accent');
  body += sym(g.fx + 14, g.cy - 22, 'ν', 'start');
  body += sym((g.fx + g.px) / 2 + 10, (g.cy + g.py) / 2 + 4, 'r', 'start');
  body += dot(g.px, g.py, 'd-sat');
  body += text(g.cx + g.a + 2, g.cy + 16, 'perigee', 'd-label-small', 'end');
  return svg(body);
}

function nodal(): string {
  const cx = 160;
  const cy = 100;
  const R = 84;
  const tilt = 0.42; // projected inclination as seen from above the pole
  const orbit = (deg: number, cls: string): string =>
    `<ellipse cx="${cx}" cy="${cy}" rx="${R}" ry="${f(R * tilt)}" class="${cls}" transform="rotate(${deg} ${cx} ${cy})"/>`;
  let body = earth(cx, cy, 22);
  body += `<circle cx="${cx}" cy="${cy}" r="2" class="d-center"/>`;
  for (const deg of [-60, -40, -20]) body += orbit(deg, 'd-orbit-faint');
  for (const deg of [-60, -40, -20]) {
    const t = (deg * Math.PI) / 180;
    body += dot(cx + R * Math.cos(t), cy + R * Math.sin(t), 'd-node-ghost', 3);
  }
  body +=
    `<g>${orbit(0, 'd-orbit')}${dot(cx + R, cy, 'd-node', 4)}` +
    `<animateTransform attributeName="transform" type="rotate" values="0 ${cx} ${cy};-80 ${cx} ${cy}" dur="9s" repeatCount="indefinite"/></g>`;
  body += text(16, 22, 'view from above the north pole', 'd-label-muted', 'start');
  body += text(16, 186, 'ascending node drifts', 'd-label', 'start');
  body += sym(R + cx - 6, cy + R * tilt + 26, 'Ω̇');
  return svg(body);
}

function apsidal(): string {
  const a = 64;
  const e = 0.6;
  const fx = 140;
  const fy = 118;
  const b = a * Math.sqrt(1 - e * e);
  const ghost = (deg: number): string =>
    `<ellipse cx="${f(fx + a * e)}" cy="${fy}" rx="${a}" ry="${f(b)}" class="d-orbit-faint" transform="rotate(${deg} ${fx} ${fy})"/>`;
  let body = ghost(-40) + ghost(-80);
  body +=
    `<g><ellipse cx="${f(fx + a * e)}" cy="${fy}" rx="${a}" ry="${f(b)}" class="d-orbit"/>` +
    `${line(fx, fy, fx - a * (1 - e), fy, 'd-accent-line')}${dot(fx - a * (1 - e), fy, 'd-node', 4)}` +
    `<animateTransform attributeName="transform" type="rotate" values="0 ${fx} ${fy};-80 ${fx} ${fy}" dur="9s" repeatCount="indefinite"/></g>`;
  body += earth(fx, fy, 12);
  body += text(16, 22, 'perigee turns within the plane', 'd-label', 'start');
  body += sym(fx - 46, fy + 22, 'ω̇');
  body += text(304, 190, 'stops at i = 63.4°', 'd-label-muted', 'end');
  return svg(body);
}

function gmst(): string {
  const cx = 150;
  const cy = 104;
  const R = 64;
  const head = id('arrow');
  const arcR = 30;
  const circumference = TAU * arcR;
  let body = arrowDefs(head);
  body += earth(cx, cy, R);
  body += `<circle cx="${cx}" cy="${cy}" r="2.5" class="d-center"/>`;
  body += `<line x1="${cx}" y1="${cy}" x2="${cx + R + 70}" y2="${cy}" class="d-line" marker-end="url(#${head})"/>`;
  body += text(cx + R + 74, cy + 4, '♈', 'd-label', 'start');
  body += text(cx + R + 30, cy - 8, 'vernal equinox', 'd-label-small');
  // Arc from the equinox to Greenwich, growing as Earth turns (counter-clockwise from above).
  body +=
    `<circle cx="${cx}" cy="${cy}" r="${arcR}" class="d-arc-accent" transform="translate(${cx} ${cy}) scale(1 -1) translate(${-cx} ${-cy})" stroke-dasharray="0 ${f(circumference)}">` +
    `<animate attributeName="stroke-dasharray" values="0 ${f(circumference)};${f(circumference)} 0" dur="10s" repeatCount="indefinite"/></circle>`;
  body +=
    `<g><line x1="${cx}" y1="${cy}" x2="${cx + R + 16}" y2="${cy}" class="d-accent-line"/>` +
    `${dot(cx + R, cy, 'd-node', 4)}` +
    `<animateTransform attributeName="transform" type="rotate" from="0 ${cx} ${cy}" to="-360 ${cx} ${cy}" dur="10s" repeatCount="indefinite"/></g>`;
  body += sym(cx - 10, cy - 36, 'θ<tspan class="d-sub" dy="3">g</tspan>');
  body += text(16, 22, 'view from above the north pole', 'd-label-muted', 'start');
  body += `<circle cx="20" cy="186" r="4" class="d-node"/>`;
  body += text(30, 190, 'Greenwich meridian (turns with Earth)', 'd-label-small', 'start');
  return svg(body);
}

function groundTrack(): string {
  const x0 = 14;
  const y0 = 24;
  const w = 292;
  const h = 146;
  const inc = (51.64 * Math.PI) / 180;
  const X = (lon: number) => x0 + ((lon + Math.PI) / TAU) * w;
  const Y = (lat: number) => y0 + h / 2 - (lat / (Math.PI / 2)) * (h / 2);
  const shift = (22.5 * Math.PI) / 180; // Earth turns ~22.5° per ISS orbit
  const segments: [number, number][][] = [[]];
  const all: [number, number][] = [];
  const steps = 300;
  for (let k = 0; k <= steps; k++) {
    const u = (k / steps) * TAU * 3;
    const lat = Math.asin(Math.sin(inc) * Math.sin(u));
    let lon = Math.atan2(Math.cos(inc) * Math.sin(u), Math.cos(u)) - (shift * u) / TAU - 2.2;
    lon = ((((lon + Math.PI) % TAU) + TAU) % TAU) - Math.PI;
    const p: [number, number] = [X(lon), Y(lat)];
    const seg = segments[segments.length - 1];
    if (seg.length && Math.abs(seg[seg.length - 1][0] - p[0]) > w / 2) segments.push([]);
    segments[segments.length - 1].push(p);
    all.push(p);
  }
  let body = `<rect x="${x0}" y="${y0}" width="${w}" height="${h}" rx="6" class="d-map"/>`;
  for (const lat of [-60, -30, 30, 60]) {
    const y = Y((lat * Math.PI) / 180);
    body += line(x0, y, x0 + w, y, 'd-grid');
  }
  for (let lon = -150; lon <= 150; lon += 30) {
    const x = X((lon * Math.PI) / 180);
    body += line(x, y0, x, y0 + h, 'd-grid');
  }
  body += line(x0, Y(0), x0 + w, Y(0), 'd-axis');
  body += line(x0, Y(inc), x0 + w, Y(inc), 'd-guide-accent');
  body += line(x0, Y(-inc), x0 + w, Y(-inc), 'd-guide-accent');
  body += text(x0 + w - 4, Y(inc) - 4, '+i', 'd-sym', 'end');
  body += text(x0 + w - 4, Y(-inc) + 12, '−i', 'd-sym', 'end');
  for (const seg of segments) {
    if (seg.length > 1) body += `<polyline points="${pts(seg)}" class="d-track"/>`;
  }
  body += movingSat(all, 12);
  body += text(x0, 16, 'ground track, 3 orbits (each shifts west)', 'd-label-muted', 'start');
  body += text(x0 + 4, Y(0) - 4, 'equator', 'd-label-small', 'start');
  return svg(body);
}

function ellipsoid(): string {
  const cx = 150;
  const cy = 104;
  const a = 120;
  const b = 80; // flattening exaggerated so the effect is visible
  const phi = (45 * Math.PI) / 180;
  const den = Math.sqrt(a * a * Math.cos(phi) ** 2 + b * b * Math.sin(phi) ** 2);
  const px = (a * a * Math.cos(phi)) / den;
  const py = (b * b * Math.sin(phi)) / den;
  const axisY = py - px * Math.tan(phi); // where the normal meets the polar axis
  const eqX = px - py / Math.tan(phi); // where it crosses the equatorial plane
  const S = (x: number, y: number): [number, number] => [cx + x, cy - y];
  const [Px, Py] = S(px, py);
  const [Ax, Ay] = S(0, axisY);
  const [Qx, Qy] = S(eqX, 0);
  const mast = 22;
  const [Tx, Ty] = S(px + mast * Math.cos(phi), py + mast * Math.sin(phi));
  let body = `<ellipse cx="${cx}" cy="${cy}" rx="${a}" ry="${b}" class="d-earth"/>`;
  body += line(cx - a - 8, cy, cx + a + 12, cy, 'd-axis');
  body += line(cx, cy + b + 10, cx, cy - b - 12, 'd-axis');
  body += line(cx, cy, Px, Py, 'd-guide');
  body += line(Ax, Ay, Px, Py, 'd-accent-line');
  body += line(Px, Py, Tx, Ty, 'd-line');
  body += arc(Qx, Qy, 16, 0, phi, 'd-arc-accent');
  body += sym(Qx + 22, Qy - 4, 'φ', 'start');
  body += sym((Ax + Px) / 2 - 10, (Ay + Py) / 2 + 2, 'N', 'end');
  body += sym((Px + Tx) / 2 - 4, (Py + Ty) / 2 - 6, 'h', 'end');
  body += dot(Tx, Ty, 'd-station', 4);
  body += dot(cx, cy, 'd-center', 2.5);
  body += text(cx + a + 14, cy + 4, 'x', 'd-sym', 'start');
  body += text(cx + 6, cy - b - 6, 'z', 'd-sym', 'start');
  body += text(Tx + 8, Ty, 'station', 'd-label-small', 'start');
  body += text(304, 190, 'flattening exaggerated', 'd-label-muted', 'end');
  return svg(body);
}

function sky(): string {
  const cx = 150;
  const cy = 100;
  const R = 86;
  const P = (az: number, el: number): [number, number] => {
    const rr = (R * (90 - el)) / 90;
    const t = (az * Math.PI) / 180;
    return [cx + rr * Math.sin(t), cy - rr * Math.cos(t)];
  };
  let body = '';
  for (const el of [0, 30, 60]) {
    body += `<circle cx="${cx}" cy="${cy}" r="${f((R * (90 - el)) / 90)}" class="${el ? 'd-grid' : 'd-horizon'}"/>`;
  }
  body += line(cx - R, cy, cx + R, cy, 'd-grid');
  body += line(cx, cy - R, cx, cy + R, 'd-grid');
  body += text(cx, cy - R - 4, 'N', 'd-label');
  body += text(cx + R + 8, cy + 4, 'E', 'd-label');
  body += text(cx, cy + R + 12, 'S', 'd-label');
  body += text(cx - R - 8, cy + 4, 'W', 'd-label');
  body += text(cx + 4, cy - (R * 60) / 90 + 10, '30°', 'd-label-small', 'start');
  body += text(cx + 4, cy - (R * 30) / 90 + 10, '60°', 'd-label-small', 'start');
  const track: [number, number][] = [];
  for (let k = 0; k <= 80; k++) {
    const s = k / 80;
    track.push(P(310 - 170 * s, 62 * Math.sin(Math.PI * s)));
  }
  body += `<polyline points="${pts(track)}" class="d-track"/>`;
  const [sx, sy] = P(120, 40);
  body += line(
    cx,
    cy,
    cx + R * Math.sin((120 * Math.PI) / 180),
    cy - R * Math.cos((120 * Math.PI) / 180),
    'd-guide-accent',
  );
  body += arc(cx, cy, 18, Math.PI / 2, Math.PI / 2 - (120 * Math.PI) / 180, 'd-arc-accent');
  body += sym(cx + 22, cy - 14, 'A', 'start');
  body += dot(sx, sy, 'd-point', 3.5);
  body += text(sx + 8, sy + 4, 'el 40°', 'd-label-small', 'start');
  body += movingSat(track, 8);
  body += text(312, 22, 'AOS → LOS', 'd-label-muted', 'end');
  body += text(312, 36, 'rim = horizon', 'd-label-muted', 'end');
  return svg(body);
}

function slant(): string {
  const cx = 160;
  const cy = 330; // Earth's centre, below the frame
  const Re = 220;
  const Rs = 284;
  const sx = cx;
  const sy = cy - Re; // station at the top of Earth
  const path: [number, number][] = [];
  const ends: [number, number][] = [];
  for (let k = 0; k <= 60; k++) {
    const t = Math.PI / 2 + 0.6 - (1.2 * k) / 60;
    path.push([cx + Rs * Math.cos(t), cy - Rs * Math.sin(t)]);
  }
  for (let k = 0; k <= 60; k++) ends.push(path[k]);
  const values = (i: 0 | 1) => ends.map((p) => f(p[i])).join(';');
  let body = `<circle cx="${cx}" cy="${cy}" r="${Re}" class="d-earth"/>`;
  body += `<circle cx="${cx}" cy="${cy}" r="${Rs}" class="d-orbit"/>`;
  body += line(sx - 140, sy, sx + 140, sy, 'd-horizon');
  body += text(sx + 138, sy - 5, 'horizon', 'd-label-small', 'end');
  body += line(cx, cy, path[16][0], path[16][1], 'd-guide');
  {
    const t = (cy - 175) / (cy - path[16][1]); // where the guide crosses y = 175
    const lx = cx + (path[16][0] - cx) * t;
    body += sym(lx - 8, 175, 'r<tspan class="d-sub" dy="3">s</tspan>', 'end');
  }
  body +=
    `<line x1="${sx}" y1="${sy}" x2="${f(path[0][0])}" y2="${f(path[0][1])}" class="d-accent-line">` +
    `<animate attributeName="x2" values="${values(0)}" dur="8s" repeatCount="indefinite"/>` +
    `<animate attributeName="y2" values="${values(1)}" dur="8s" repeatCount="indefinite"/></line>`;
  body += movingSat(ends, 8);
  body += dot(sx, sy, 'd-station', 4);
  body += text(sx, sy + 16, 'station', 'd-label-small');
  body += text(16, 22, 'ρ grows as the satellite sinks', 'd-label', 'start');
  body += text(16, 36, 'toward the horizon', 'd-label', 'start');
  return svg(body);
}

function footprint(): string {
  const cx = 110;
  const cy = 128;
  const Re = 62;
  const h = 50;
  const lam = Math.acos(Re / (Re + h)); // el = 0 for the picture
  const sx = cx;
  const sy = cy - Re - h;
  const left: [number, number] = [cx - Re * Math.sin(lam), cy - Re * Math.cos(lam)];
  const right: [number, number] = [cx + Re * Math.sin(lam), cy - Re * Math.cos(lam)];
  let body = `<circle cx="${cx}" cy="${cy}" r="${Re}" class="d-earth"/>`;
  body += `<path d="M${f(left[0])},${f(left[1])}A${Re},${Re} 0 0 1 ${f(right[0])},${f(right[1])}" class="d-cap"/>`;
  body += line(sx, sy, left[0], left[1], 'd-guide-accent');
  body += line(sx, sy, right[0], right[1], 'd-guide-accent');
  body += line(cx, cy, left[0], left[1], 'd-guide');
  body += line(cx, cy, sx, sy + h, 'd-guide');
  body += arc(cx, cy, 20, Math.PI / 2, Math.PI / 2 + lam, 'd-arc-accent');
  body += sym(cx - 14, cy - 26, 'λ<tspan class="d-sub" dy="3">c</tspan>', 'end');
  body += dot(sx, sy, 'd-sat');
  body += text(sx + 8, sy + 4, 'satellite', 'd-label-small', 'start');
  // Top-down view of the same footprint on the right.
  const mx = 248;
  const my = 100;
  const fr = 50;
  body += `<circle cx="${mx}" cy="${my}" r="${fr + 18}" class="d-map"/>`;
  body += `<circle cx="${mx}" cy="${my}" r="${fr}" class="d-cap-fill"/>`;
  body += dot(mx, my, 'd-sat', 3.5);
  body += dot(mx + 22, my - 18, 'd-station', 3.5);
  body += dot(mx - 10, my + 60, 'd-station-off', 3.5);
  body += text(mx, 22, 'from above', 'd-label-muted');
  body += text(mx + 22, my - 28, 'sees it', 'd-label-small', 'middle');
  body += text(mx - 4, my + 78 + 6, 'out of view', 'd-label-small', 'end');
  return svg(body);
}

function pass(): string {
  const cx = 160;
  const cy = 104;
  const R = 72;
  let body = `<circle cx="${cx}" cy="${cy}" r="${R}" class="d-cap-fill"/>`;
  body += dot(cx, cy, 'd-station', 4.5);
  body += text(cx + 8, cy + 16, 'station', 'd-label-small', 'start');
  const track: [number, number][] = [];
  for (let k = 0; k <= 40; k++)
    track.push([cx - 140 + (280 * k) / 40, cy + 0.2 * (-140 + (280 * k) / 40)]);
  body += `<polyline points="${pts(track)}" class="d-track"/>`;
  const side: [number, number][] = [];
  for (let k = 0; k <= 40; k++)
    side.push([cx - 140 + (280 * k) / 40, cy - 50 + 0.2 * (-140 + (280 * k) / 40)]);
  body += `<polyline points="${pts(side)}" class="d-track-faint"/>`;
  const dx = R / Math.sqrt(1 + 0.04);
  const aos: [number, number] = [cx - dx, cy - 0.2 * dx];
  const los: [number, number] = [cx + dx, cy + 0.2 * dx];
  body += dot(aos[0], aos[1], 'd-point', 3.5);
  body += dot(los[0], los[1], 'd-point', 3.5);
  body += text(aos[0] - 6, aos[1] + 16, 'AOS', 'd-label-small', 'end');
  body += text(los[0] + 6, los[1] + 16, 'LOS', 'd-label-small', 'start');
  body += text(cx - 30, cy - 4, '2λ', 'd-sym', 'end');
  body += movingSat(track, 6);
  body += text(16, 22, 'overhead pass: longest', 'd-label', 'start');
  body += text(304, 22, 'off to the side: shorter', 'd-label-muted', 'end');
  return svg(body);
}

function doppler(): string {
  const x0 = 40;
  const x1 = 300;
  const y0 = 100;
  const amp = 62;
  const curve: [number, number][] = [];
  for (let k = 0; k <= 100; k++) {
    const t = -1 + (2 * k) / 100;
    const s = 3 * t;
    curve.push([x0 + ((x1 - x0) * k) / 100, y0 - (amp * -s) / Math.sqrt(s * s + 1)]);
  }
  let body = line(x0, y0, x1, y0, 'd-axis');
  body += line(x0, 24, x0, 176, 'd-axis');
  body += line((x0 + x1) / 2, 24, (x0 + x1) / 2, 176, 'd-guide');
  body += text(x0 - 4, y0 - amp + 4, '+10 kHz', 'd-label-small', 'end');
  body += text(x0 - 4, y0 + 4, '0', 'd-label-small', 'end');
  body += text(x0 - 4, y0 + amp + 4, '−10 kHz', 'd-label-small', 'end');
  body += text((x0 + x1) / 2 + 4, 188, 'closest approach', 'd-label-small');
  body += text(x1, 188, 'time →', 'd-label-small', 'end');
  body += `<polyline points="${pts(curve)}" class="d-curve"/>`;
  body += movingSat(curve, 7);
  body += text(x0 + 10, 22, 'approaching: higher', 'd-label', 'start');
  body += text(x1, 172, 'receding: lower', 'd-label', 'end');
  body += sym(x1 - 10, y0 - 8, 'f<tspan class="d-sub" dy="3">D</tspan>', 'end');
  return svg(body);
}

function rate(): string {
  const sx = 160;
  const sy = 178;
  const oy = 40;
  const ds = 44;
  let body = line(10, oy, 310, oy, 'd-orbit');
  body += line(10, sy, 310, sy, 'd-horizon');
  body += `<path d="M${sx},${sy}L${sx - ds / 2},${oy}L${sx + ds / 2},${oy}Z" class="d-wedge-accent"/>`;
  body += `<path d="M${sx},${sy}L${30},${oy}L${30 + ds},${oy}Z" class="d-wedge"/>`;
  body += text(sx, oy - 8, 'overhead: big angle', 'd-label');
  body += text(30 + ds / 2, oy - 8, 'far: small angle', 'd-label-muted');
  const track: [number, number][] = [];
  for (let k = 0; k <= 60; k++) track.push([10 + (300 * k) / 60, oy]);
  const xs = track.map((p) => f(p[0])).join(';');
  body +=
    `<line x1="${sx}" y1="${sy}" x2="10" y2="${oy}" class="d-accent-line">` +
    `<animate attributeName="x2" values="${xs}" dur="6s" repeatCount="indefinite"/></line>`;
  body += movingSat(track, 6);
  body += dot(sx, sy, 'd-station', 4.5);
  body += text(sx + 8, sy - 6, 'antenna', 'd-label-small', 'start');
  body += sym(sx + 40, 120, 'ω = v / ρ', 'start');
  return svg(body);
}

function refraction(): string {
  const ox = 40;
  const oy = 170;
  let body = '';
  for (const [k, op] of [
    [0, 0.28],
    [1, 0.18],
    [2, 0.1],
  ] as const) {
    body += `<path d="M0,${170 - k * 40}Q160,${150 - k * 40} 320,${170 - k * 40}L320,${210 - k * 40}Q160,${190 - k * 40} 0,${210 - k * 40}Z" class="d-air" fill-opacity="${op}"/>`;
  }
  body += line(0, oy, 320, oy, 'd-horizon');
  const tx = 300;
  const ty = 92; // true position
  const ay = 52; // apparent position (higher)
  body += `<path d="M${ox},${oy}Q${170},${oy - 64} ${tx},${ty}" class="d-ray"/>`;
  body += line(ox, oy, tx, ay, 'd-guide-accent');
  body += line(ox, oy, tx, ty, 'd-guide');
  body += dot(tx, ty, 'd-sat-ghost');
  body += dot(tx, ay, 'd-sat');
  body += text(tx - 8, ay - 8, 'apparent', 'd-label-small', 'end');
  body += text(tx - 8, ty + 16, 'true', 'd-label-small', 'end');
  body += sym(tx + 10, (ay + ty) / 2 + 4, 'R', 'start');
  body += dot(ox, oy, 'd-station', 4.5);
  body += text(ox, oy + 18, 'telescope', 'd-label-small');
  body += text(16, 22, 'denser air near the ground bends the light', 'd-label', 'start');
  return svg(body);
}

/** The primer's picture: an inclined orbit crossing the equator, with i, the nodes and perigee. */
export function elementsDiagram(): string {
  const cx = 160;
  const cy = 108;
  const eq = { rx: 130, ry: 30 };
  const tilt = (-24 * Math.PI) / 180;
  const orb = { rx: 122, ry: 44 };
  const orbitPoint = (t: number): [number, number] => {
    const x = orb.rx * Math.cos(t);
    const y = orb.ry * Math.sin(t);
    return [
      cx + x * Math.cos(tilt) - y * Math.sin(tilt),
      cy + x * Math.sin(tilt) + y * Math.cos(tilt),
    ];
  };
  // Nodes: where the orbit crosses the equator ellipse (sampled).
  const inside = (p: [number, number]) =>
    ((p[0] - cx) / eq.rx) ** 2 + ((p[1] - cy) / eq.ry) ** 2 - 1;
  const nodes: [number, number][] = [];
  const ring: [number, number][] = [];
  let prev = orbitPoint(0);
  for (let k = 1; k <= 720; k++) {
    const p = orbitPoint((k / 720) * TAU);
    ring.push(p);
    // Crossing the equatorial plane: the orbit point passes the line y = cy on the ellipse rim.
    if ((prev[1] - cy) * (p[1] - cy) <= 0 && Math.abs(inside(p)) < 0.6) nodes.push(p);
    prev = p;
  }
  const [asc, desc] = [nodes[0] ?? orbitPoint(0), nodes[1] ?? orbitPoint(Math.PI)];
  let body = `<ellipse cx="${cx}" cy="${cy}" rx="${eq.rx}" ry="${eq.ry}" class="d-equator"/>`;
  body += earth(cx, cy, 26);
  body += `<path d="${closedPath(ring)}" class="d-orbit"/>`;
  body += line(asc[0], asc[1], desc[0], desc[1], 'd-guide');
  body += dot(asc[0], asc[1], 'd-node', 4);
  body += dot(desc[0], desc[1], 'd-node-ghost', 3.5);
  const right = asc[0] > desc[0] ? asc : desc;
  body += arc(right[0], right[1], 26, Math.PI - 0.02, Math.PI + 0.42, 'd-arc-accent');
  body += sym(right[0] - 36, right[1] + 18, 'i');
  body += text(right[0] + 4, right[1] + 30, 'ascending node', 'd-label-small', 'middle');
  body += text(cx - eq.rx + 4, cy + eq.ry + 14, 'equator', 'd-label-small', 'start');
  const peri = orbitPoint(-0.35 * Math.PI);
  body += dot(peri[0], peri[1], 'd-point', 3.5);
  body += text(peri[0] + 6, peri[1] - 6, 'perigee', 'd-label-small', 'start');
  body += movingSat(keplerRing(orbitPoint), 9);
  body += text(12, 20, 'orbital plane tilted by i to the equator', 'd-label', 'start');
  return svg(body);
}

/** Points round a closed curve at equal parameter steps, for a steady moving satellite. */
function keplerRing(point: (t: number) => [number, number]): [number, number][] {
  const out: [number, number][] = [];
  for (let k = 0; k <= 96; k++) out.push(point((k / 96) * TAU));
  return out;
}

export const DIAGRAMS: Record<DiagramId, () => string> = {
  'orbit-size': orbitSize,
  apsides,
  'mean-anomaly': meanAnomaly,
  kepler,
  anomalies,
  nodal,
  apsidal,
  gmst,
  'ground-track': groundTrack,
  ellipsoid,
  sky,
  slant,
  footprint,
  pass,
  doppler,
  rate,
  refraction,
};
