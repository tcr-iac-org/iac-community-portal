import { withUrlData } from "@/components/ui/PageLoading";
import type { Metadata } from "next";
import Link from "next/link";
import styles from "./lens.module.css";

export const metadata: Metadata = { title: "Go to Your Lens" };

/**
 * "Go straight to your Lens": a ZIP or "City, ST" jumps to that community's
 * portal. The form submits to /lens/go, which redirects; it sends people back
 * here with ?missing=1 when nothing matches.
 */
async function LensPage({ searchParams }: PageProps<"/lens">) {
  const sp = await searchParams;
  const query = (Array.isArray(sp.q) ? sp.q[0] : sp.q)?.trim() ?? "";
  const missing = sp.missing === "1";

  return (
    <main className={styles.page}>
      <h1>Go straight to your Lens page</h1>
      <p>
        Type your ZIP code or city and state (e.g. &ldquo;Brainerd, MN&rdquo;) to jump directly to
        your community&rsquo;s Lens page.
      </p>
      <form action="/lens/go" method="get" className={styles.form}>
        <input
          className={styles.input}
          name="q"
          type="text"
          defaultValue={query}
          placeholder="ZIP code or City, State..."
          aria-label="ZIP code or City, State"
          autoComplete="off"
        />
        <button className={styles.go} type="submit">
          Go
        </button>
      </form>
      <div className={styles.status} role="status">
        {missing && "Could not find that community — try the full map search below."}
      </div>
      <Link className={styles.mapLink} href="/map">
        Or use the full map search →
      </Link>
    </main>
  );
}

export default withUrlData(LensPage);
