"use client";

import { useEffect, type ReactNode } from "react";
import { Button } from "./Button";
import styles from "./modal.module.css";

/** Centered dialog with a dimmed backdrop and a "← Back to Menu" close button. */
export function Modal({
  title,
  onClose,
  children,
}: {
  title: string;
  onClose: () => void;
  children: ReactNode;
}) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div className={styles.overlay} role="dialog" aria-modal="true" aria-label={title}>
      <div className={styles.backdrop} onClick={onClose} />
      <div className={styles.box}>
        <Button variant="primary" className={styles.close} onClick={onClose}>
          ← Back to Menu
        </Button>
        <h3 className={styles.title}>{title}</h3>
        {children}
      </div>
    </div>
  );
}
