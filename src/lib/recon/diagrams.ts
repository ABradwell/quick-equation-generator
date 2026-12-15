// Diagrams for the reconnaissance page. Same style and helpers as the tracking diagrams.

import type { ReconDiagramId } from './data.ts';
import {
  TAU,
  arc,
  arrowDefs,
  closedPath,
  dot,
  earth,
  f,
  id,
  keplerPoints,
  line,
  movingSat,
  pts,
  svg,
  sym,
  text,
} from '../tracking/diagrams.ts';

/** A small satellite body with two solar panels, centred on (x, y). */
const craft = (x: number, y: number): string =>
  `<g class="d-craft"><rect x="${f(x - 6)}" y="${f(y - 5)}" width="12" height="10" rx="2"/>` +
  `<rect x="${f(x - 22)}" y="${f(y - 3)}" width="14" height="6" class="d-panel"/>` +
  `<rect x="${f(x + 8)}" y="${f(y - 3)}" width="14" height="6" class="d-panel"/></g>`;

/** A flat ground line with a few target markers. */
const ground = (y: number): string =>
  `<rect x="0" y="${y}" width="320" height="${200 - y}" class="d-ground"/>` +
  line(0, y, 320, y, 'd-horizon');

function aperture(): string {
  let body = ground(168);
  // Two mirrors: small (left) and large (right), each with its blur spot on the ground.
  const scenes = [
    { x: 86, D: 22, spot: 34, label: 'small mirror' },
    { x: 234, D: 48, spot: 14, label: 'big mirror' },
  ];
  for (const s of scenes) {
    body += `<rect x="${s.x - s.D / 2}" y="36" width="${s.D}" height="8" rx="2" class="d-mirror"/>`;
    body += `<path d="M${s.x - s.D / 2},44L${s.x - s.spot / 2},168L${s.x + s.spot / 2},168L${s.x + s.D / 2},44Z" class="d-wedge-accent"/>`;
    body += `<ellipse cx="${s.x - 5}" cy="168" rx="${s.spot / 2 + 2}" ry="4" class="d-blur"/>`;
    body += `<ellipse cx="${s.x + 5}" cy="168" rx="${s.spot / 2 + 2}" ry="4" class="d-blur"/>`;
    body += dot(s.x - 5, 168, 'd-point', 2.5) + dot(s.x + 5, 168, 'd-point', 2.5);
    body += text(s.x, 28, s.label, 'd-label-small');
    body += text(
      s.x,
      188,
      s.D > 30 ? 'two points: separate' : 'two points: one blur',
      'd-label-small',
    );
  }
  body += sym(160, 108, 'x ≈ 1.22 λh / D');
  return svg(body);
}

function pixel(): string {
  const cx = 160;
  let body = ground(170);
  body += `<rect x="${cx - 30}" y="20" width="60" height="10" class="d-mirror"/>`;
  body += line(cx, 30, cx, 170, 'd-guide');
  // Detector pixels at the focal plane and the ground patch they map to.
  body += `<rect x="${cx - 10}" y="44" width="20" height="6" class="d-pixel"/>`;
  body += `<path d="M${cx - 10},50L${cx - 40},170L${cx + 40},170L${cx + 10},50Z" class="d-wedge-accent"/>`;
  body += `<rect x="${cx - 40}" y="166" width="80" height="8" class="d-pixel"/>`;
  body += sym(cx + 18, 52, 'p', 'start');
  body += sym(cx + 46, 166, 'GSD', 'start');
  body += line(cx - 64, 30, cx - 64, 50, 'd-accent-line');
  body += sym(cx - 70, 44, 'f', 'end');
  body += line(cx - 64, 50, cx - 64, 170, 'd-line');
  body += sym(cx - 70, 116, 'h', 'end');
  body += text(312, 22, 'similar triangles', 'd-label-muted', 'end');
  body += text(312, 36, 'GSD / h = p / f', 'd-label-muted', 'end');
  return svg(body);
}

