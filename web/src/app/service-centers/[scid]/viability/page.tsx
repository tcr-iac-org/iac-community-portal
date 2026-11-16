import { withUrlData } from "@/components/ui/PageLoading";
import type { Metadata } from "next";
import Link from "next/link";
import { ButtonLink } from "@/components/ui/Button";
import { ComingSoon } from "@/components/ui/ComingSoon";
import { getServiceCenter, shortScName } from "@/lib/data/service-centers";
import { portalHref } from "@/lib/routes";
import { firstParam } from "@/lib/params";
import styles from "./viability.module.css";

export const metadata: Metadata = { title: "Community Viability Calculator" };

async function ViabilityPage({
  params,
  searchParams,
}: PageProps<"/service-centers/[scid]/viability">) {
  const { scid } = await params;
  const zip = firstParam((await searchParams).zip);
  const sc = await getServiceCenter(scid);
  const back = portalHref(scid, zip);

  return (
    <div className={styles.page}>
      <nav className={styles.nav}>
        <ButtonLink variant="panel" href={back}>
          ← Back to the Community Page
        </ButtonLink>
        <ButtonLink variant="panel" href="/">
          IAC Home
        </ButtonLink>
      </nav>

      <header className={styles.header}>
        <h1>Community Viability Calculator</h1>
        <div className={styles.subtitle}>
          for the {sc ? shortScName(sc.name) : "Brainerd"} Community
        </div>
      </header>

      <div className={styles.wrap}>
        <div className={styles.card}>
          <ComingSoon
            icon="🛠️"
            actions={
              <Link className={styles.back} href={back}>
                ← Back to the Community Page
              </Link>
            }
          >
            The Community Viability Calculator is in final design. Check back soon.
          </ComingSoon>
        </div>
      </div>
    </div>
  );
}

export default withUrlData(ViabilityPage);
