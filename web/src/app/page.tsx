import Image from "next/image";
import Link from "next/link";
import { ViabilityChooser } from "@/components/home/ViabilityChooser";
import { ButtonLink } from "@/components/ui/Button";
import { SiteFooter } from "@/components/ui/SiteFooter";
import { VideoThumbnail } from "@/components/ui/VideoThumbnail";
import styles from "./page.module.css";

const conceptDocs = [
  ["telecenter", "The TeleCenter"],
  ["community-alliance", "Community Alliance"],
  ["governance", "Governance"],
  ["regional-transit", "Regional Transit"],
] as const;

export default function Home() {
  return (
    <div className={styles.page}>
      <header className={styles.topBar}>
        <div className={styles.brand}>
          <Link href="/docs/tools-intro" aria-label="Tools Intro">
            <Image
              className={styles.logo}
              src="/files/LENS_LOGO_recolored.png"
              alt=""
              width={88}
              height={88}
              priority
            />
          </Link>
          <div>
            <div className={styles.iacLogo}>IAC</div>
            <div className={styles.iacSub}>Information Age Community</div>
          </div>
        </div>
        <div className={styles.org}>
          <strong>Tele-Commuter Resources, Inc.</strong>
          <span>A 501(c)3 Non-Profit Organization</span>
        </div>
      </header>

      <main className={styles.main}>
        <section className={styles.intro}>
          <h1>The Information Age Community</h1>
          <p>
            A community-driven framework that embraces communities with a strong orientation to a
            Major Metropolitan Area — strengthening global competitiveness and enhancing the
            long-term viability of six lifestyles within a dynamic ecosystem.
          </p>
          <div className={styles.heroActions}>
            <ButtonLink variant="outlineOnDark" href="/map?view=map">
              View the IAC
            </ButtonLink>
            <ButtonLink variant="outlineOnDark" href="/intro">
              The IAC Principles
            </ButtonLink>
            <ButtonLink variant="outlineOnDark" href="/map">
              Find your Community →
            </ButtonLink>
          </div>
        </section>

        <section className={styles.menus}>
          <div className={styles.group}>
            <h2 className={styles.groupLabel}>Community Concepts</h2>
            <div className={styles.buttons}>
              {conceptDocs.map(([slug, title]) => (
                <ButtonLink key={slug} variant="navPill" href={`/docs/${slug}`}>
                  {title}
                </ButtonLink>
              ))}
            </div>
          </div>
          <hr className={styles.divider} />
          <div className={styles.group}>
            <h2 className={styles.groupLabel}>Strategic Tools</h2>
            <div className={styles.buttons}>
              <ButtonLink variant="navPill" href="/docs/econsensus-forum">
                E-Consensus Forum
              </ButtonLink>
              <ButtonLink variant="navPill" href="/docs/visioning-process">
                Visioning Process
              </ButtonLink>
              <ButtonLink variant="navPill" href="/docs/the-lens">
                The Lens
              </ButtonLink>
              <ViabilityChooser />
              <ButtonLink variant="navPill" href="/docs/about-viability-index">
                About the Viability Index
              </ButtonLink>
              <ButtonLink variant="navPill" href="/docs/workforce-virtualization">
                Workforce Virtualization
              </ButtonLink>
            </div>
          </div>
        </section>
      </main>

      <VideoThumbnail className={styles.video} videoId="Gdl_vfZPQoQ" />
      <SiteFooter />
    </div>
  );
}