function offNadir(): string {
  const sx = 80;
  const sy = 34;
  let body = ground(170);
  body += craft(sx, sy);
  body += `<path d="M${sx},${sy + 6}L${sx - 12},170L${sx + 12},170Z" class="d-wedge"/>`;
  body += `<path d="M${sx},${sy + 6}L${sx + 130},170L${sx + 190},170Z" class="d-wedge-accent"/>`;
  body += line(sx, sy, sx, 170, 'd-guide');
  body += arc(sx, sy, 34, -Math.PI / 2, -Math.PI / 2 + 0.78, 'd-arc-accent');
  body += sym(sx + 22, sy + 46, 'θ', 'start');
  body += `<rect x="${sx - 12}" y="166" width="24" height="8" class="d-pixel"/>`;
  body += `<rect x="${sx + 130}" y="166" width="60" height="8" class="d-pixel"/>`;
  body += text(sx, 190, 'nadir: small pixel', 'd-label-small');
  body += text(sx + 160, 190, 'off-nadir: stretched', 'd-label-small');
  return svg(body);
}

function swath(): string {
  const sx = 160;
  const sy = 34;
  let body = ground(150);
  body += `<path d="M${sx},${sy}L${sx - 70},150L${sx + 70},150Z" class="d-wedge-accent"/>`;
  // The strip on the ground, drawn in perspective.
  body += `<path d="M${sx - 70},150L${sx + 70},150L${sx + 110},196L${sx - 110},196Z" class="d-cap-fill"/>`;
  body += craft(sx, sy);
  body += arc(sx, sy, 28, -Math.PI / 2 - 0.55, -Math.PI / 2 + 0.55, 'd-arc-accent');
  body += sym(sx, sy + 44, 'θ<tspan class="d-sub" dy="3">fov</tspan>');
  body += line(sx - 70, 142, sx + 70, 142, 'd-accent-line');
  body += sym(sx, 138, 'W');
  body += text(312, 22, 'satellite flies into the page', 'd-label-muted', 'end');
  return svg(body);
}

function drag(): string {
  const head = id('drag');
  let body = arrowDefs(head);
  // Air particles streaming past a satellite.
  for (let k = 0; k < 26; k++) {
    const y = 30 + ((k * 37) % 140);
    const x0 = (k * 53) % 320;
    // Starts in view (for reduced motion), exits left, re-enters on the right.
    const exit = f((x0 + 20) / 360);
    body += `<circle r="1.8" cx="${x0}" cy="${y}" class="d-air-dot"><animate attributeName="cx" values="${x0};-20;340;${x0}" keyTimes="0;${exit};${exit};1" dur="${(2 + (k % 3) * 0.4).toFixed(1)}s" repeatCount="indefinite"/></circle>`;
  }
  body += craft(110, 100);
  body += `<line x1="96" y1="100" x2="40" y2="100" class="d-accent-line" marker-end="url(#${head})"/>`;
  body += text(40, 90, 'drag', 'd-label', 'start');
  body += `<line x1="128" y1="100" x2="200" y2="100" class="d-line"/>`;
  body += text(204, 104, 'v ≈ 7.7 km/s', 'd-label-small', 'start');
  body += text(16, 22, 'thin air at 300 km still pushes back', 'd-label', 'start');
  return svg(body);
}

function density(): string {
  const x0 = 46;
  const y0 = 176;
  const w = 260;
  const h = 150;
  // Altitude 200-500 km on y, log density on x.
  const Y = (alt: number) => y0 - ((alt - 200) / 300) * h;
  const X = (logRho: number) => x0 + ((logRho + 13) / 4) * w; // 1e-13 .. 1e-9
  const curve = (scale: number) => {
    const out: [number, number][] = [];
    for (let alt = 200; alt <= 500; alt += 10) {
      const rho = scale * 1e-11 * Math.exp(-(alt - 300) / 50);
      out.push([X(Math.log10(rho)), Y(alt)]);
    }
    return out;
  };
  const lo = curve(0.4);
  const hi = curve(2.5);
  let body = line(x0, y0, x0 + w, y0, 'd-axis') + line(x0, y0, x0, y0 - h, 'd-axis');
  body += `<path d="M${pts(lo).replace(/ /g, 'L')}L${pts([...hi].reverse()).replace(/ /g, 'L')}Z" class="d-band"/>`;
  body += `<polyline points="${pts(curve(1))}" class="d-curve"/>`;
  for (const alt of [200, 300, 400, 500])
    body += text(x0 - 4, Y(alt) + 4, `${alt}`, 'd-label-small', 'end');
  body += text(x0 - 4, y0 - h - 8, 'km', 'd-label-small', 'end');
  body += text(x0 + w, y0 + 16, 'denser →', 'd-label-small', 'end');
  body += text(164, Y(420), 'solar max', 'd-label-muted', 'start');
  body += text(x0 + w - 4, y0 - 10, 'solar min', 'd-label-muted', 'end');
  body += sym(x0 + 150, Y(250) - 6, 'ρ', 'start');
  return svg(body);
}

