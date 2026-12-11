import styles from "./site-footer.module.css";

/** Tele-Commuter Resources contact line shown along the bottom of portal pages. */
export function SiteFooter({ sticky = false }: { sticky?: boolean }) {
  return (
    <footer className={[styles.footer, sticky && styles.sticky].filter(Boolean).join(" ")}>
      © 2026 Tele-Commuter Resources, Inc. &nbsp;|&nbsp; 4315 Virginia Avenue, St Paul, MN 55126
      &nbsp;|&nbsp; <a href="tel:6514868408">651-486-8408</a> &nbsp;|&nbsp;{" "}
      <a href="http://www.telecommuter.org">www.telecommuter.org</a>
    </footer>
  );
}
