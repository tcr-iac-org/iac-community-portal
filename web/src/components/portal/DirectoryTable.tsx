"use client";

import { useEffect, useState } from "react";
import table from "@/components/ui/table.module.css";
import type { Business } from "@/lib/data/schemas";
import styles from "./portal.module.css";

/** Business listings for one NAICS category, loaded from /api/businesses. */
export function DirectoryTable({ category, scid }: { category: string; scid: string }) {
  const [rows, setRows] = useState<Business[] | null>(null);
  const [error, setError] = useState(false);
  const [zipFilter, setZipFilter] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    const query = new URLSearchParams({ category, scid });
    fetch(`/api/businesses?${query}`, { signal: controller.signal })
      .then((r) => (r.ok ? r.json() : Promise.reject(r.status)))
      .then(setRows)
      .catch((e) => {
        if (!controller.signal.aborted) setError(Boolean(e));
      });
    return () => controller.abort();
  }, [category, scid]);

  if (error) return <p className={styles.empty}>Listings could not be loaded. Please try again.</p>;
  if (!rows) return <p className={styles.empty}>Loading listings…</p>;
  if (!rows.length) return <p className={styles.empty}>No listings found for this category.</p>;

  return (
    <>
      <div className={styles.filter}>
        <label htmlFor="zip-filter">Filter by ZIP:</label>
        <input
          id="zip-filter"
          type="text"
          placeholder="e.g. 56401"
          value={zipFilter}
          onChange={(e) => setZipFilter(e.target.value.trim())}
        />
      </div>
      <table className={table.table}>
        <thead>
          <tr>
            <th>#</th>
            <th>Business</th>
            <th>Address</th>
            <th>ZIP</th>
            <th>Map</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) =>
            zipFilter && !r.zip.includes(zipFilter) ? null : (
              <tr key={`${r.name}-${i}`}>
                <td>{i + 1}</td>
                <td>
                  {r.url ? (
                    <a href={r.url} target="_blank" rel="noreferrer">
                      {r.name}
                    </a>
                  ) : (
                    r.name
                  )}
                </td>
                <td>{r.address}</td>
                <td>{r.zip}</td>
                <td>
                  <a
                    href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(r.address)}`}
                    target="_blank"
                    rel="noreferrer"
                    title="View on Google Maps"
                  >
                    📍
                  </a>
                </td>
              </tr>
            ),
          )}
        </tbody>
      </table>
    </>
  );
}
