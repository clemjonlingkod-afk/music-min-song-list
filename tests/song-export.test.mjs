import assert from "node:assert/strict";
import test from "node:test";
import { songExportRows } from "../src/lib/song-export.ts";
import { matchesAdminFilters } from "../src/lib/song-filters.ts";

const song = {
  id: "one", song_no: 123, title: "=Song", composer: "Composer",
  season: "Advent | Lent", tempo: "Fast", song_type: "Majestic | Exuberant",
  part: "Praise", lyrics_link: "lyrics.pdf", source_link: "https://example.com",
  assignee: "Enzo", deadline: "2025-03-21", previously_used: "No",
  members: "Member", comment: "Notes", created_at: "", updated_at: "",
};
const incomplete = { ...song, id: "two", title: "Incomplete", composer: null, comment: null };
const filters = { title: "", assignee: "", season: "", tempo: "", details: "" };

test("export includes all song details without the removed song number", () => {
  const [headers, row, incompleteRow] = songExportRows([song, incomplete]);
  assert.deepEqual(headers, [
    "Song title", "Composer", "Season / collection", "Tempo", "Type",
    "Part of worship", "Lyrics link / file name", "Audio / video link",
    "Assigned to", "Deadline", "Previously used", "Members", "Comment",
  ]);
  assert.deepEqual(row, [
    "=Song", "Composer", "Advent | Lent", "Fast", "Majestic | Exuberant",
    "Praise", "lyrics.pdf", "https://example.com", "Enzo", "2025-03-21",
    "No", "Member", "Notes",
  ]);
  assert.equal(incompleteRow[1], "");
  assert.equal(incompleteRow[12], "");
});

test("export rows reflect combined admin filters, including completeness", () => {
  const songs = [song, incomplete];
  for (const [details, titles] of [["", ["=Song", "Incomplete"]], ["complete", ["=Song"]], ["incomplete", ["Incomplete"]]]) {
    const filtered = songs.filter((item) => matchesAdminFilters(item, { ...filters, details, assignee: "assigned:enzo" }));
    assert.deepEqual(songExportRows(filtered).slice(1).map((row) => row[0]), titles);
  }
  assert.equal(songExportRows(songs.filter((item) => matchesAdminFilters(item, { ...filters, title: "missing" }))).length, 1);
});
