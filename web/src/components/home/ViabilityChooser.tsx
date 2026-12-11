"use client";

import Link from "next/link";
import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { neighborhoodMapHref } from "@/lib/routes";
import styles from "./viability-chooser.module.css";

const demos = [
  { name: "Brainerd", scid: "9", zip: "56401" },
  { name: "Marshall", scid: "42", zip: "56258" },
  { name: "Willmar", scid: "76", zip: "56201" },
];

/** "Viability Index" button: pick a demo community, open its population-change map. */
export function ViabilityChooser() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button variant="navPill" onClick={() => setOpen(true)}>
        Viability Index
      </Button>
      {open && (
        <div
          className={styles.overlay}
          role="dialog"
          aria-modal="true"
          aria-label="Viability Index"
        >
          <div className={styles.backdrop} onClick={() => setOpen(false)} />
          <div className={styles.box}>
            <h2>Explore the Viability Index</h2>
            <p>Choose a demo community to view its population and viability data.</p>
            {demos.map((d) => (
              <Link
                key={d.scid}
                className={styles.option}
                href={neighborhoodMapHref(d.scid, d.zip, { neighborhood: true, popChange: true })}
              >
                {d.name}
              </Link>
            ))}
            <button type="button" className={styles.cancel} onClick={() => setOpen(false)}>
              Cancel
            </button>
          </div>
        </div>
      )}
    </>
  );
}
