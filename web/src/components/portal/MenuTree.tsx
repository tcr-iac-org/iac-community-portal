"use client";

import Link from "next/link";
import { useEffect, useRef } from "react";
import type { MenuAction, MenuItem } from "@/lib/data/schemas";
import styles from "./menu-tree.module.css";

const byTitle = (a: MenuItem, b: MenuItem) => a.title.localeCompare(b.title);
const cx = (...names: (string | false | undefined)[]) => names.filter(Boolean).join(" ");

export type MenuHandlers = {
  /** The open branch: ids from the root to the deepest expanded item. */
  openPath: string[];
  setOpenPath: (path: string[]) => void;
  /** Resolves menu actions that navigate, or opens a dialog for the rest. */
  hrefFor: (action: MenuAction) => { href: string; external: boolean } | null;
  onAction: (action: MenuAction, title: string) => void;
};

/**
 * One portal menu column: an alphabetized tree where opening a branch closes
 * every other open branch (across all columns) that isn't its ancestor.
 */
export function MenuTree({
  id,
  items,
  ...handlers
}: { id: string; items: MenuItem[] } & MenuHandlers) {
  if (!items.length) {
    return (
      <div className={styles.comingSoon}>
        <div aria-hidden="true">🚧</div>
        <strong>Coming Soon</strong>
        Content is being prepared for this section.
      </div>
    );
  }
  return <Level items={items} depth={0} parentPath={[id]} {...handlers} />;
}

function Level({
  items,
  depth,
  parentPath,
  ...handlers
}: { items: MenuItem[]; depth: number; parentPath: string[] } & MenuHandlers) {
  return (
    <>
      {[...items].sort(byTitle).map((item, i) => (
        <Node
          key={`${item.title}-${i}`}
          item={item}
          depth={depth}
          path={[...parentPath, `${i}:${item.title}`]}
          {...handlers}
        />
      ))}
    </>
  );
}

function Node({
  item,
  depth,
  path,
  ...handlers
}: { item: MenuItem; depth: number; path: string[] } & MenuHandlers) {
  const { openPath, setOpenPath, hrefFor, onAction } = handlers;
  const rowRef = useRef<HTMLButtonElement>(null);
  const hasChildren = !!item.children?.length;
  const isOpen = hasChildren && path.every((p, i) => openPath[i] === p);
  const depthClass = depth === 0 ? styles.depth0 : depth === 1 ? styles.depth1 : styles.depthN;
  const placeholder = depth === 0 && !hasChildren;

  useEffect(() => {
    if (isOpen && openPath.length === path.length) {
      rowRef.current?.scrollIntoView({ block: "nearest", behavior: "smooth" });
    }
  }, [isOpen, openPath.length, path.length]);

  const label = (
    <>
      {hasChildren ? (
        <span className={cx(styles.arrow, isOpen && styles.arrowOpen)} aria-hidden="true">
          ▶
        </span>
      ) : (
        <span className={styles.arrow} aria-hidden="true" />
      )}
      <span>{item.title}</span>
    </>
  );

  const link = item.action && hrefFor(item.action);
  let row;
  if (link) {
    row = link.external ? (
      <a className={cx(styles.row, depthClass)} href={link.href} target="_blank" rel="noreferrer">
        {label}
      </a>
    ) : (
      <Link className={cx(styles.row, depthClass)} href={link.href}>
        {label}
      </Link>
    );
  } else {
    row = (
      <button
        ref={rowRef}
        type="button"
        className={cx(styles.row, depthClass, placeholder && styles.placeholder)}
        aria-expanded={hasChildren ? isOpen : undefined}
        aria-disabled={placeholder || undefined}
        onClick={() => {
          if (item.action) onAction(item.action, item.title);
          else if (hasChildren) setOpenPath(isOpen ? path.slice(0, -1) : path);
        }}
      >
        {label}
      </button>
    );
  }

  return (
    <div>
      {row}
      {isOpen && (
        <div className={depth < 2 ? styles.children : styles.childrenDeep}>
          <Level items={item.children!} depth={depth + 1} parentPath={path} {...handlers} />
        </div>
      )}
    </div>
  );
}
