import { withUrlData } from "@/components/ui/PageLoading";
import type { Metadata } from "next";
import Link from "next/link";
import { ButtonLink } from "@/components/ui/Button";
import { PhotoGallery, type Photo } from "@/components/ui/PhotoGallery";
import { ProgressBar } from "@/components/ui/ProgressBar";
import { getCommunity } from "@/lib/data/communities";
import type { Community } from "@/lib/data/schemas";
import { getScLocation, getServiceCenter, shortScName } from "@/lib/data/service-centers";
import { firstParam } from "@/lib/params";
import { neighborhoodMapHref, portalHref, scProfileHref } from "@/lib/routes";
import styles from "./community.module.css";

const CALCULATOR: [string, string[]][] = [
  ["Ecology", ["Environment", "Vegetation", "Soils", "Eco Mgmt", "Energy"]],
  [
    "Infrastructure",
    ["San & Storm Sewer", "Water", "Roads & Bridges", "Transportation", "Broadband"],
  ],
  [
    "Services — Physical",
    ["Education K-12", "Hospitals / LTC", "Police / Fire", "Media", "Physicians"],
  ],
  ["Services — Virtual", ["Dist Learning", "e-Commerce", "State of Art"]],
  ["Demographics", ["Pop Trends", "Age Curve", "Housing", "Business Mix", "Wages"]],
  ["Economy", ["Main Street", "Retail", "Industry", "Occupations"]],
  ["Management", ["Leadership", "Vision & Metrics", "Voting", "Identity"]],
];

type Props = PageProps<"/communities/[zip]">;

/** Town name for a ZIP missing from community_data.json, from its Service Center. */
async function resolveTown(zip: string, scid?: string) {
  const community = await getCommunity(zip);
  if (community) return { community, town: community.town, scName: community.sc_name ?? "" };
  const sc = scid ? await getServiceCenter(scid) : null;
  return {
    community: null,
    town: sc?.zips.find((z) => z.zip === zip)?.town ?? "This Community",
    scName: sc ? shortScName(sc.name) : "",
  };
}

export async function generateMetadata({ params, searchParams }: Props): Promise<Metadata> {
  const { zip } = await params;
  const { community, town } = await resolveTown(zip, firstParam((await searchParams).scid));
  return { title: `Profile — ${community ? `${town}, ${community.state}` : town}` };
}

/** A single community (ZIP area) profile — legacy profile.html. */
async function CommunityPage({ params, searchParams }: Props) {
  const { zip } = await params;
  const {
    community: c,
    town,
    scName,
  } = await resolveTown(zip, firstParam((await searchParams).scid));
  const scid = c?.scid ?? firstParam((await searchParams).scid) ?? "";
  // The map always returns highlighting the Service Center's own anchor town.
  const anchorZip = (scid && (await getScLocation(scid))?.anchor_zip) || zip;
  const mapHref = neighborhoodMapHref(scid, anchorZip, { neighborhood: true });
  const vision = c ? [c.vision1, c.vision2].filter((v) => v && v !== "nan").join(" ") : "";

  return (
    <div data-theme="community" className={styles.page}>
      <header className={styles.header}>
        <h1>Welcome to The Town of {town}</h1>
        {scName && (
          <div className={styles.scLabel}>A Neighborhood in the {scName} Service Center</div>
        )}
        <div className={styles.iacLabel}>Of the Minneapolis-St Paul Information Age Community</div>
      </header>

      <div className={styles.grid}>
        <section className={styles.cell}>
          <h2 className={styles.cellTitle}>What Makes {town} A Great Place to Live</h2>
          <div className={styles.tagline}>{c?.tagline}</div>
          <div className={styles.visionBody}>
            {c ? vision || "Vision statement coming soon." : "Profile data coming soon."}
          </div>
        </section>

        <section className={styles.cell}>
          <h2 className={styles.cellTitle}>Photo Gallery</h2>
          {c && <PhotoGallery photos={galleryFor(c)} />}
        </section>

        <section className={styles.cell}>
          <h2 className={styles.cellTitle}>Community Profile</h2>
          {c && <Demographics community={c} />}
          <div className={styles.section}>
            <h4>Major Employers</h4>
            <ul className={styles.list}>
              <li className={styles.tbd}>Data coming soon</li>
            </ul>
          </div>
          <div className={styles.section}>
            <h4>Meetings &amp; Schedule</h4>
            <ul className={styles.list}>
              <li className={styles.tbd}>Data coming soon</li>
            </ul>
          </div>
        </section>

        <section className={styles.cell}>
          <h2 className={styles.calcTitle}>Community Viability Calculator</h2>
          <table className={styles.calc}>
            <thead>
              <tr>
                <th>Criteria</th>
                <th>% Values</th>
                <th>Score</th>
                <th>Sub Index</th>
              </tr>
            </thead>
            <tbody>
              {CALCULATOR.map(([group, rows]) => (
                <CalculatorGroup key={group} group={group} rows={rows} />
              ))}
            </tbody>
          </table>
          <div className={styles.score}>
            <span>Community Viability Index Score</span>
            <strong>TBD</strong>
          </div>
        </section>
      </div>

      <nav className={styles.navBar}>
        <Link className={`${styles.navBtn} ${styles.navIac}`} href="/map">
          IAC
        </Link>
        <Link className={styles.navBtn} href={portalHref(scid, zip)}>
          SC
        </Link>
        <Link className={styles.navBtn} href={mapHref}>
          ← Map
        </Link>
        <Link className={`${styles.navBtn} ${styles.navCommunity}`} href={scProfileHref(scid, zip)}>
          Community
        </Link>
      </nav>
      <footer className={styles.footer}>
        Information Age Community · Tele-Commuter Resources ·
      </footer>

      <nav className={styles.sideNav} aria-label="Navigate">
        <div className={styles.sideNavTitle}>Navigate</div>
        <ButtonLink variant="panel" href={mapHref}>
          ← Back to the Community Map
        </ButtonLink>
        <ButtonLink variant="panel" href={portalHref(scid, zip)}>
          ← Back to the Community Page
        </ButtonLink>
        <ButtonLink variant="panel" href="/">
          IAC Home
        </ButtonLink>
      </nav>
    </div>
  );
}

