"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import { SongForm } from "@/components/SongForm";
import { SupabaseSetupNotice } from "@/components/SupabaseSetupNotice";
import { songExportRows } from "@/lib/song-export";
import { filterOptions, matchesAdminFilters, seasonFilters } from "@/lib/song-filters";
import { createClient, isSupabaseConfigured } from "@/lib/supabase/client";
import type { Song, SongWrite } from "@/lib/supabase/database.types";

export function AdminScreen({ view }: { view: "list" | "form" }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const songId = view === "form" ? searchParams.get("id") : null;
  const [songs, setSongs] = useState<Song[]>([]);
  const [title, setTitle] = useState("");
  const [assignee, setAssignee] = useState("");
  const [season, setSeason] = useState("");
  const [tempo, setTempo] = useState("");
  const [details, setDetails] = useState<"" | "complete" | "incomplete">("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [userEmail, setUserEmail] = useState("");
  const [isAdmin, setIsAdmin] = useState(false);
  const [authReady, setAuthReady] = useState(!isSupabaseConfigured());
  const [busy, setBusy] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const editingSong = songId === null ? null : songs.find((song) => song.id === songId) ?? null;
  const saved = searchParams.get("saved");
  const savedNotice = saved === "added" ? "Song added." : saved === "updated" ? "Song updated." : "";

  const assigneeOptions = useMemo(() => filterOptions(songs, "assignee"), [songs]);
  const tempoOptions = useMemo(() => filterOptions(songs, "tempo"), [songs]);
  const filteredSongs = useMemo(
    () => songs.filter((song) => matchesAdminFilters(song, { title, assignee, season, tempo, details })),
    [songs, title, assignee, season, tempo, details],
  );

  const loadAdminData = useCallback(async () => {
    const supabase = createClient();
    const { data: adminResult, error: adminError } = await supabase.rpc("is_song_admin", {});
    if (adminError) throw adminError;
    setIsAdmin(adminResult);
    if (!adminResult) {
      setSongs([]);
      return;
    }
    const { data, error: songsError } = await supabase
      .from("songs")
      .select("*")
      .order("title", { ascending: true });
    if (songsError) throw songsError;
    setSongs(data ?? []);
  }, []);

  useEffect(() => {
    if (!isSupabaseConfigured()) {
      return;
    }

    const supabase = createClient();
    let active = true;

    const updateSession = async (sessionEmail: string | undefined) => {
      if (!active) return;
      setUserEmail(sessionEmail ?? "");
      if (!sessionEmail) {
        setIsAdmin(false);
        setSongs([]);
        setAuthReady(true);
        return;
      }
      try {
        await loadAdminData();
        if (active) setError("");
      } catch (loadError) {
        if (active) setError(loadError instanceof Error ? loadError.message : "Could not load admin data.");
      } finally {
        if (active) setAuthReady(true);
      }
    };

    void supabase.auth.getSession().then(({ data, error: sessionError }) => {
      if (sessionError) setError(sessionError.message);
      void updateSession(data.session?.user.email);
    });

    const { data: authListener } = supabase.auth.onAuthStateChange((_event, session) => {
      window.setTimeout(() => void updateSession(session?.user.email), 0);
    });

    return () => {
      active = false;
      authListener.subscription.unsubscribe();
    };
  }, [loadAdminData]);

  async function signIn(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    setNotice("");
    const { error: signInError } = await createClient().auth.signInWithPassword({ email, password });
    if (signInError) setError(signInError.message);
    setPassword("");
    setBusy(false);
  }

  async function signOut() {
    setError("");
    const { error: signOutError } = await createClient().auth.signOut();
    if (signOutError) setError(signOutError.message);
  }

  async function exportSongs() {
    setExporting(true);
    setError("");
    setNotice("");
    try {
      const { default: writeExcelFile } = await import("write-excel-file/universal-single-thread");
      const blob = await writeExcelFile(songExportRows(filteredSongs), { sheet: "Songs" }).toBlob();
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = "lingkod-song-list.xlsx";
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 60_000);
    } catch (exportError) {
      setError(exportError instanceof Error ? `Could not export songs: ${exportError.message}` : "Could not export songs.");
    } finally {
      setExporting(false);
    }
  }

  async function saveSong(values: SongWrite) {
    setBusy(true);
    setError("");
    setNotice("");
    const supabase = createClient();
    const result = songId !== null
      ? await supabase.from("songs").update(values).eq("id", songId)
      : await supabase.from("songs").insert(values);
    if (result.error) {
      setError(result.error.message);
    } else {
      router.push(songId !== null ? "/admin?saved=updated" : "/admin?saved=added");
    }
    setBusy(false);
  }

  async function deleteSong(song: Song) {
    if (!window.confirm(`Delete “${song.title}” from the song list? This cannot be undone.`)) return;
    setBusy(true);
    setError("");
    setNotice("");
    const { error: deleteError } = await createClient().from("songs").delete().eq("id", song.id);
    if (deleteError) {
      setError(deleteError.message);
    } else {
      setNotice("Song deleted.");
      try {
        await loadAdminData();
      } catch (loadError) {
        setError(loadError instanceof Error ? loadError.message : "Deleted, but the list could not be refreshed.");
      }
    }
    setBusy(false);
  }

  return (
    <main className="admin-shell">
      <header className="topbar">
        <Link className="brand" href="/" aria-label="Lingkod home"><Image className="brand-logo" src={`${process.env.NEXT_PUBLIC_BASE_PATH ?? ""}/lingkod-mark.webp`} alt="" width={48} height={48} priority /><span>Lingkod</span></Link>
        <Link className="admin-link" href={view === "form" ? "/admin" : "/"}>← Back to {view === "form" ? "admin list" : "song list"}</Link>
      </header>
      <section className="admin-content">
        {!isSupabaseConfigured() ? (
          <SupabaseSetupNotice />
        ) : !authReady ? (
          <div className="admin-loading">Checking admin access…</div>
        ) : !userEmail ? (
          <div className="login-card">
            <p className="section-kicker">RESTRICTED AREA</p>
            <h1>Admin sign in</h1>
            <p className="login-copy">Sign in with an approved account to manage the song library.</p>
            {error && <p className="error-banner" role="alert">{error}</p>}
            <form className="login-form" onSubmit={signIn}>
              <label className="form-field">
                <span>Email</span>
                <input type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
              </label>
              <label className="form-field">
                <span>Password</span>
                <input type="password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} />
              </label>
              <button className="button button-dark button-wide" disabled={busy}>{busy ? "Signing in…" : "Sign in"}</button>
            </form>
            <p className="login-footnote">Admin accounts are created and approved in Supabase.</p>
          </div>
        ) : !isAdmin ? (
          <div className="login-card">
            <p className="section-kicker">ACCESS NOT GRANTED</p>
            <h1>Not an admin account</h1>
            <p className="login-copy">Signed in as {userEmail}, but this account is not approved to edit songs.</p>
            {error && <p className="error-banner" role="alert">{error}</p>}
            <button className="button button-dark" onClick={signOut}>Sign out</button>
          </div>
        ) : view === "form" ? (
          <>
            <div className="admin-heading">
              <div>
                <p className="section-kicker">SONG LIBRARY</p>
                <h1>{songId !== null ? "Edit song" : "Add song"}</h1>
                <p className="login-copy">Signed in as {userEmail}. Changes are saved to Supabase.</p>
              </div>
              <div className="admin-heading-actions">
                <Link className="button button-quiet" href="/admin">← Back to admin list</Link>
                <button className="button button-quiet" onClick={signOut}>Sign out</button>
              </div>
            </div>
            {error && <p className="error-banner" role="alert">{error}</p>}
            {songId !== null && !editingSong ? (
              !error && <p className="error-banner" role="alert">Song not found. Return to the admin list and try again.</p>
            ) : (
              <SongForm
                key={editingSong?.id ?? "new-song"}
                song={editingSong}
                saving={busy}
                onCancel={() => router.push("/admin")}
                onSave={saveSong}
              />
            )}
          </>
        ) : (
          <>
            <div className="admin-heading">
              <div>
                <p className="section-kicker">SONG LIBRARY</p>
                <h1>Manage songs</h1>
                <p className="login-copy">Signed in as {userEmail}. Changes are saved to Supabase.</p>
              </div>
              <div className="admin-heading-actions">
                <button className="button button-quiet" onClick={signOut}>Sign out</button>
                <button className="button button-quiet" disabled={busy || exporting || filteredSongs.length === 0} onClick={() => void exportSongs()}>
                  {exporting ? "Exporting…" : "Export to Excel"}
                </button>
                <Link className="button button-dark" href="/admin/form">＋ Add song</Link>
              </div>
            </div>
            {error && <p className="error-banner" role="alert">{error}</p>}
            {(notice || savedNotice) && <p className="success-banner" role="status">{notice || savedNotice}</p>}
            <div className="admin-table-heading">
              <h2>All songs <span className="count-pill">{filteredSongs.length}</span></h2>
              <span>CREATE · UPDATE · DELETE</span>
            </div>
            <div className="catalog-controls">
              <label className="search-field">
                <span className="search-icon" aria-hidden="true">⌕</span>
                <span className="sr-only">Search song title</span>
                <input type="search" placeholder="Search song title" value={title} onChange={(event) => setTitle(event.target.value)} />
              </label>
              <label className="filter-select">
                <span className="sr-only">Filter by assigned member</span>
                <select value={assignee} onChange={(event) => setAssignee(event.target.value)}>
                  <option value="">All assignees</option>
                  <option value="unassigned">No assignment</option>
                  {assignee.startsWith("assigned:") && !assigneeOptions.some(([value]) => `assigned:${value}` === assignee) && <option value={assignee}>{assignee.slice("assigned:".length)}</option>}
                  {assigneeOptions.map(([value, label]) => <option key={value} value={`assigned:${value}`}>{label}</option>)}
                </select>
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
                  {tempo && !tempoOptions.some(([value]) => value === tempo) && <option value={tempo}>{tempo}</option>}
                  {tempoOptions.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
                </select>
              </label>
              <label className="filter-select">
                <span className="sr-only">Filter by detail completeness</span>
                <select
                  value={details}
                  onChange={(event) => {
                    const value = event.target.value;
                    if (value === "" || value === "complete" || value === "incomplete") setDetails(value);
                  }}
                >
                  <option value="">All details</option>
                  <option value="complete">Complete details</option>
                  <option value="incomplete">Incomplete details</option>
                </select>
              </label>
            </div>
            <div className="table-wrap admin-table-wrap">
              <table className="song-table admin-table">
                <thead><tr><th>SONG</th><th>SEASON</th><th>TEMPO</th><th>ASSIGNED TO</th><th>DEADLINE</th><th>ACTIONS</th></tr></thead>
                <tbody>
                  {filteredSongs.map((song) => (
                    <tr key={song.id}>
                      <td><div className="song-title">{song.title}</div><div className="song-composer">{song.composer || "Composer not listed"}</div></td>
                      <td>{song.season || "—"}</td>
                      <td>{song.tempo || "—"}</td>
                      <td>{song.assignee || "—"}</td>
                      <td>{song.deadline || "—"}</td>
                      <td className="admin-row-actions">
                        <Link className="text-button" href={`/admin/form?id=${encodeURIComponent(song.id)}`}>Edit</Link>
                        <button className="text-button danger-text" disabled={busy} onClick={() => void deleteSong(song)}>Delete</button>
                      </td>
                    </tr>
                  ))}
                  {filteredSongs.length === 0 && <tr><td className="table-message" colSpan={6}>{songs.length === 0 ? "No songs yet. Add the first one above." : "No songs match your filters."}</td></tr>}
                </tbody>
              </table>
            </div>
          </>
        )}
      </section>
    </main>
  );
}
