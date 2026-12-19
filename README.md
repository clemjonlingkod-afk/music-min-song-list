# Lingkod Worship Song Library

A searchable, read-only worship song catalog with an authenticated admin area for creating, updating, and deleting songs. The app uses Supabase for data and authentication; database row-level security is the source of truth for admin permissions.

Visitors can view each song's type and combine search, season, tempo, type, and resource filters. Tempo and custom type options come from the song catalog. A song has resources when its Lyrics or Listen link is an HTTP(S) URL displayed in the catalog; filenames alone do not count.
The catalog banner shows the number of songs with complete details out of all songs, independent of filters.
Admins can also filter their list by song title, assignee, season, tempo, and detail completeness. A song has complete details when its title, composer, season, tempo, type, part of worship, lyrics link or filename, and audio/video link all have values. Blank or whitespace-only values do not count.
The admin **Export to Excel** button downloads the current filtered list as an `.xlsx` file with all song details, including assignment and comments. Choose All, Complete, or Incomplete details using the existing details filter; other active filters apply too.
The assignee filter includes **No assignment** for empty or blank assignments.
In the admin song form, season, type, and part of worship support multiple choices and an **Other** option. Previously saved custom or combined values remain editable under Other. Tempo allows one choice or a custom value.
Adding and editing songs opens a separate admin form page; saving or cancelling returns to the admin list.

## Run locally

1. Install dependencies with `npm install`.
2. Copy `.env.example` to `.env.local` and fill in the Supabase project URL and anon key.
3. Apply `supabase/migrations/20261216000000_create_song_library.sql` in the Supabase SQL Editor.
4. Run `supabase/seed.sql` in the SQL Editor to import the 358 songs from the workbook's **Song list** tab. The import uses stable IDs and can be re-run safely.
5. Start the app with `npm run dev`.

## Deploy to GitHub Pages

Set the repository Actions variables `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` to the project's public Supabase URL and publishable key. These values are included in browser code; never use a secret or service-role key. Under **Settings → Pages**, choose **GitHub Actions** as the source. Pushes to `main` then deploy to `https://clemjonlingkod-afk.github.io/music-min-song-list/`.

## Approve an admin

Create the user's account in **Supabase Dashboard → Authentication → Users**. Copy its user ID, then run this in the SQL Editor:

```sql
insert into public.song_admins (user_id)
values ('USER-UUID-HERE')
on conflict (user_id) do nothing;
```

Admins sign in at `/admin`. The app does not expose a public sign-up page or any client-side admin provisioning. Public visitors can read songs; only authenticated user IDs in `song_admins` can create, update, or delete them. The policies are enforced by Supabase RLS, not just by the UI.
