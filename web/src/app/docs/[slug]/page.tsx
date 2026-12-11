import { withUrlData } from "@/components/ui/PageLoading";
import type { Metadata } from "next";
import { headers } from "next/headers";
import { notFound } from "next/navigation";
import { BackHomeLink } from "@/components/ui/BackHomeLink";
import shell from "@/components/ui/dark-page.module.css";
import { getDocument } from "@/lib/data/portal";
import styles from "./document.module.css";

const IMAGE = /\.(jpe?g|png|gif)$/i;
const PDF = /\.pdf$/i;

export async function generateMetadata({ params }: PageProps<"/docs/[slug]">): Promise<Metadata> {
  const doc = await getDocument((await params).slug);
  return { title: doc?.title ?? "Document" };
}

/**
 * Concept document viewer. PDFs and images render directly; Office files
 * (.docx/.pptx) render read-only through Google's viewer, which needs the file
 * at a public URL — so those only display on a deployed site, not localhost.
 */
async function DocumentPage({ params }: PageProps<"/docs/[slug]">) {
  const doc = await getDocument((await params).slug);
  if (!doc) notFound();
  const fileUrl = `/files/${encodeURIComponent(doc.file)}`;

  let body;
  if (IMAGE.test(doc.file)) {
    body = (
      <div className={styles.imageWrap}>
        {/* eslint-disable-next-line @next/next/no-img-element -- arbitrary-size document scan */}
        <img className={styles.image} src={fileUrl} alt={doc.title} />
      </div>
    );
  } else if (PDF.test(doc.file)) {
    body = <iframe className={styles.frame} src={fileUrl} title={doc.title} />;
  } else {
    const h = await headers();
    const origin = `${h.get("x-forwarded-proto") ?? "http"}://${h.get("host")}`;
    const viewer = `https://docs.google.com/gview?url=${encodeURIComponent(origin + fileUrl)}&embedded=true`;
    body = <iframe className={styles.frame} src={viewer} title={doc.title} />;
  }

  return (
    <div className={shell.page}>
      <header className={shell.header}>{doc.title}</header>
      {body}
      <BackHomeLink />
    </div>
  );
}

export default withUrlData(DocumentPage);
