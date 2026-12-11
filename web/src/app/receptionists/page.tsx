import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ComingSoon } from "@/components/ui/ComingSoon";
import { SiteFooter } from "@/components/ui/SiteFooter";
import styles from "./receptionists.module.css";

export const metadata: Metadata = { title: "Community Receptionists" };

export default function ReceptionistsPage() {
  return (
    <div className={styles.page}>
      <nav className={styles.topBar}>
        <Link href="/">← Home</Link>
        <span className={styles.title}>Community Receptionists</span>
      </nav>

      <div className={styles.hero}>
        <Image
          className={styles.heroImage}
          src="/files/receptionist.jpg"
          alt="Community Receptionist"
          fill
          priority
          sizes="100vw"
        />
        <div className={styles.overlay}>
          <h1>Community Receptionists</h1>
          <p>
            Your first point of contact for everything happening in your Information Age Community.
          </p>
        </div>
      </div>

      <div className={styles.content}>
        <ComingSoon icon="🎧">
          The Community Receptionists directory is being set up. Receptionists serve as the
          welcoming face of each Service Center — connecting residents, businesses and visitors to
          the right resources across the IAC network.
        </ComingSoon>
      </div>

      <SiteFooter />
    </div>
  );
}
