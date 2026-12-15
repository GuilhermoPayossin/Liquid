import { test } from "node:test";
import assert from "node:assert/strict";
import { drinks, boxLine, addLine, price, total } from "../src/store.ts";
import { blend, sanitize, base } from "../src/art.ts";
test("Pack volume pricing in cents", () =>
  assert.deepEqual(
    drinks[0].variants.map((v) => price(drinks[0], v)),
    [350, 1800, 3300],
  ));
test("Bad packs cannot enter the bag", () => {
  for (const ids of [[0], [0, 1, 2, 3, 4, 5], [0, 0, 0, 0, 0, -1]])
    assert.throws(() => boxLine(ids, 6));
  assert.throws(() => boxLine([0, 1], 2));
});
test("Boxes group by contents, independent of order", () => {
  const a = boxLine([0, 1, 2, 3, 4, 0], 6),
    b = boxLine([4, 3, 2, 1, 0, 0], 6);
  const next = addLine([a], b);
  assert.equal(next.length, 1);
  assert.equal(total(next), 3600);
  assert.equal(a.qty, 1);
  assert.equal(total(addLine(next, boxLine(Array(12).fill(4), 12))), 6900);
});
test("Quantity capped", () => {
  const a = boxLine(Array(6).fill(2), 6);
  assert.equal(addLine([{ ...a, qty: 99 }], a)[0].qty, 99);
});
test("Unsupported shared settings are ignored", () => {
  const safe = sanitize({
    ink: "url(https://example.com)",
    light: "nonexistent",
    ratio: 150,
    tilt: -501,
    evil: true,
  });
  assert.deepEqual(safe, { ...base, ratio: 100, tilt: -180 });
});
test("Pigment and screen blend produce different midpoint", () => {
  const d = { ...base, color: "#002aff", mix: "#ffdf00", ratio: 50 };
  assert.equal(blend(d).toLowerCase(), "#3e9548");
  assert.equal(blend({ ...d, mode: "RGB" }), "#808580");
  assert.equal(blend({ ...d, ratio: 0 }), d.color);
  assert.equal(blend({ ...d, ratio: 100 }), d.mix);
});