function decay(): string {
  const cx = 200;
  const cy = 104;
  const spiral: [number, number][] = [];
  for (let k = 0; k <= 400; k++) {
    const t = (k / 400) * TAU * 4;
    const r = 78 - 10 * (k / 400) ** 1.6 * 4;
    spiral.push([cx + r * Math.cos(t), cy - r * Math.sin(t)]);
  }
  let body = earth(cx, cy, 34);
  body += `<circle cx="${cx}" cy="${cy}" r="48" class="d-air-ring"/>`;
  body += `<polyline points="${pts(spiral)}" class="d-orbit"/>`;
  body += movingSat(spiral, 10);
  body += text(12, 22, 'without thrust', 'd-label', 'start');
  body += text(12, 36, 'the orbit spirals in', 'd-label', 'start');
  body += text(12, 176, 'thicker air', 'd-label-muted', 'start');
  body += text(12, 190, 'lower down', 'd-label-muted', 'start');
  return svg(body);
}

function sunSync(): string {
  const cx = 160;
  const cy = 104;
  const R = 64;
  let body = `<circle cx="${cx}" cy="${cy}" r="${R}" class="d-orbit-faint"/>`;
  body += `<circle cx="${cx}" cy="${cy}" r="11" class="d-sun"/>`;
  body += text(cx, cy + 26, 'Sun', 'd-label-small');
  // Earth at four seasons, each with its orbit plane (a line) facing the Sun the same way.
  for (let k = 0; k < 4; k++) {
    const t = (k / 4) * TAU + 0.4;
    const ex = cx + R * Math.cos(t);
    const ey = cy - R * Math.sin(t);
    const dir = Math.atan2(cy - ey, cx - ex) + Math.PI / 2;
    body += line(
      ex - 22 * Math.cos(dir),
      ey - 22 * Math.sin(dir),
      ex + 22 * Math.cos(dir),
      ey + 22 * Math.sin(dir),
      'd-accent-line',
    );
    body += earth(ex, ey, 9);
  }
  body += text(16, 22, 'orbit plane keeps the same angle to the Sun', 'd-label', 'start');
  body += text(16, 190, 'same local time on every pass', 'd-label-muted', 'start');
  return svg(body);
}

function trackShift(): string {
  const x0 = 14;
  const y0 = 30;
  const w = 292;
  const h = 140;
  const inc = 97.4 * (Math.PI / 180);
  let body = `<rect x="${x0}" y="${y0}" width="${w}" height="${h}" rx="6" class="d-map"/>`;
  body += line(x0, y0 + h / 2, x0 + w, y0 + h / 2, 'd-axis');
  const shift = 23.7 * (Math.PI / 180);
  for (let lap = 0; lap < 3; lap++) {
    const seg: [number, number][] = [];
    for (let k = 0; k <= 60; k++) {
      const u = -Math.PI / 2 + (k / 60) * Math.PI;
      const lat = Math.asin(Math.sin(inc) * Math.sin(u));
      const lon =
        Math.atan2(Math.cos(inc) * Math.sin(u), Math.cos(u)) - lap * shift - (shift * (k / 60)) / 2;
      seg.push([
        x0 + w / 2 + (lon / Math.PI) * (w / 2) + 60,
        y0 + h / 2 - (lat / (Math.PI / 2)) * (h / 2),
      ]);
    }
    body += `<polyline points="${pts(seg)}" class="${lap ? 'd-track-faint' : 'd-track'}"/>`;
  }
  const y = y0 + h / 2;
  const xA = x0 + w / 2 + 60 + ((Math.PI - Math.PI) / Math.PI) * 0;
  body += `<line x1="${f(xA - 6)}" y1="${y + 14}" x2="${f(xA - 6 - (shift / Math.PI) * (w / 2))}" y2="${y + 14}" class="d-accent-line"/>`;
  body += sym(xA - 6 - (shift / Math.PI) * (w / 4), y + 30, 'Δλ');
  body += text(x0, 22, 'each lap lands further west', 'd-label-muted', 'start');
  return svg(body);
}

