import assert from "node:assert/strict";
import test from "node:test";
import { formatMultiChoice, parseMultiChoice } from "../src/lib/multi-choice.ts";

const options = ["Majestic", "Contemplative", "Exuberant"];

test("multiple selections and Other round-trip without descriptions", () => {
  const saved = formatMultiChoice(["Majestic", "Exuberant"], "Reflective | solemn");
  assert.equal(saved, "Majestic | Exuberant | Reflective | solemn");
  assert.deepEqual(parseMultiChoice(saved, options), {
    selected: ["Majestic", "Exuberant"],
    custom: "Reflective | solemn",
  });
});

test("existing combined or unknown values remain intact as Other", () => {
  for (const value of ["Majestic & Contemplative", "Fast, slow", "Unknown | custom"]) {
    const parsed = parseMultiChoice(value, options);
    assert.deepEqual(parsed, { selected: [], custom: value });
    assert.equal(formatMultiChoice(parsed.selected, parsed.custom), value);
  }
});

test("blank and single values remain compatible", () => {
  assert.deepEqual(parseMultiChoice("", options), { selected: [], custom: "" });
  assert.deepEqual(parseMultiChoice("Majestic", options), { selected: ["Majestic"], custom: "" });
  assert.equal(formatMultiChoice(["Majestic"], ""), "Majestic");
  assert.equal(formatMultiChoice([], ""), "");
});
