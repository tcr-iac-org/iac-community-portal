import type { Metadata } from "next";
import { CommunitySearch } from "./CommunitySearch";
import styles from "./find.module.css";

export const metadata: Metadata = { title: "Find Your Community Portal" };

/** Port of the legacy index.html landing page (not linked from the other pages). */
export default function FindPage() {
  return (
    <main className={styles.page}>
      <div className={styles.card}>
        <h1 className={styles.title}>
          Welcome to the
          <br />
          Information Age Community
        </h1>
        <p className={styles.subtitle}>A Strategic Plan for Urban–Rural Revitalization</p>
        <div className={styles.divider} />
        <blockquote className={styles.quote}>
          &ldquo;In the Industrial Age it was economic development because of the demand for
          infrastructure; in the Information Age it is Community Development — because it is quality
          of life.&rdquo;
        </blockquote>
      </div>
      <CommunitySearch />
    </main>
  );
}
