import type { Song, SongWrite } from "./supabase/database.types";

const columns: { label: string; field: keyof SongWrite }[] = [
  { label: "Song title", field: "title" },
  { label: "Composer", field: "composer" },
  { label: "Season / collection", field: "season" },
  { label: "Tempo", field: "tempo" },
  { label: "Type", field: "song_type" },
  { label: "Part of worship", field: "part" },
  { label: "Lyrics link / file name", field: "lyrics_link" },
  { label: "Audio / video link", field: "source_link" },
  { label: "Assigned to", field: "assignee" },
  { label: "Deadline", field: "deadline" },
  { label: "Previously used", field: "previously_used" },
  { label: "Members", field: "members" },
  { label: "Comment", field: "comment" },
];

export function songExportRows(songs: Song[]) {
  return [
    columns.map(({ label }) => label),
    ...songs.map((song) => columns.map(({ field }) => song[field] ?? "")),
  ];
}
