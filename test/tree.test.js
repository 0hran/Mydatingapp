import test from "node:test";
import assert from "node:assert/strict";
import { NODES, START, isResult, walk } from "../public/tree.js";

test("every answer points at an existing node", () => {
  for (const [id, n] of Object.entries(NODES)) {
    if (isResult(id)) continue;
    for (const a of n.a) assert.ok(NODES[a.to], `${id} -> ${a.to}`);
  }
});

test("every node is reachable from the start", () => {
  const seen = new Set([START]);
  const queue = [START];
  while (queue.length) {
    const id = queue.shift();
    if (isResult(id)) continue;
    for (const a of NODES[id].a) if (!seen.has(a.to)) { seen.add(a.to); queue.push(a.to); }
  }
  assert.deepEqual(Object.keys(NODES).filter((id) => !seen.has(id)), []);
});

const ans = (o) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, { answer: v }]));

test("modern political map", () => {
  const r = walk(ans({ start: "Istanbul", sovietExists: "No", zaire: "No", serbia: "Two countries", sudans: "Two", crimea: "Yes", colorado: "Colorado" }));
  assert.equal(r.result.range, "2014-21");
});

test("cold war map", () => {
  const r = walk(ans({ start: "Istanbul", sovietExists: "Yes", westAfrica: "No", vietnams: "Two", bangladesh: "Yes" }));
  assert.equal(r.result.range, "1972-75");
});

test("satellite photo", () => {
  const r = walk(ans({ start: "Neither", ottoman: "No", sovietUnion: "No", northKorea: "No", saintTrimble: "No", janMayen: "What?", continents: "Yes", physical: "Yes, that's it", lakeChad: "Yes", aral: "Yes" }));
  assert.equal(r.result.range, "2000s+");
});

test("19th century map", () => {
  const r = walk(ans({ start: "Constantinople", anyExist: "No", hre: "No", unitedStates: "Yes", texas: "Part of the US", russiaJapan: "No", usBorder: "Weird" }));
  assert.equal(r.result.range, "1846-53");
});

test("stops at the first unanswered question", () => {
  const r = walk(ans({ start: "Istanbul" }));
  assert.equal(r.pending, "sovietExists");
  assert.equal(r.path.length, 1);
});
