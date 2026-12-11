import { Suspense, type ReactNode } from "react";
import styles from "./page-status.module.css";

export function PageLoading({ children = "Loading…" }: { children?: ReactNode }) {
  return (
    <div className={styles.loading} role="status">
      {children}
    </div>
  );
}

/**
 * Wraps a page that reads URL data (params / searchParams) in a Suspense
 * boundary, so the route's static shell renders instantly and the
 * URL-specific content streams in (Next.js Cache Components).
 */
export function withUrlData<P extends object>(Page: (props: P) => Promise<ReactNode>) {
  function UrlDataPage(props: P) {
    return (
      <Suspense fallback={<PageLoading />}>
        <Page {...props} />
      </Suspense>
    );
  }
  return UrlDataPage;
}
