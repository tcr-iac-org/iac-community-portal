"use client";

import { useCallback, useEffect, useState } from "react";
import styles from "./gallery.module.css";

export type Photo = { src: string; caption: string };

const cx = (...names: (string | false | undefined)[]) => names.filter(Boolean).join(" ");

/** Single-image slideshow: auto-advances every 5s (paused on hover), arrow keys, dots. */
export function PhotoGallery({ photos, tall = false }: { photos: Photo[]; tall?: boolean }) {
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const step = useCallback(
    (dir: number) => setIndex((i) => (i + dir + photos.length) % photos.length),
    [photos.length],
  );

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowLeft") step(-1);
      if (e.key === "ArrowRight") step(1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [step]);

  useEffect(() => {
    if (paused) return;
    const timer = setInterval(() => step(1), 5000);
    return () => clearInterval(timer);
  }, [paused, step]);

  const photo = photos[index];
  return (
    <div>
      <div
        className={cx(styles.wrap, tall && styles.tall)}
        onMouseEnter={() => setPaused(true)}
        onMouseLeave={() => setPaused(false)}
      >
        {/* eslint-disable-next-line @next/next/no-img-element -- remote placeholder photos */}
        <img className={styles.image} src={photo.src} alt={photo.caption} />
        <div className={styles.counter}>
          {index + 1} of {photos.length}
        </div>
        <div className={styles.caption}>{photo.caption}</div>
        <button
          type="button"
          className={cx(styles.nav, styles.prev)}
          aria-label="Previous photo"
          onClick={() => step(-1)}
        >
          ‹
        </button>
        <button
          type="button"
          className={cx(styles.nav, styles.next)}
          aria-label="Next photo"
          onClick={() => step(1)}
        >
          ›
        </button>
      </div>
      <div className={styles.dots}>
        {photos.map((p, i) => (
          <button
            key={p.src}
            type="button"
            aria-label={`Photo ${i + 1}`}
            className={cx(styles.dot, i === index && styles.dotActive)}
            onClick={() => setIndex(i)}
          />
        ))}
      </div>
    </div>
  );
}
