import styles from "./progress.module.css";

/**
 * A horizontal percentage bar. Drawn as SVG so the width is an attribute
 * rather than an inline style, keeping colours in the design tokens.
 */
export function ProgressBar({
  percent,
  height = 8,
  className,
}: {
  percent: number;
  height?: number;
  className?: string;
}) {
  const width = `${Math.max(0, Math.min(percent, 100))}%`;
  return (
    <svg
      className={[styles.track, className].filter(Boolean).join(" ")}
      height={height}
      aria-hidden="true"
    >
      <rect className={styles.background} width="100%" height={height} rx={3} />
      <rect className={styles.fill} width={width} height={height} rx={3} />
    </svg>
  );
}
