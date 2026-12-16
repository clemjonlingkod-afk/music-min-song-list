"use client";

import { useId, useState, type FormEvent } from "react";
import { formatMultiChoice, parseMultiChoice } from "@/lib/multi-choice";
import { seasonFilters, songTypes } from "@/lib/song-filters";
import type { Song, SongWrite } from "@/lib/supabase/database.types";

const typeDescriptions: Record<string, string> = {
  Majestic: "Expresses awe at God's greatness",
  Contemplative: "Encourages quiet reflection and prayer",
  Exuberant: "Expresses joyful, energetic praise",
};
const worshipParts = ["Gathering", "Praise", "Thanksgiving", "Singing with the Spirit"];
const tempos = ["Fast", "Slow"];

type Props = {
  song: Song | null;
  saving: boolean;
  onCancel: () => void;
  onSave: (song: SongWrite) => Promise<void>;
};

function ChoiceField({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: string[];
  value: string;
  onChange: (value: string) => void;
}) {
  const id = useId();
  const [other, setOther] = useState(Boolean(value && !options.includes(value)));

  return (
    <div className="form-field">
      <label htmlFor={id}>{label}</label>
      <select
        id={id}
        value={other ? "__other__" : value}
        onChange={(event) => {
          const selected = event.target.value;
          setOther(selected === "__other__");
          onChange(selected === "__other__" ? "" : selected);
        }}
      >
        <option value="">Select {label.toLowerCase()}</option>
        {options.map((option) => <option key={option} value={option}>{option}</option>)}
        <option value="__other__">Other</option>
      </select>
      {other && (
        <>
          <label htmlFor={`${id}-other`}>Other {label.toLowerCase()}</label>
          <input id={`${id}-other`} value={value} onChange={(event) => onChange(event.target.value)} />
        </>
      )}
    </div>
  );
}

function MultiChoiceField({
  label,
  options,
  value,
  onChange,
  className = "",
  optionDescriptions,
}: {
  label: string;
  options: string[];
  value: string;
  onChange: (value: string) => void;
  className?: string;
  optionDescriptions?: Record<string, string>;
}) {
  const id = useId();
  const [initial] = useState(() => parseMultiChoice(value, options));
  const [selected, setSelected] = useState(initial.selected);
  const [custom, setCustom] = useState(initial.custom);
  const [other, setOther] = useState(Boolean(initial.custom));

  function updateSelected(next: string[]) {
    setSelected(next);
    onChange(formatMultiChoice(next, other ? custom : ""));
  }

  return (
    <fieldset className={`form-field multi-choice ${className}`}>
      <legend>{label}</legend>
      <details>
        <summary>{value || `Select ${label.toLowerCase()}`}</summary>
        <div className="multi-choice-options">
          {options.map((option) => (
            <label key={option} className="multi-choice-option">
              <input
                type="checkbox"
                checked={selected.includes(option)}
                onChange={(event) => updateSelected(
                  event.target.checked ? [...selected, option] : selected.filter((item) => item !== option),
                )}
              />
              <span>{option}{optionDescriptions?.[option] ? ` — ${optionDescriptions[option]}` : ""}</span>
            </label>
          ))}
          <label className="multi-choice-option">
            <input
              type="checkbox"
              checked={other}
              onChange={(event) => {
                const checked = event.target.checked;
                setOther(checked);
                onChange(formatMultiChoice(selected, checked ? custom : ""));
              }}
            />
            <span>Other</span>
          </label>
          {other && (
            <label className="multi-choice-custom" htmlFor={`${id}-other`}>
              <span>Other {label.toLowerCase()}</span>
              <input
                id={`${id}-other`}
                value={custom}
                onChange={(event) => {
                  setCustom(event.target.value);
                  onChange(formatMultiChoice(selected, event.target.value));
                }}
              />
            </label>
          )}
        </div>
      </details>
    </fieldset>
  );
}

