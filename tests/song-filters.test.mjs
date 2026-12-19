import assert from "node:assert/strict";
import test from "node:test";
import { filterOptions, hasCompleteDetails, matchesAdminFilters, matchesCatalogFilters, typeFilterOptions } from "../src/lib/song-filters.ts";

const song = {
  song_no: 1,
  title: "A Joyful Thanks",
  composer: "Composer",
  season: "Advent / Lent",
  lyrics_link: "lyrics.pdf",
  source_link: "https://example.com",
  tempo: "Fast",
  song_type: "Majestic",
  part: "Praise",
  assignee: "Enzo",
  deadline: "2025-03-21",
  previously_used: "No",
  comment: "Notes",
  members: "Enzo",
};

const filters = { title: "", assignee: "", season: "", tempo: "", details: "" };

test("admin filters combine title, assignee, season and tempo", () => {
  const selected = { ...filters, title: " joyful ", assignee: "assigned:enzo", season: "Lent", tempo: "fast" };
  assert.equal(matchesAdminFilters(song, selected), true);
  assert.equal(matchesAdminFilters(song, { ...selected, assignee: "assigned:other" }), false);
  assert.equal(matchesAdminFilters(song, { ...selected, tempo: "slow" }), false);
  assert.equal(matchesAdminFilters(song, { ...selected, season: "Easter" }), false);
  assert.equal(matchesAdminFilters(song, { ...selected, title: "missing" }), false);
  assert.equal(matchesAdminFilters({ ...song, assignee: null, tempo: null }, filters), true);
});

test("no assignment matches null or blank assignees and combines with other filters", () => {
  const selected = { ...filters, assignee: "unassigned", tempo: "fast" };
  for (const assignee of [null, "", "  "]) {
    assert.equal(matchesAdminFilters({ ...song, assignee }, selected), true);
  }
  assert.equal(matchesAdminFilters(song, selected), false);
  assert.equal(matchesAdminFilters({ ...song, assignee: null, tempo: "Slow" }, selected), false);
  assert.equal(matchesAdminFilters({ ...song, assignee: "unassigned" }, { ...filters, assignee: "assigned:unassigned" }), true);
});

test("complete requires the eight song details, but not assignment or administrative fields", () => {
  const complete = {
    ...song, song_no: null, assignee: null, deadline: null,
    previously_used: null, comment: null, members: null,
  };
  assert.equal(hasCompleteDetails(complete), true);
  for (const field of ["title", "composer", "season", "tempo", "song_type", "part", "lyrics_link", "source_link"]) {
    for (const value of [null, "", "  "]) {
      assert.equal(hasCompleteDetails({ ...complete, [field]: value }), false, field);
    }
  }
  const incomplete = { ...complete, source_link: "  " };
  assert.equal(hasCompleteDetails(incomplete), false);
  assert.equal(matchesAdminFilters(complete, { ...filters, details: "complete" }), true);
  assert.equal(matchesAdminFilters(incomplete, { ...filters, details: "complete" }), false);
  assert.equal(matchesAdminFilters(incomplete, { ...filters, details: "incomplete" }), true);
  assert.equal(matchesAdminFilters(complete, { ...filters, details: "incomplete" }), false);
});

test("filter options omit blanks and combine case and whitespace variants", () => {
  const songs = [song, { ...song, assignee: " ENZO ", tempo: " fast " }, { ...song, assignee: null, tempo: " " }];
  assert.deepEqual(filterOptions(songs, "assignee"), [["enzo", "Enzo"]]);
  assert.deepEqual(filterOptions(songs, "tempo"), [["fast", "Fast"]]);
});

test("catalog filters match types within new and legacy multiple values", () => {
  const selected = { query: "joyful", season: "Lent", tempo: "fast", type: "majestic", resources: "with" };
  assert.equal(matchesCatalogFilters({ ...song, song_type: "Majestic | Exuberant" }, selected), true);
  assert.equal(matchesCatalogFilters({ ...song, song_type: "Majestic & Contemplative" }, selected), true);
  assert.equal(matchesCatalogFilters({ ...song, song_type: "Contemplative" }, selected), false);
  assert.equal(matchesCatalogFilters(song, { ...selected, season: "Easter" }), false);
  assert.equal(matchesCatalogFilters(song, { ...selected, tempo: "slow" }), false);
  assert.equal(matchesCatalogFilters(song, { ...selected, query: "missing" }), false);
});

test("resource filtering follows the links visible in the catalog", () => {
  const selected = { query: "", season: "", tempo: "", type: "", resources: "with" };
  assert.equal(matchesCatalogFilters(song, selected), true);
  assert.equal(matchesCatalogFilters({ ...song, source_link: null, lyrics_link: "https://example.com/lyrics" }, selected), true);
  for (const source_link of [null, "", "  ", "file.mp3", "ftp://example.com"]) {
    const without = { ...song, source_link };
    assert.equal(matchesCatalogFilters(without, selected), false);
    assert.equal(matchesCatalogFilters(without, { ...selected, resources: "without" }), true);
  }
  assert.equal(matchesCatalogFilters(song, { ...selected, resources: "without" }), false);
});

test("type options include presets and custom values without case duplicates", () => {
  const options = typeFilterOptions([
    song,
    { ...song, song_type: "Majestic | Reflective" },
    { ...song, song_type: "Exuberant & Majestic" },
    { ...song, song_type: "Majestic, Exuberant, and Contemplative" },
    { ...song, song_type: "Majestic & Reflective" },
    { ...song, song_type: "Peace and Joy" },
    { ...song, song_type: " reflective " },
    { ...song, song_type: null },
  ]);
  assert.deepEqual(options, [
    ["contemplative", "Contemplative"],
    ["exuberant", "Exuberant"],
    ["majestic", "Majestic"],
    ["peace and joy", "Peace and Joy"],
    ["reflective", "Reflective"],
  ]);
});