function agility(): string {
  const sx = 160;
  const sy = 40;
  const pointing = id('point');
  let body = ground(160);
  body += `<rect x="40" y="156" width="240" height="8" class="d-cap-fill"/>`;
  body +=
    `<g id="${pointing}"><path d="M${sx},${sy}L${sx - 8},160L${sx + 8},160Z" class="d-wedge-accent"/>` +
    `<animateTransform attributeName="transform" type="rotate" values="-32 ${sx} ${sy};32 ${sx} ${sy};-32 ${sx} ${sy}" dur="6s" repeatCount="indefinite"/></g>`;
  body += craft(sx, sy);
  body += line(sx, sy, sx, 160, 'd-guide');
  body += line(40, 176, 280, 176, 'd-accent-line');
  body += sym(160, 192, '2d');
  body += text(16, 22, 'tilting reaches targets either side of the track', 'd-label', 'start');
  return svg(body);
}

function constellation(): string {
  const cx = 160;
  const cy = 104;
  let body = earth(cx, cy, 36);
  const planes = [0, 45, 90, 135];
  planes.forEach((deg, k) => {
    const rot = (deg * Math.PI) / 180;
    const ring: [number, number][] = [];
    for (let j = 0; j <= 72; j++) {
      const t = (j / 72) * TAU;
      const x = 74 * Math.cos(t);
      const y = 26 * Math.sin(t);
      ring.push([
        cx + x * Math.cos(rot) - y * Math.sin(rot),
        cy + x * Math.sin(rot) + y * Math.cos(rot),
      ]);
    }
    body += `<path d="${closedPath(ring)}" class="d-orbit-faint"/>`;
    for (let s = 0; s < 2; s++) {
      const offset = Math.round((s * 36 + k * 9) % 72);
      const shifted = [...ring.slice(offset), ...ring.slice(1, offset + 1)];
      body += movingSat(shifted, 8, 'd-sat', 3);
    }
  });
  body += text(16, 22, '8 satellites, 4 planes', 'd-label', 'start');
  body += text(304, 190, 'one always nearby', 'd-label-muted', 'end');
  return svg(body);
}

function sarRange(): string {
  const sx = 40;
  const sy = 34;
  let body = ground(160);
  body += craft(sx, sy);
  body += `<path d="M${sx},${sy}L170,160L290,160Z" class="d-wedge-accent"/>`;
  // Pulse arcs travelling out along the beam.
  for (let k = 0; k < 3; k++) {
    body +=
      `<circle cx="${sx}" cy="${sy}" r="40" class="d-pulse" clip-path="none"><animate attributeName="r" values="40;250" dur="3s" begin="${k}s" repeatCount="indefinite"/>` +
      `<animate attributeName="opacity" values="0.9;0" dur="3s" begin="${k}s" repeatCount="indefinite"/></circle>`;
  }
  body += dot(214, 160, 'd-point', 3.5) + dot(236, 160, 'd-point', 3.5);
  body += line(214, 176, 236, 176, 'd-accent-line');
  body += sym(225, 192, 'δ<tspan class="d-sub" dy="3">g</tspan>');
  body += arc(214, 160, 26, Math.PI, Math.PI - 0.82, 'd-arc-accent');
  body += sym(178, 150, 'θ<tspan class="d-sub" dy="3">i</tspan>');
  body += text(304, 22, 'looks sideways', 'd-label-muted', 'end');
  return svg(body);
}

