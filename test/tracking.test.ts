import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseEquation, parseExpression } from '../src/lib/parser.ts';
import { evaluate } from '../src/lib/evaluate.ts';
import { fromLatex, toLatex } from '../src/lib/editor/latex.ts';
import { LANGUAGES } from '../src/lib/generators/index.ts';
import { foldScientific, walk } from '../src/lib/generators/shared.ts';
import { formatInput } from '../src/lib/notebook/model.ts';
import { TRACKING, TRACKING_ENTRIES, TRACKING_SOURCES } from '../src/lib/tracking/data.ts';
import { DIAGRAMS, elementsDiagram } from '../src/lib/tracking/diagrams.ts';
import { GLOSSARY, GLOSSARY_GROUPS, RECON_GLOSSARY_GROUPS } from '../src/lib/tracking/glossary.ts';

const close = (actual: number, expected: number, tol: number) =>
  Math.abs(actual - expected) <= tol * Math.max(Math.abs(expected), Number.MIN_VALUE);

test('tracking ids are unique, stages are non-empty, every diagram exists', () => {
  const ids = TRACKING_ENTRIES.map((e) => e.id);
  assert.equal(new Set(ids).size, ids.length);
  assert.equal(new Set(TRACKING.map((s) => s.id)).size, TRACKING.length);
  for (const stage of TRACKING) assert.ok(stage.entries.length > 0, stage.id);
  for (const entry of TRACKING_ENTRIES) {
    assert.equal(typeof DIAGRAMS[entry.diagram], 'function', `${entry.id}: ${entry.diagram}`);
    const svg = DIAGRAMS[entry.diagram]();
    assert.match(svg, /^<svg [^>]*viewBox=/, `${entry.diagram} is an SVG`);
    assert.match(svg, /<\/svg>$/);
  }
  for (const s of TRACKING_SOURCES) assert.match(s.url, /^https:\/\//);
});

for (const entry of TRACKING_ENTRIES) {
  test(`tracking: ${entry.title}`, () => {
    const def = parseEquation(entry.src);
    assert.equal(def.kind, 'function', 'declares its parameters');
    assert.deepEqual(def.warnings, []);
    assert.deepEqual(Object.keys(entry.vars), def.params, 'vars match the parameters');
    assert.deepEqual(Object.keys(entry.example), def.params, 'example matches the parameters');

    const imported = fromLatex(entry.src);
    assert.ok(imported.ok, 'loads in the visual editor');
    const roundTrip = parseEquation(toLatex(imported.root));
    assert.equal(roundTrip.name, def.name, 'editor keeps the name');
    assert.deepEqual(roundTrip.params, def.params, 'editor keeps the parameters');

    const tol = entry.tol ?? 1e-3;
    const result = evaluate(def.body, entry.example);
    assert.ok(close(result, entry.expect, tol), `got ${result}, expected ${entry.expect}`);
    assert.ok(close(evaluate(roundTrip.body, entry.example), entry.expect, tol), 'round trip');

    for (const [name, value] of Object.entries(entry.example)) {
      const back = evaluate(parseExpression(formatInput(value)), {});
      assert.ok(close(back, value, 1e-9), `${name}: ${formatInput(value)} -> ${back}`);
    }

    for (const [key, lang] of Object.entries(LANGUAGES)) {
      assert.ok(String(lang.generate(def)).length > 0, `generates ${key}`);
    }

    for (const [name, c] of Object.entries(entry.constants ?? {})) {
      const literals: number[] = [];
      walk(foldScientific(def.body), (n) => {
        if (n.type === 'num') literals.push(n.value);
      });
      assert.ok(
        literals.some((v) => Math.abs(v - c.value) <= 1e-9 * Math.abs(c.value)),
        `${name} = ${c.value} is a literal in the formula`,
      );
      assert.ok(!def.params.includes(name), `${name} clashes with a parameter`);
    }
  });
}

test("the series solution satisfies Kepler's equation for near-circular orbits", () => {
  const series = parseEquation(TRACKING_ENTRIES.find((e) => e.id === 'kepler-equation')!.src);
  for (const ecc of [0, 0.001, 0.01, 0.05]) {
    for (let M = 0; M < 2 * Math.PI; M += 0.25) {
      const E = evaluate(series.body, { M, ecc });
      assert.ok(Math.abs(E - ecc * Math.sin(E) - M) < 1e-5, `e=${ecc} M=${M}`);
    }
  }
});

test('glossary: every term is grouped once, explained, and every card term exists', () => {
  for (const groups of [GLOSSARY_GROUPS, RECON_GLOSSARY_GROUPS]) {
    const grouped = groups.flatMap((g) => g.terms);
    assert.equal(new Set(grouped).size, grouped.length, 'no term in two groups of one page');
    for (const id of grouped) assert.ok(id in GLOSSARY, `grouped term ${id} exists`);
  }
  const shown = new Set([GLOSSARY_GROUPS, RECON_GLOSSARY_GROUPS].flat().flatMap((g) => g.terms));
  assert.deepEqual([...shown].sort(), Object.keys(GLOSSARY).sort(), 'every term is on a page');
  for (const [id, t] of Object.entries(GLOSSARY)) {
    assert.ok(t.term.trim() && t.plain.trim().length > 20, `${id} has an explanation`);
  }
  for (const entry of TRACKING_ENTRIES) {
    assert.ok(entry.terms.length >= 2, `${entry.id} explains its terms`);
    assert.equal(new Set(entry.terms).size, entry.terms.length, `${entry.id}: no duplicate terms`);
    for (const id of entry.terms) assert.ok(id in GLOSSARY, `${entry.id}: unknown term ${id}`);
  }
  assert.match(elementsDiagram(), /^<svg [^>]*viewBox=.*<\/svg>$/s);
});
