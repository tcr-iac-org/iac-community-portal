"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { portalHref } from "@/lib/routes";
import type { CitySuggestion } from "@/lib/search";
import styles from "./find.module.css";

type Suggestion = CitySuggestion & { hasPortal: boolean };

/** City/ZIP search with suggestion pills, backed by /api/cities/suggest. */
export function CommunitySearch() {
  const [query, setQuery] = useState("");
  const [suggestions, setSuggestions] = useState<Suggestion[]>([]);
  const [selected, setSelected] = useState<Suggestion | null>(null);

  useEffect(() => {
    const q = query.trim();
    if (selected || q.length < 2) return;
    const controller = new AbortController();
    const timer = setTimeout(() => {
      fetch(`/api/cities/suggest?q=${encodeURIComponent(q)}`, { signal: controller.signal })
        .then((r) => r.json())
        .then(setSuggestions)
        .catch(() => {});
    }, 150);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [query, selected]);

  const select = (s: Suggestion) => {
    setSelected(s);
    setQuery(`${s.city}, ${s.state} ${s.zip}`);
    setSuggestions([]);
  };

  const q = query.trim();
  const showNotFound = !selected && q.length >= 3 && suggestions.length === 0;

  return (
    <div className={styles.searchCard}>
      <p className={styles.heading}>Find your community portal</p>
      <div className={styles.row}>
        <input
          className={styles.input}
          type="text"
          value={query}
          placeholder="Type a city or zip code…"
          aria-label="City or ZIP code"
          autoComplete="off"
          spellCheck={false}
          onChange={(e) => {
            setSelected(null);
            setQuery(e.target.value);
            if (e.target.value.trim().length < 2) setSuggestions([]);
          }}
          onKeyDown={(e) => e.key === "Enter" && suggestions.length === 1 && select(suggestions[0])}
        />
        {selected?.hasPortal && selected.scid ? (
          <Link className={styles.launch} href={portalHref(selected.scid, selected.zip)}>
            Launch Portal →
          </Link>
        ) : (
          <span
            className={`${styles.launch} ${selected ? styles.launchDisabled : ""}`}
            aria-disabled="true"
            title={selected ? "Portal not yet available for this community" : undefined}
          >
            Launch Portal →
          </span>
        )}
      </div>

      {suggestions.length > 0 && (
        <div className={styles.suggestions}>
          {suggestions.map((s) => (
            <button
              key={`${s.zip}-${s.city}`}
              type="button"
              className={`${styles.pill} ${s.scid ? "" : styles.pillInactive}`}
              onClick={() => select(s)}
            >
              {s.city}, {s.state} {s.zip}
              {s.scid ? "" : " ⏳"}
            </button>
          ))}
        </div>
      )}

      {selected && (
        <>
          <div className={styles.result}>
            <div className={styles.badge}>SCID — {selected.scid ?? "inactive"}</div>
            <div>
              <h3>{selected.city}</h3>
              <p>
                {selected.state} · ZIP {selected.zip}
              </p>
            </div>
          </div>
          {!selected.hasPortal && (
            <div className={styles.notice}>
              ⏳ <strong>IAC portal not yet active</strong> for this community — we are working on
              it!
            </div>
          )}
        </>
      )}

      {showNotFound && (
        <div className={styles.notFound}>
          <strong>No portal found for &ldquo;{q}&rdquo;</strong>
          Try a different city name or zip code.
        </div>
      )}
    </div>
  );
}
