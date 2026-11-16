"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Button } from "./Button";
import styles from "./video.module.css";

type YTPlayer = { destroy(): void; setVolume(v: number): void };
type YTNamespace = {
  Player: new (
    el: HTMLElement,
    opts: {
      videoId: string;
      width: string;
      height: string;
      playerVars: Record<string, number>;
      events: {
        onReady?: (e: { target: YTPlayer }) => void;
        onStateChange?: (e: { data: number }) => void;
      };
    },
  ) => YTPlayer;
  PlayerState: { ENDED: number };
};

declare global {
  interface Window {
    YT?: YTNamespace;
    onYouTubeIframeAPIReady?: () => void;
  }
}

let apiLoading: Promise<YTNamespace> | undefined;
function loadYouTubeApi(): Promise<YTNamespace> {
  apiLoading ??= new Promise((resolve) => {
    if (window.YT?.Player) return resolve(window.YT);
    window.onYouTubeIframeAPIReady = () => resolve(window.YT!);
    const tag = document.createElement("script");
    tag.src = "https://www.youtube.com/iframe_api";
    document.head.appendChild(tag);
  });
  return apiLoading;
}

/**
 * "Check us out!" video thumbnail. Opens a full-screen YouTube player that
 * closes itself when the video ends.
 */
export function VideoThumbnail({
  videoId,
  label = "Play IAC video",
  volume = 40,
  className,
}: {
  videoId: string;
  label?: string;
  volume?: number;
  className?: string;
}) {
  const [open, setOpen] = useState(false);
  const playerEl = useRef<HTMLDivElement>(null);
  const close = useCallback(() => setOpen(false), []);

  useEffect(() => {
    const container = playerEl.current;
    if (!open || !container) return;
    let player: YTPlayer | undefined;
    let cancelled = false;
    const host = document.createElement("div");
    container.appendChild(host);
    loadYouTubeApi().then((YT) => {
      if (cancelled) return;
      player = new YT.Player(host, {
        videoId,
        width: "100%",
        height: "100%",
        playerVars: { autoplay: 1, rel: 0, modestbranding: 1 },
        events: {
          onReady: (e) => e.target.setVolume(volume),
          onStateChange: (e) => {
            if (e.data === YT.PlayerState.ENDED) close();
          },
        },
      });
    });
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && close();
    window.addEventListener("keydown", onKey);
    return () => {
      cancelled = true;
      window.removeEventListener("keydown", onKey);
      player?.destroy();
      container.replaceChildren();
    };
  }, [open, videoId, volume, close]);

  return (
    <div className={[styles.thumbWrap, className].filter(Boolean).join(" ")}>
      <button
        type="button"
        className={styles.thumb}
        aria-label={label}
        onClick={() => setOpen(true)}
      >
        {/* eslint-disable-next-line @next/next/no-img-element -- remote YouTube poster */}
        <img
          className={styles.poster}
          src={`https://img.youtube.com/vi/${videoId}/hqdefault.jpg`}
          alt=""
        />
        <span className={styles.play}>▶</span>
      </button>
      <p className={styles.caption}>Check us out!</p>
      {open && (
        <div className={styles.modal} role="dialog" aria-modal="true" aria-label="Video">
          <div className={styles.backdrop} onClick={close} />
          <div className={styles.container}>
            <div className={styles.toolbar}>
              <Button variant="primary" onClick={close}>
                ← Back to Menu
              </Button>
            </div>
            <div ref={playerEl} className={styles.player} />
          </div>
        </div>
      )}
    </div>
  );
}
