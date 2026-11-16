import type { Metadata } from "next";
import Image from "next/image";
import { BackHomeLink } from "@/components/ui/BackHomeLink";
import shell from "@/components/ui/dark-page.module.css";
import styles from "./intro.module.css";

export const metadata: Metadata = { title: "Introduction" };

export default function IntroPage() {
  return (
    <div className={`${shell.page} ${styles.page}`}>
      <header className={shell.header}>
        <div className={shell.brand}>
          <Image
            className={shell.logo}
            src="/files/LENS_LOGO_recolored.png"
            alt=""
            width={76}
            height={76}
          />
          <div>
            IAC<small>INFORMATION AGE COMMUNITY</small>
          </div>
        </div>
        <div className={shell.org}>
          Tele-Commuter Resources, Inc.
          <br />A 501(c)3 Non-Profit Organization
        </div>
      </header>

      <div className={styles.stage}>
        <div className={styles.frame}>
          <Image
            className={styles.slide}
            src="/files/IAC_Intro_2026.jpg"
            alt="The Information Age Community introduction slide"
            width={1300}
            height={731}
            priority
          />
        </div>
      </div>

      <BackHomeLink />
    </div>
  );
}
