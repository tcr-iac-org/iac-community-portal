"use client";

import dynamic from "next/dynamic";
import styles from "@/components/ui/page-status.module.css";

// Leaflet needs `window`, so the maps only ever render in the browser.
const loading = () => (
  <div className={styles.loading} role="status">
    Loading map…
  </div>
);

export const IacMapLoader = dynamic(() => import("./IacMap"), { ssr: false, loading });
export const NeighborhoodMapLoader = dynamic(() => import("./NeighborhoodMap"), {
  ssr: false,
  loading,
});
