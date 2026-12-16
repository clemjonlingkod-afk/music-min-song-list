export function SupabaseSetupNotice() {
  return (
    <div className="setup-notice" role="status">
      <strong>Supabase setup needed</strong>
      <p>
        Add <code>NEXT_PUBLIC_SUPABASE_URL</code> and{" "}
        <code>NEXT_PUBLIC_SUPABASE_ANON_KEY</code> to <code>.env.local</code>,
        then run the SQL in <code>supabase/migrations</code>.
      </p>
    </div>
  );
}