function sarStrip(): string {
  const y = 40;
  const target = 160;
  let body = ground(160);
  body += line(10, y, 310, y, 'd-orbit');
  body += `<path d="M70,${y}L${target},160L250,${y}" class="d-wedge"/>`;
  body += dot(target, 160, 'd-point', 4);
  body += line(70, y - 14, 250, y - 14, 'd-accent-line');
  body += text(160, y - 20, 'synthetic aperture: the stretch the target is seen', 'd-label-small');
  const path: [number, number][] = [];
  for (let k = 0; k <= 60; k++) path.push([10 + (300 * k) / 60, y]);
  body += `<line x1="10" y1="${y}" x2="${target}" y2="160" class="d-guide-accent"><animate attributeName="x1" values="${path.map((p) => f(p[0])).join(';')}" dur="6s" repeatCount="indefinite"/></line>`;
  body += movingSat(path, 6);
  body += sym(310, 120, 'δ = L / 2', 'end');
  return svg(body);
}

function sarSpot(): string {
  const y = 40;
  const target = 160;
  let body = ground(160);
  body += line(10, y, 310, y, 'd-orbit');
  body += `<path d="M90,${y}L${target},160L230,${y}" class="d-wedge-accent"/>`;
  body += arc(target, 160, 40, Math.PI / 2 + 0.53, Math.PI / 2 - 0.53, 'd-arc-accent');
  body += sym(target, 108, 'Δθ');
  body += dot(target, 160, 'd-point', 4);
  const path: [number, number][] = [];
  for (let k = 0; k <= 60; k++) path.push([90 + (140 * k) / 60, y]);
  body += `<line x1="90" y1="${y}" x2="${target}" y2="160" class="d-accent-line"><animate attributeName="x1" values="${path.map((p) => f(p[0])).join(';')}" dur="5s" repeatCount="indefinite"/></line>`;
  body += movingSat(path, 5);
  body += text(16, 22, 'beam stays locked on one target', 'd-label', 'start');
  return svg(body);
}

function sigintBeam(): string {
  let body = '';
  // Curved Earth at the bottom, GEO satellite with a large dish at the top.
  body += `<circle cx="160" cy="560" r="400" class="d-earth"/>`;
  body += `<path d="M160,40L100,166L220,166Z" class="d-wedge-accent"/>`;
  body += `<ellipse cx="160" cy="44" rx="30" ry="6" class="d-dish"/>`;
  body += craft(160, 30);
  body += `<ellipse cx="160" cy="166" rx="60" ry="7" class="d-cap-fill"/>`;
  body += line(100, 182, 220, 182, 'd-accent-line');
  body += sym(160, 196, 'F');
  body += text(16, 22, 'GEO, 35,786 km up', 'd-label', 'start');
  body += text(304, 22, 'radio waves blur more', 'd-label-muted', 'end');
  body += text(304, 36, 'than light', 'd-label-muted', 'end');
  return svg(body);
}

function molniya(): string {
  const a = 120;
  const e = 0.72;
  const fx = 70;
  const fy = 100;
  const b = a * Math.sqrt(1 - e * e);
  const steps = keplerPoints(fx, fy, a, e, 0, 24);
  let body = `<ellipse cx="${f(fx - a * e)}" cy="${fy}" rx="${a}" ry="${f(b)}" class="d-orbit" transform="scale(-1 1) translate(${-2 * fx} 0)"/>`;
  body += earth(fx, fy, 16);
  // Mirror the time-step dots so apogee is on the right.
  for (const [x, y] of steps.slice(0, -1)) body += dot(2 * fx - x, y, 'd-point', 2.5);
  body += movingSat(
    keplerPoints(fx, fy, a, e, 0, 96).map(([x, y]) => [2 * fx - x, y]),
    8,
  );
  body += text(fx - 8, fy - 22, 'perigee', 'd-label-small', 'end');
  body += text(fx + a * (1 + e) - 30, fy - b - 6, 'apogee: slow', 'd-label-small');
  body += text(16, 190, 'dots = equal time steps', 'd-label-muted', 'start');
  return svg(body);
}

