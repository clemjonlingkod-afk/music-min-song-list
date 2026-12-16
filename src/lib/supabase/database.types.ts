export type Song = {
  id: string;
  song_no: number | null;
  title: string;
  composer: string | null;
  season: string | null;
  lyrics_link: string | null;
  source_link: string | null;
  tempo: string | null;
  song_type: string | null;
  part: string | null;
  assignee: string | null;
  deadline: string | null;
  previously_used: string | null;
  comment: string | null;
  members: string | null;
  created_at: string;
  updated_at: string;
};

export type SongWrite = Omit<Song, "id" | "song_no" | "created_at" | "updated_at">;

export type Database = {
  public: {
    Tables: {
      songs: {
        Row: Song;
        Insert: SongWrite & {
          id?: string;
          song_no?: number | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: Partial<SongWrite> & {
          song_no?: number | null;
          updated_at?: string;
        };
        Relationships: [];
      };
      song_admins: {
        Row: { user_id: string; created_at: string };
        Insert: { user_id: string; created_at?: string };
        Update: never;
        Relationships: [];
      };
    };
    Views: Record<string, never>;
    Functions: {
      is_song_admin: {
        Args: Record<string, never>;
        Returns: boolean;
      };
    };
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
};
