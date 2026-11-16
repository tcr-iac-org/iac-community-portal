"use client";

import Image from "next/image";
import { useCallback, useState } from "react";
import { Button, ButtonLink } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import table from "@/components/ui/table.module.css";
import type { ConcernOptions, Contact, MenuAction, Menus } from "@/lib/data/schemas";
import { neighborhoodMapHref, scProfileHref, viabilityHref } from "@/lib/routes";
import { ConcernsForm } from "./ConcernsForm";
import { DirectoryTable } from "./DirectoryTable";
import { MenuTree } from "./MenuTree";
import styles from "./portal.module.css";

type Dialog =
  | { kind: "directory"; category: string }
  | { kind: "file"; title: string; file: string }
  | { kind: "contacts" }
  | { kind: "concerns" }
  | { kind: "receptionists" };

const MAINTENANCE = ["Setup Organizations", "Update Organizations", "Setup Teams", "Employers"];

const COLUMNS = [
  ["telecenter", "TeleCenter Services"],
  ["directory", "Directory"],
  ["engagement", "Community Engagement"],
] as const;

/**
 * Interactive part of a Service Center portal: the three menu columns, the action bar and every dialog they open.
 */
export function PortalMenus({
  scid,
  zip,
  menus,
  contacts,
  concernOptions,
}: {
  scid: string;
  zip?: string;
  menus: Menus;
  contacts: Contact[];
  concernOptions: ConcernOptions;
}) {
  const [dialog, setDialog] = useState<Dialog | null>(null);
  const [openPath, setOpenPath] = useState<string[]>([]);
  const close = useCallback(() => setDialog(null), []);

  const hrefFor = (action: MenuAction) => {
    switch (action.type) {
      case "link":
        return { href: action.href, external: false };
      case "external":
        return { href: action.href, external: true };
      case "viability-calculator":
        return { href: viabilityHref(scid, zip), external: false };
      default:
        return null;
    }
  };
  const onAction = (action: MenuAction, title: string) => {
    if (action.type === "directory") setDialog({ kind: "directory", category: action.category });
    if (action.type === "file") setDialog({ kind: "file", title, file: action.file });
    if (action.type === "concerns-form") setDialog({ kind: "concerns" });
  };

  return (
    <>
      <section className={styles.menus}>
        {COLUMNS.map(([key, title]) => (
          <div key={key} className={styles.group}>
            <h2 className={styles.groupTitle}>{title}</h2>
            <div className={styles.groupContent}>
              <MenuTree
                id={key}
                items={menus[key]}
                openPath={openPath}
                setOpenPath={setOpenPath}
                hrefFor={hrefFor}
                onAction={onAction}
              />
            </div>
          </div>
        ))}
      </section>

      <section className={styles.actions}>
        <Button variant="accent" onClick={() => setDialog({ kind: "contacts" })}>
          Contacts 📋
        </Button>
        <ButtonLink variant="accent" href={neighborhoodMapHref(scid, zip, { neighborhood: true })}>
          View Our Neighborhood 🏘
        </ButtonLink>
        <ButtonLink
          variant="accent"
          href={scProfileHref(scid, zip)}
          target="_blank"
          rel="noreferrer"
        >
          Review our Profile
        </ButtonLink>
        <Button variant="accent" onClick={() => setDialog({ kind: "receptionists" })}>
          Community Receptionists 🎧
        </Button>
        <ButtonLink variant="accent" href="/">
          ← Back to Home Page
        </ButtonLink>
      </section>

      {dialog && (
        <DialogView
          dialog={dialog}
          close={close}
          scid={scid}
          contacts={contacts}
          concernOptions={concernOptions}
        />
      )}
    </>
  );
}

/** The LENS logo in the portal header; it opens the (placeholder) maintenance menu. */
export function MaintenanceLogo() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button
        type="button"
        className={styles.logoButton}
        aria-label="LENS Maintenance"
        onClick={() => setOpen(true)}
      >
        <Image
          className={styles.logo}
          src="/files/LENS_LOGO_recolored.png"
          alt=""
          width={234}
          height={234}
          priority
        />
      </button>
      {open && (
        <Modal title="LENS Maintenance" onClose={() => setOpen(false)}>
          {MAINTENANCE.map((item) => (
            <div key={item} className={styles.maintenanceItem}>
              {item}
            </div>
          ))}
        </Modal>
      )}
    </>
  );
}

function DialogView({
  dialog,
  close,
  scid,
  contacts,
  concernOptions,
}: {
  dialog: Dialog;
  close: () => void;
  scid: string;
  contacts: Contact[];
  concernOptions: ConcernOptions;
}) {
  switch (dialog.kind) {
    case "directory":
      return (
        <Modal title={dialog.category} onClose={close}>
          <DirectoryTable category={dialog.category} scid={scid} />
        </Modal>
      );
    case "file":
      return (
        <Modal title={dialog.title} onClose={close}>
          <FileView file={dialog.file} />
        </Modal>
      );
    case "contacts":
      return (
        <Modal title="Community Contacts" onClose={close}>
          <table className={table.table}>
            <thead>
              <tr>
                <th>Name</th>
                <th>Phone</th>
                <th>Email</th>
                <th>Role</th>
              </tr>
            </thead>
            <tbody>
              {contacts.map((c) => (
                <tr key={c.email}>
                  <td>{c.name}</td>
                  <td>{c.phone}</td>
                  <td>
                    <a href={`mailto:${c.email}`}>{c.email}</a>
                  </td>
                  <td>{c.role}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Modal>
      );
    case "concerns":
      return (
        <Modal title="Community Concerns Form" onClose={close}>
          <ConcernsForm options={concernOptions} scid={scid} onCancel={close} />
        </Modal>
      );
    case "receptionists":
      return (
        <div
          className={styles.receptionOverlay}
          role="dialog"
          aria-modal="true"
          aria-label="Community Receptionists"
          onClick={(e) => e.target === e.currentTarget && close()}
        >
          <div className={styles.receptionCard}>
            <Image
              className={styles.receptionImage}
              src="/files/receptionist.jpg"
              alt="Community receptionist"
              width={420}
              height={280}
            />
            <div className={styles.receptionNote}>
              Under Development — Community Call Centers may serve as rotating answering services
              for the LENS.
            </div>
            <Button variant="primary" className={styles.receptionBack} onClick={close}>
              ← Back to Menu
            </Button>
          </div>
        </div>
      );
  }
}

function FileView({ file }: { file: string }) {
  const url = `/files/${encodeURIComponent(file)}`;
  const ext = file.split(".").pop()?.toLowerCase() ?? "";
  if (["jpg", "jpeg", "png", "gif"].includes(ext)) {
    // eslint-disable-next-line @next/next/no-img-element -- arbitrary-size document scan
    return <img className={styles.fileImage} src={url} alt={file} />;
  }
  if (ext === "pdf") return <iframe className={styles.fileFrame} src={url} title={file} />;
  if (ext === "xlsx" || ext === "csv") {
    return (
      <p className={styles.fileLink}>
        Download:{" "}
        <a href={url} download>
          {file}
        </a>
      </p>
    );
  }
  return (
    <p className={styles.fileLink}>
      <a href={url} target="_blank" rel="noreferrer">
        Open {file}
      </a>
    </p>
  );
}