function formValues(song: Song | null): SongWrite {
  return {
    title: song?.title ?? "",
    composer: song?.composer ?? "",
    season: song?.season ?? "",
    lyrics_link: song?.lyrics_link ?? "",
    source_link: song?.source_link ?? "",
    tempo: song?.tempo ?? "",
    song_type: song?.song_type ?? "",
    part: song?.part ?? "",
    assignee: song?.assignee ?? "",
    deadline: song?.deadline ?? null,
    previously_used: song?.previously_used ?? "",
    comment: song?.comment ?? "",
    members: song?.members ?? "",
  };
}

export function SongForm({ song, saving, onCancel, onSave }: Props) {
  const [values, setValues] = useState(formValues(song));

  function update(field: keyof SongWrite, value: string) {
    setValues((current) => ({ ...current, [field]: value }));
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void onSave({
      ...values,
      deadline: values.deadline || null,
      title: values.title.trim(),
    });
  }

  return (
    <form className="song-form" onSubmit={submit}>
      <div className="form-heading">
        <div>
          <p className="section-kicker">{song ? "UPDATE THE LIBRARY" : "GROW THE LIBRARY"}</p>
          <h2>{song ? "Edit song" : "Add a song"}</h2>
        </div>
        <button className="icon-button" type="button" onClick={onCancel} aria-label="Close form">×</button>
      </div>

      <div className="form-grid">
        <label className="form-field span-two">
          <span>Song title <b>*</b></span>
          <input required maxLength={200} value={values.title} onChange={(e) => update("title", e.target.value)} />
        </label>
        <label className="form-field span-two">
          <span>Composer</span>
          <input value={values.composer ?? ""} onChange={(e) => update("composer", e.target.value)} />
        </label>
        <MultiChoiceField
          className="span-two"
          label="Season / collection"
          options={seasonFilters}
          value={values.season ?? ""}
          onChange={(value) => update("season", value)}
        />
        <ChoiceField
          label="Tempo"
          options={tempos}
          value={values.tempo ?? ""}
          onChange={(value) => update("tempo", value)}
        />
        <MultiChoiceField
          label="Type"
          options={songTypes}
          value={values.song_type ?? ""}
          onChange={(value) => update("song_type", value)}
          optionDescriptions={typeDescriptions}
        />
        <MultiChoiceField
          className="span-two"
          label="Part of worship"
          options={worshipParts}
          value={values.part ?? ""}
          onChange={(value) => update("part", value)}
        />
        <label className="form-field">
          <span>Lyrics link / file name</span>
          <textarea rows={2} value={values.lyrics_link ?? ""} onChange={(e) => update("lyrics_link", e.target.value)} />
        </label>
        <label className="form-field">
          <span>Audio / video link</span>
          <textarea rows={2} value={values.source_link ?? ""} onChange={(e) => update("source_link", e.target.value)} />
        </label>
        <label className="form-field">
          <span>Assigned to</span>
          <input value={values.assignee ?? ""} onChange={(e) => update("assignee", e.target.value)} />
        </label>
        <label className="form-field">
          <span>Deadline</span>
          <input type="date" value={values.deadline ?? ""} onChange={(e) => update("deadline", e.target.value)} />
        </label>
        <label className="form-field">
          <span>Previously used</span>
          <input value={values.previously_used ?? ""} onChange={(e) => update("previously_used", e.target.value)} />
        </label>
        <label className="form-field">
          <span>Members</span>
          <input value={values.members ?? ""} onChange={(e) => update("members", e.target.value)} />
        </label>
        <label className="form-field span-two">
          <span>Comment</span>
          <textarea rows={3} value={values.comment ?? ""} onChange={(e) => update("comment", e.target.value)} />
        </label>
      </div>
      <div className="form-actions">
        <button className="button button-quiet" type="button" onClick={onCancel}>Cancel</button>
        <button className="button button-dark" type="submit" disabled={saving}>
          {saving ? "Saving…" : song ? "Save changes" : "Add song"}
        </button>
      </div>
    </form>
  );
}
