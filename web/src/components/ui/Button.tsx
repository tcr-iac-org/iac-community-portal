import Link from "next/link";
import type { ComponentProps } from "react";
import styles from "./button.module.css";

export type ButtonVariant =
  "outlineOnDark" | "navPill" | "accent" | "primary" | "secondary" | "panel" | "floating";

type Common = { variant: ButtonVariant; highlight?: boolean; className?: string };

export function buttonClass({ variant, highlight, className }: Common) {
  return [styles.base, styles[variant], highlight && styles.panelHighlight, className]
    .filter(Boolean)
    .join(" ");
}

export function Button({
  variant,
  highlight,
  className,
  type = "button",
  ...props
}: Common & ComponentProps<"button">) {
  return (
    <button type={type} className={buttonClass({ variant, highlight, className })} {...props} />
  );
}

/** A link styled as a button. External URLs and /files/ assets use a plain <a>. */
export function ButtonLink({
  variant,
  highlight,
  className,
  href,
  ...props
}: Common & Omit<ComponentProps<"a">, "href"> & { href: string }) {
  const cls = buttonClass({ variant, highlight, className });
  if (/^(https?:|mailto:|tel:)|^\/files\//.test(href)) {
    return <a href={href} className={cls} {...props} />;
  }
  return <Link href={href} className={cls} {...props} />;
}
