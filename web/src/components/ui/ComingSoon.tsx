import type { ReactNode } from "react";
import styles from "./coming-soon.module.css";

/** Placeholder card for features that are still being designed. */
export function ComingSoon({
  icon,
  title = "Coming Soon",
  children,
  actions,
}: {
  icon: string;
  title?: string;
  children: ReactNode;
  actions?: ReactNode;
}) {
  return (
    <div className={styles.card}>
      <div className={styles.icon} aria-hidden="true">
        {icon}
      </div>
      <h2>{title}</h2>
      <p>{children}</p>
      {actions && <div className={styles.actions}>{actions}</div>}
    </div>
  );
}