function geoDrift(): string {
  const cx = 160;
  const cy = 178;
  const R = 104;
  let body = earth(cx, cy, 40);
  body += `<path d="M${cx - R},${cy}A${R},${R} 0 0 1 ${cx + R},${cy}" class="d-orbit"/>`;
  body += `<path d="M${cx - R - 14},${cy}A${R + 14},${R + 14} 0 0 1 ${cx + R + 14},${cy}" class="d-guide-accent"/>`;
  // GEO residents at fixed slots, and the inspector drifting west (left) above them.
  for (const deg of [40, 70, 110, 140]) {
    const t = (deg * Math.PI) / 180;
    body += dot(cx + R * Math.cos(t), cy - R * Math.sin(t), 'd-node', 3.5);
  }
  const drift: [number, number][] = [];
  for (let k = 0; k <= 60; k++) {
    const t = ((30 + (120 * k) / 60) * Math.PI) / 180;
    drift.push([cx + (R + 14) * Math.cos(t), cy - (R + 14) * Math.sin(t)]);
  }
  body += movingSat(drift, 9);
  body += text(16, 22, 'inspector 100 km above the belt', 'd-label', 'start');
  body += text(16, 36, 'drifts west past each slot', 'd-label-muted', 'start');
  body += sym(cx + R + 18, cy - 8, 'Δa', 'start');
  return svg(body);
}

function inspect(): string {
  const tx = 160;
  const ty = 100;
  let body = craft(tx, ty);
  body += text(tx, ty + 22, 'target', 'd-label-small');
  for (const side of [-1, 1]) {
    const ix = tx + side * 118;
    body += craft(ix, ty - 20);
    body += `<path d="M${ix},${ty - 20}L${tx},${ty - 10}L${tx},${ty + 10}Z" class="d-wedge-accent"/>`;
    body += text(ix, ty + 4, side < 0 ? 'west inspector' : 'east inspector', 'd-label-small');
  }
  body += line(tx - 118, ty + 40, tx, ty + 40, 'd-accent-line');
  body += sym(tx - 59, ty + 56, 'd ≈ 63 km');
  body += text(16, 22, 'inspectors watching from both sides', 'd-label', 'start');
  return svg(body);
}

export const RECON_DIAGRAMS: Record<ReconDiagramId, () => string> = {
  aperture,
  pixel,
  'off-nadir': offNadir,
  swath,
  drag,
  density,
  decay,
  'sun-sync': sunSync,
  'track-shift': trackShift,
  agility,
  constellation,
  'sar-range': sarRange,
  'sar-strip': sarStrip,
  'sar-spot': sarSpot,
  'sigint-beam': sigintBeam,
  molniya,
  'geo-drift': geoDrift,
  inspect,
};

/** The primer's picture: the orbits spy satellites use, to scale-ish, around Earth. */
export function orbitsOverview(): string {
  const cx = 88;
  const cy = 118;
  let body = earth(cx, cy, 24);
  const rings = [
    { r: 29, label: 'VLEO · imaging', cls: 'd-orbit' },
    { r: 36, label: 'LEO · imaging, radar', cls: 'd-orbit' },
    { r: 76, label: 'GEO · listening, warning', cls: 'd-orbit' },
  ];
  rings.forEach((o, k) => {
    body += `<circle cx="${cx}" cy="${cy}" r="${o.r}" class="${o.cls}"/>`;
    body += text(316, 40 + k * 14, o.label, 'd-label-small', 'end');
  });
  // A Molniya HEO loop reaching up and to the right.
  const heo = keplerPoints(cx, cy, 56, 0.6, -2.2, 96);
  body += `<path d="${closedPath(heo)}" class="d-track"/>`;
  body += text(316, 82, 'HEO · far-north coverage', 'd-label-small', 'end');
  body += movingSat(heo, 8);
  body += text(316, 22, 'where reconnaissance satellites fly', 'd-label', 'end');
  return svg(body);
}
