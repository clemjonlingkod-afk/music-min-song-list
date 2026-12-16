import type { Song, SongWrite } from "./supabase/database.types";

export const seasonFilters = [
  "Advent",
  "Christmas",
  "Lent",
  "Easter",
  "Pentecost",
  "Men's Event",
  "Women's Event",
];

export const songTypes = ["Majestic", "Contemplative", "Exuberant"];

export function normalizeFilter(value: string | null) {
  return (value ?? "").trim().toLocaleLowerCase();
}

export function filterOptions(songs: Song[], field: "assignee" | "tempo") {
  const options = new Map<string, string>();
  for (const song of songs) {
    const value = song[field]?.trim();
    if (value) {
      const key = normalizeFilter(value);
      if (!options.has(key)) options.set(key, value);
    }
  }
  return [...options].sort((a, b) => a[1].localeCompare(b[1]));
}

export function typeFilterOptions(songs: Song[]) {
  const options = new Map(songTypes.map((type) => [normalizeFilter(type), type]));
  for (const song of songs) {
    for (const part of (song.song_type ?? "").split(" | ")) {
      const combined = part.split(/\s*(?:&|\/|,|\band\b)\s*/i).filter(Boolean);
      const isCombination = /[&,/]/.test(part) ||
        (combined.length > 1 && combined.some((type) => songTypes.some((preset) => normalizeFilter(preset) === normalizeFilter(type))));
      for (const item of isCombination ? combined : [part]) {
        const value = item.trim();
        const key = normalizeFilter(value);
        if (key && !options.has(key)) options.set(key, value);
      }
    }
  }
  return [...options].sort((a, b) => a[1].localeCompare(b[1]));
}

export function isResourceUrl(value: string | null) {
  return Boolean(value && /^https?:\/\//i.test(value));
}

export function matchesCatalogFilters(
  song: Song,
  filters: {
    query: string;
    season: string;
    tempo: string;
    type: string;
    resources: "" | "with" | "without";
  },
) {
  const searchable = [
    song.title, song.composer, song.season, song.tempo,
    song.song_type, song.part, song.members,
  ].join(" ").toLocaleLowerCase();
  const hasResources = isResourceUrl(song.lyrics_link) || isResourceUrl(song.source_link);
  return (
    (!filters.query.trim() || searchable.includes(filters.query.trim().toLocaleLowerCase())) &&
    (!filters.season || normalizeFilter(song.season).includes(normalizeFilter(filters.season))) &&
    (!filters.tempo || normalizeFilter(song.tempo) === filters.tempo) &&
    (!filters.type || normalizeFilter(song.song_type).includes(filters.type)) &&
    (!filters.resources || hasResources === (filters.resources === "with"))
  );
}

const detailFields: (keyof SongWrite)[] = [
  "title", "composer", "season", "lyrics_link", "source_link",
  "tempo", "song_type", "part", "assignee", "deadline", "previously_used",
  "comment", "members",
];

export function hasCompleteDetails(song: Song) {
  return detailFields.every((field) => {
    const value = song[field];
    return value !== null && (typeof value !== "string" || value.trim() !== "");
  });
}

export function matchesAdminFilters(
  song: Song,
  filters: {
    title: string;
    assignee: string;
    season: string;
    tempo: string;
    details: "" | "complete" | "incomplete";
  },
) {
  return (
    normalizeFilter(song.title).includes(normalizeFilter(filters.title)) &&
    (!filters.assignee ||
      (filters.assignee === "unassigned"
        ? !normalizeFilter(song.assignee)
        : `assigned:${normalizeFilter(song.assignee)}` === filters.assignee)) &&
    (!filters.season || normalizeFilter(song.season).includes(normalizeFilter(filters.season))) &&
    (!filters.tempo || normalizeFilter(song.tempo) === filters.tempo) &&
    (!filters.details || hasCompleteDetails(song) === (filters.details === "complete"))
  );
}
