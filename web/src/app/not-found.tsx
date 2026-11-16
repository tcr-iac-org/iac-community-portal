import Link from "next/link";
import { ComingSoon } from "@/components/ui/ComingSoon";
import styles from "@/components/ui/page-status.module.css";

export default function NotFound() {
  return (
    <main className={styles.loading}>
      <ComingSoon
        icon="📍"
        title="Page not found"
        actions={<Link href="/">Go to the home page</Link>}
      >
        We couldn&rsquo;t find that community or page.
      </ComingSoon>
    </main>
  );
}
