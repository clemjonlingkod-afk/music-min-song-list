"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { SupabaseSetupNotice } from "@/components/SupabaseSetupNotice";
import { filterOptions, hasCompleteDetails, isResourceUrl, matchesCatalogFilters, seasonFilters, typeFilterOptions } from "@/lib/song-filters";
import { createClient, isSupabaseConfigured } from "@/lib/supabase/client";
import type { Song } from "@/lib/supabase/database.types";

export default function Home() {
  const [songs, setSongs] = useState<Song[]>([]);
  const [query, setQuery] = useState("");
  const [season, setSeason] = useState("");
  const [tempo, setTempo] = useState("");
  const [type, setType] = useState("");
  const [resources, setResources] = useState<"" | "with" | "without">("");
  const [loading, setLoading] = useState(isSupabaseConfigured());
  const [error, setError] = useState("");

  useEffect(() => {
    if (!isSupabaseConfigured()) {
      return;
    }

    let active = true;
    createClient()
      .from("songs")
      .select("*")
      .order("title", { ascending: true })
      .then(({ data, error: fetchError }) => {
        if (!active) return;
        if (fetchError) setError(fetchError.message);
        else setSongs(data ?? []);
        setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const tempoFilters = useMemo(() => filterOptions(songs, "tempo"), [songs]);
  const typeFilters = useMemo(() => typeFilterOptions(songs), [songs]);
  const completeCount = useMemo(() => songs.filter(hasCompleteDetails).length, [songs]);
  const statsUnavailable = loading || Boolean(error) || !isSupabaseConfigured();

  const filteredSongs = useMemo(
    () => songs.filter((song) => matchesCatalogFilters(song, { query, season, tempo, type, resources })),
    [query, season, tempo, type, resources, songs],
  );

  return (
    <main className="page-shell">
      <header className="topbar">
        <Link className="brand" href="/" aria-label="Lingkod home">
          <Image className="brand-logo" src={`${process.env.NEXT_PUBLIC_BASE_PATH ?? ""}/lingkod-mark.webp`} alt="" width={48} height={48} priority />
          <span>Lingkod</span>
        </Link>
        <Link className="admin-link" href="/admin" target="_blank" rel="noopener noreferrer">
          Admin sign in <span className="sr-only">(opens in a new tab)</span><span aria-hidden="true">↗</span>
        </Link>
      </header>

      <section className="hero">
        <div className="eyebrow"><span className="eyebrow-dot" /> WORSHIP SONG LIBRARY</div>
        <h1 className="sr-only">Lingkod worship song library</h1>
        <p className="hero-copy">
          A shared collection of songs for worship, reflection, and every season.
        </p>
        <div className="hero-stats">
          <div><strong>{statsUnavailable ? "—" : songs.length}</strong><span>SONGS</span></div>
          <div className="stat-divider" />
          <div><strong>{statsUnavailable ? "—" : `${completeCount} / ${songs.length}`}</strong><span>SONGS WITH COMPLETE DETAILS</span></div>
        </div>
        <div className="hero-note" aria-hidden="true">
          <span>“</span>
          <p>Sing to the Lord a new song;<br />sing to the Lord, all the earth.</p>
          <small>PSALM 96:1</small>
        </div>
      </section>

      <section className="catalog-section" aria-labelledby="catalog-heading">
        <div className="section-heading">
          <div>
            <p className="section-kicker">THE COLLECTION</p>
            <h2 id="catalog-heading">Song list <span className="count-pill">{filteredSongs.length}</span></h2>
          </div>
          <p className="section-caption">Browse the library and find what you need.</p>
        </div>

        {!isSupabaseConfigured() ? (
          <SupabaseSetupNotice />
        ) : (
          <>
            <div className="catalog-controls">
              <label className="search-field">
                <span className="search-icon" aria-hidden="true">⌕</span>
                <span className="sr-only">Search songs</span>
                <input
                  type="search"
                  placeholder="Search title, composer, or keyword"
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                />
              </label>
              <label className="filter-select">
                <span className="sr-only">Filter by season</span>
                <select value={season} onChange={(event) => setSeason(event.target.value)}>
                  <option value="">All seasons</option>
                  {seasonFilters.map((item) => <option key={item}>{item}</option>)}
                </select>
              </label>
              <label className="filter-select">
                <span className="sr-only">Filter by tempo</span>
                <select value={tempo} onChange={(event) => setTempo(event.target.value)}>
                  <option value="">All tempos</option>
                  {tempoFilters.map(([value, label]) => (
                    <option key={value} value={value}>{label}</option>
                  ))}
                </select>
              </label>
              <label className="filter-select">
                <span className="sr-only">Filter by type</span>
                <select value={type} onChange={(event) => setType(event.target.value)}>
                  <option value="">All types</option>
                  {typeFilters.map(([value, label]) => (
                    <option key={value} value={value}>{label}</option>
                  ))}
                </select>
              </label>
              <label className="filter-select">
                <span className="sr-only">Filter by resources</span>
                <select value={resources} onChange={(event) => {
                  const value = event.target.value;
                  if (value === "" || value === "with" || value === "without") setResources(value);
                }}>
                  <option value="">All resources</option>
                  <option value="with">With resources</option>
                  <option value="without">Without resources</option>
                </select>
              </label>
            </div>

            {error && <p className="error-banner" role="alert">Couldn’t load songs: {error}</p>}
            <div className="table-wrap">
              <table className="song-table">
                <thead>
                  <tr>
                    <th>SONG</th>
                    <th>SEASON</th>
                    <th>TEMPO</th>
                    <th>TYPE</th>
                    <th>PART</th>
                    <th>RESOURCES</th>
                  </tr>
                </thead>
                <tbody>
                  {loading ? (
                    <tr><td className="table-message" colSpan={6}>Loading songs…</td></tr>
                  ) : filteredSongs.length === 0 ? (
                    <tr><td className="table-message" colSpan={6}>
                      {error ? "The catalog is unavailable right now." : "No songs match your search."}
                    </td></tr>
                  ) : filteredSongs.map((song) => (
                    <tr key={song.id}>
                      <td>
                        <div className="song-title">{song.title}</div>
                        <div className="song-composer">{song.composer || "Composer not listed"}</div>
                      </td>
                      <td><span className="season-text">{song.season || "—"}</span></td>
                      <td>{song.tempo ? <span className={`tempo-tag ${song.tempo.toLowerCase()}`}>{song.tempo}</span> : "—"}</td>
                      <td className="part-cell">{song.song_type || "—"}</td>
                      <td className="part-cell">{song.part || "—"}</td>
                      <td className="resource-cell">
                        {isResourceUrl(song.lyrics_link) && (
                          <a href={song.lyrics_link!} target="_blank" rel="noreferrer">Lyrics ↗</a>
                        )}
                        {isResourceUrl(song.source_link) && (
                          <a href={song.source_link!} target="_blank" rel="noreferrer">Listen ↗</a>
                        )}
                        {!isResourceUrl(song.lyrics_link) && !isResourceUrl(song.source_link) && "—"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="table-footer">
              <span>Showing {filteredSongs.length} of {songs.length} songs</span>
              <span>READ-ONLY CATALOG</span>
            </div>
          </>
        )}
      </section>

      <footer className="site-footer">
        <span>Made for the songs we sing together.</span>
        <span>LINGKOD <span className="footer-dot">•</span> WORSHIP LIBRARY</span>
      </footer>
    </main>
  );
}