function Demographics({ community: c }: { community: Community }) {
  const total = c.total_acres || 1;
  const landCover = Object.entries(c.landform ?? {})
    .sort((a, b) => b[1] - a[1])
    .map(([name, acres]) => ({ name, acres, pct: Math.round((acres / total) * 100) }))
    .filter((l) => l.pct >= 1 || l.acres >= 100);
  return (
    <>
      <div className={styles.section}>
        <h4>Population</h4>
        <div className={styles.value}>
          {c.population != null ? `${c.population.toLocaleString("en-US")} residents` : "—"}
        </div>
      </div>
      <div className={styles.section}>
        <h4>County</h4>
        <div className={styles.value}>{c.county ? `${c.county} County` : "—"}</div>
      </div>
      <div className={styles.section}>
        <h4>Population Density</h4>
        <div className={styles.value}>
          {c.density != null ? `${c.density.toFixed(1)} per sq mi` : "—"}
        </div>
      </div>
      {c.landform && (
        <div className={styles.section}>
          <h4>Land Cover</h4>
          {landCover.map((l) => (
            <div key={l.name} className={styles.landRow}>
              <span className={styles.landName}>{l.name}</span>
              <ProgressBar className={styles.landBar} percent={l.pct} />
              <span className={styles.landPct}>{l.pct}%</span>
            </div>
          ))}
        </div>
      )}
    </>
  );
}

function CalculatorGroup({ group, rows }: { group: string; rows: string[] }) {
  return (
    <>
      <tr className={styles.groupRow}>
        <td colSpan={4}>{group}</td>
      </tr>
      {rows.map((row, i) => (
        <tr key={row}>
          <td>{row}</td>
          <td>—</td>
          <td>—</td>
          {i === 0 && (
            <td className={styles.subIndex} rowSpan={rows.length}>
              TBD
            </td>
          )}
        </tr>
      ))}
    </>
  );
}

function galleryFor(c: Community): Photo[] {
  const seed = c.town.replace(/\s+/g, "-").toLowerCase();
  const acres = c.total_acres
    ? `${c.total_acres.toLocaleString("en-US")} acres of ${c.state} landscape.`
    : `a landscape in ${c.state}.`;
  return [
    [
      `${seed}1`,
      `Welcome to ${c.town}, ${c.state} — a community in the ${c.sc_name} Service Center.`,
    ],
    [`${seed}2`, `${c.town} covers ${acres}`],
    [`${seed}lake`, `Natural surroundings contribute to quality of life in ${c.town}.`],
    [`${seed}main`, `Community life and local identity define ${c.town}.`],
    [`${seed}heritage`, `${c.town} is part of the Minneapolis–St Paul Information Age Community.`],
  ].map(([s, caption]) => ({ src: `https://picsum.photos/seed/${s}/900/540`, caption }));
}

export default withUrlData(CommunityPage);
