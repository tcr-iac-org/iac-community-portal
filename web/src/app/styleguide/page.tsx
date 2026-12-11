import { readFile } from "node:fs/promises";
import path from "node:path";
import type { CSSProperties } from "react";
import type { Metadata } from "next";
import { cacheLife } from "next/cache";
import { Button, ButtonLink, type ButtonVariant } from "@/components/ui/Button";
import { ComingSoon } from "@/components/ui/ComingSoon";
import { ProgressBar } from "@/components/ui/ProgressBar";
import { landformColors, mapColors, scoreLegendColors } from "@/styles/palette";
import styles from "./styleguide.module.css";

export const metadata: Metadata = { title: "Style Guide" };

type Token = { name: string; value: string };

/** Reads the root tokens straight from tokens.css, so this page can't drift from it. */
async function getTokens(): Promise<Token[]> {
  "use cache";
  cacheLife("max");
  const css = await readFile(path.join(process.cwd(), "src/styles/tokens.css"), "utf8");
  const root = css.slice(css.indexOf(":root"), css.indexOf("/* ── 3. Themes"));
  return [...root.matchAll(/(--[\w-]+):\s*([^;]+);/g)].map(([, name, value]) => ({
    name,
    value: value.replace(/\s+/g, " ").trim(),
  }));
}

// Swatches and samples render each token through a CSS variable set inline:
// the one place inline styles are allowed, because the token *is* the content.
const sample = (property: string, value: string) =>
  ({ [property]: `var(${value})` }) as CSSProperties;

const BUTTONS: [ButtonVariant, string][] = [
  ["accent", "accent"],
  ["primary", "primary"],
  ["secondary", "secondary"],
];

export default async function StyleGuidePage() {
  const tokens = await getTokens();
  const pick = (prefix: string) => tokens.filter((t) => t.name.startsWith(prefix));
  const palette = tokens.filter((t) =>
    /^--(navy|blue|slate|teal|green|forest|gold|orange|red|earth|ink|gray|white|black|photo)/.test(
      t.name,
    ),
  );

  return (
    <main className={styles.page}>
      <h1>IAC Portal Style Guide</h1>
      <p className={styles.intro}>
        Every colour, font size and spacing value in the portal comes from{" "}
        <code>src/styles/tokens.css</code> (and, for map drawing, <code>src/styles/palette.ts</code>
        ). This page renders them live from those files.
      </p>

      <section className={styles.section}>
        <h2>Rules (enforced in CI)</h2>
        <ul className={styles.rules}>
          <li>
            No raw colours outside <code>tokens.css</code> — hex, <code>rgb()</code>,{" "}
            <code>hsl()</code> and named colours fail Stylelint. Use <code>var(--color-…)</code>.
          </li>
          <li>
            <code>font-size</code> and <code>font-family</code> must use tokens (
            <code>var(--text-…)</code>, <code>var(--font-sans)</code>).
          </li>
          <li>
            Style components with CSS Modules and camelCase class names; inline{" "}
            <code>style=&#123;…&#125;</code> fails ESLint.
          </li>
          <li>Referencing an undefined token fails the unit tests.</li>
          <li>
            Prefer semantic tokens (<code>--color-brand</code>) over palette tokens (
            <code>--blue-700</code>) so page themes can remap them.
          </li>
        </ul>
      </section>

      <section className={styles.section}>
        <h2>Colour</h2>
        <h3>Semantic</h3>
        <Swatches tokens={pick("--color-")} />
        <h3>Palette</h3>
        <Swatches tokens={palette} />
        <h3>Gradients</h3>
        <Swatches tokens={pick("--gradient-")} />
        <h3>Map &amp; data colours (palette.ts)</h3>
        <Swatches
          tokens={[
            ...Object.entries(mapColors).map(([name, value]) => ({ name, value })),
            ...scoreLegendColors.map((value, i) => ({ name: `score ${i + 1}`, value })),
            ...Object.entries(landformColors).map(([name, value]) => ({ name, value })),
          ]}
          literal
        />
      </section>

      <section className={styles.section}>
        <h2>Themes</h2>
        <div className={styles.themes}>
          {[
            [undefined, "IAC (default)", "Service Center pages, portal, maps"],
            ["community", "community", "Single-community (ZIP) profiles"],
            ["earth", "earth", "The IAC-wide report"],
          ].map(([theme, name, use]) => (
            <div key={name} className={styles.theme} data-theme={theme}>
              <strong>{name}</strong>
              <div className={styles.themeBar} />
              {use} — set with <code>data-theme=&quot;{theme ?? ""}&quot;</code>
            </div>
          ))}
        </div>
      </section>

      <section className={styles.section}>
        <h2>Typography</h2>
        {pick("--text-")
          .filter((t) => !t.name.includes("shadow"))
          .map((t) => (
            <div key={t.name} className={styles.token}>
              <code>{t.name}</code>
              <span className={styles.sample} style={sample("--sample", t.name)}>
                The Information Age Community
              </span>
            </div>
          ))}
      </section>

      <section className={styles.section}>
        <h2>Spacing</h2>
        {pick("--space-").map((t) => (
          <div key={t.name} className={styles.token}>
            <code>{t.name}</code>
            <span className={styles.space} style={sample("--sample", t.name)} />
            <span>{t.value}</span>
          </div>
        ))}
      </section>

      <section className={styles.section}>
        <h2>Buttons</h2>
        <div className={styles.row}>
          {BUTTONS.map(([variant, label]) => (
            <Button key={variant} variant={variant}>
              {label}
            </Button>
          ))}
        </div>
        <div className={`${styles.row} ${styles.onDark}`}>
          <Button variant="outlineOnDark">outlineOnDark</Button>
          <Button variant="navPill">navPill</Button>
        </div>
        <div className={`${styles.row} ${styles.onPanel}`}>
          <Button variant="panel">panel</Button>
          <Button variant="panel" highlight>
            panel (highlight)
          </Button>
          <ButtonLink variant="panel" href="/styleguide">
            panel link
          </ButtonLink>
        </div>
      </section>

      <section className={styles.section}>
        <h2>Components</h2>
        <h3>ProgressBar</h3>
        <ProgressBar percent={62} />
        <h3>ComingSoon</h3>
        <ComingSoon icon="🛠️">Placeholder for features still in design.</ComingSoon>
      </section>
    </main>
  );
}

function Swatches({ tokens, literal = false }: { tokens: Token[]; literal?: boolean }) {
  return (
    <div className={styles.swatches}>
      {tokens.map((t) => (
        <div key={t.name} className={styles.swatch}>
          <div
            className={`${styles.chip} ${styles.checker}`}
            style={
              literal ? ({ "--swatch": t.value } as CSSProperties) : sample("--swatch", t.name)
            }
          />
          <code>{t.name}</code>
          <div className={styles.value}>{t.value}</div>
        </div>
      ))}
    </div>
  );
}
