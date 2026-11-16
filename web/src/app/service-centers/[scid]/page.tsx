import { withUrlData } from "@/components/ui/PageLoading";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { MaintenanceLogo, PortalMenus } from "@/components/portal/PortalMenus";
import styles from "@/components/portal/portal.module.css";
import { SiteFooter } from "@/components/ui/SiteFooter";
import { VideoThumbnail } from "@/components/ui/VideoThumbnail";
import { getConcernOptions, getContacts, getMenus } from "@/lib/data/portal";
import { getPortalConfig } from "@/lib/data/service-centers";
import { firstParam } from "@/lib/params";

type Props = PageProps<"/service-centers/[scid]">;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const config = await getPortalConfig((await params).scid);
  return { title: config?.name ?? "Service Center Portal" };
}

/** A Service Center's community portal (legacy portal.html). */
async function PortalPage({ params, searchParams }: Props) {
  const { scid } = await params;
  const zip = firstParam((await searchParams).zip);
  const [config, menus, contacts, concernOptions] = await Promise.all([
    getPortalConfig(scid),
    getMenus(),
    getContacts(),
    getConcernOptions(),
  ]);
  if (!config) notFound();

  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <MaintenanceLogo />
        <div className={styles.headerText}>
          <h1>{config.name}</h1>
          <p className={styles.tagline2}>{config.tagline2}</p>
          <p className={styles.iacLine}>{config.iacLine}</p>
          {config.vision1 && <p className={styles.vision}>{config.vision1}</p>}
          {config.vision2 && <p className={styles.vision}>{config.vision2}</p>}
        </div>
        <VideoThumbnail videoId={config.videoId} label="Play community video" volume={30} />
      </header>

      <div className={styles.taglineBar}>{config.tagline}</div>

      <PortalMenus
        scid={scid}
        zip={zip}
        menus={menus}
        contacts={contacts}
        concernOptions={concernOptions}
      />

      <SiteFooter sticky />
    </div>
  );
}

export default withUrlData(PortalPage);
