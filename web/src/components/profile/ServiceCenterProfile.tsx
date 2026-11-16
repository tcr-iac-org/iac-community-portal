import { ButtonLink } from "@/components/ui/Button";
import { PhotoGallery, type Photo } from "@/components/ui/PhotoGallery";
import { ProgressBar } from "@/components/ui/ProgressBar";
import { aggregateLandCover, type LandCoverTotals } from "@/lib/data/communities";
import type { Community, ViabilityScores } from "@/lib/data/schemas";
import { neighborhoodMapHref } from "@/lib/routes";
import styles from "./sc-profile.module.css";

const fmt = (n: number) => Math.round(n).toLocaleString("en-US");

const VIABILITY_ROWS = [
  {
    key: "fundamentals" as const,
    label: "I. The Fundamentals",
    rows: [
      ["hc", "Human Continuity"],
      ["ef", "Economic Function"],
      ["ic", "Infrastructure & Connectivity"],
      ["cis", "Civic & Institutional Stability"],
    ],
  },
  {
    key: "relationships" as const,
    label: "II. The Relationships",
    rows: [
      ["ese", "Essential Service Ecosystem"],
      ["ecf", "Ecosystem Connectivity & Flow"],
      ["ere", "Ecosystem Role & Embeddedness"],
    ],
  },
  {
    key: "potential" as const,
    label: "III. The Viability Potential",
    rows: [
      ["tp", "Transition Pressure"],
      ["ac", "Adaptive Capacity"],
      ["so", "Strategic Opportunity"],
    ],
  },
];

const JURISDICTION = [
  ["Management & Governance", "TBD", "TBD", "1", "1"],
  ["Development Systems", "TBD", "TBD", "TBD", "TBD"],
  ["Citizen Services", "TBD", "TBD", "1", "1"],
  ["Infrastructure Systems", "TBD", "TBD", "TBD", "TBD"],
  ["Natural Systems", "TBD", "TBD", "2", "2"],
  ["Public Safety Systems", "TBD", "TBD", "TBD", "TBD"],
];

type Props =
  | { scope: "iac"; communities: Community[] }
  | {
      scope: "service-center";
      scid: string;
      zip?: string;
      communities: Community[];
      viability: ViabilityScores | null;
    };

/**
 * Service Center profile (legacy community-profile.html): population, land
 * cover and Viability Index aggregated over every community in the center —
 * or, for scope "iac", over the whole Information Age Community.
 */
export function ServiceCenterProfile(props: Props) {
  const { communities } = props;
  const isIac = props.scope === "iac";
  const first = communities[0];
  const scName = isIac ? "Information Age Community" : (first.sc_name ?? "");
  const viability = isIac ? null : props.viability;

  const totalPop = communities.reduce((sum, c) => sum + (c.population ?? 0), 0);
  const counties = new Set(communities.map((c) => c.county).filter(Boolean)).size;
  const centers = new Set(communities.map((c) => c.scid)).size;
  const land = aggregateLandCover(communities);
  const sqMi = land.totalAcres / 640;

  const vision = isIac
    ? ""
    : ([first.vision1, first.vision2, first.tagline].find((v) => v && v !== "nan") ?? "");
  const subtitle = isIac
    ? "A Minneapolis–St. Paul Information Age Community — full footprint report"
    : vision
      ? first.tagline && first.tagline !== "nan"
        ? first.tagline
        : ""
      : "A Minneapolis-St. Paul Information Age Community";

  const seed = scName.replace(/\s+/g, "-").toLowerCase();
  const photos: Photo[] = [
    [
      `${seed}1`,
      `Welcome to the ${scName} Service Center — serving ${communities.length} communities.`,
    ],
    [`${seed}2`, `${scName} serves a total population of ${fmt(totalPop)}.`],
    [`${seed}lake`, `The natural landscape of the ${scName} region.`],
    [`${seed}main`, `Community and economic life across ${communities.length} communities.`],
    [`${seed}iac`, "Part of the Minneapolis–St Paul Information Age Community."],
  ].map(([s, caption]) => ({ src: `https://picsum.photos/seed/${s}/1000/560`, caption }));

  const mapZip = isIac ? undefined : (props.zip ?? first.zip);

  return (
    <div className={styles.page}>
      <div className={styles.wrap}>
        <aside className={styles.sidebar}>
          <div className={styles.sidebarHeader}>
            <div className={styles.eyebrow}>IAC Service Center</div>
            <div className={styles.sidebarSub}>
              {isIac ? `${centers} Service Centers` : first.state}
            </div>
          </div>
          <dl className={styles.stats}>
            <Stat label="Total Population" value={fmt(totalPop)} sub="residents served" />
            <Stat label="Communities" value={String(communities.length)} sub="ZIP code areas" />
            <Stat label="Counties" value={`${counties} counties`} />
            <Stat label="Total Land Area" value={fmt(land.totalAcres)} sub="acres" />
            <Stat label="Square Miles" value={fmt(sqMi)} sub="sq mi" />
            <Stat
              label="Viability Score"
              value={viability?.final ?? "TBD"}
              sub="pending index data"
            />
          </dl>
          <nav className={styles.sidebarNav}>
            <ButtonLink variant="panel" href="/map">
              ← Back to Community Search Page
            </ButtonLink>
            {props.scope === "service-center" ? (
              <>
                <ButtonLink variant="panel" href={neighborhoodMapHref(props.scid, mapZip)}>
                  ← Back to the Community Page
                </ButtonLink>
                <ButtonLink
                  variant="panel"
                  className={styles.navHighlight}
                  href={neighborhoodMapHref(props.scid, mapZip, { neighborhood: true })}
                >
                  View Communities
                </ButtonLink>
              </>
            ) : (
              <ButtonLink variant="panel" className={styles.navHighlight} href="/map?view=map">
                Explore the IAC Map
              </ButtonLink>
            )}
          </nav>
        </aside>

        <main className={styles.main}>
          <div className={styles.welcome}>
            <div className={styles.welcomeEyebrow}>Service Center Community Profile</div>
            <h1>
              Welcome to the <span>{scName}</span> Community Profile
            </h1>
            <div className={styles.welcomeSub}>{subtitle}</div>
            {vision && (
              <div className={styles.vision}>
                <p>&ldquo;{vision}&rdquo;</p>
                <div className={styles.visionAuthor}>Service Center Vision</div>
              </div>
            )}
          </div>

          <div className={styles.content}>
            <section className={styles.card}>
              <h2 className={styles.cardTitle}>Community Gallery</h2>
              <PhotoGallery photos={photos} tall />
            </section>

            <section className={styles.card}>
              <h2 className={styles.cardTitle}>Land Cover — Aggregated Across All Communities</h2>
              <LandCoverGrid land={land} sqMi={sqMi} />
            </section>

            <section className={styles.card}>
              <h2 className={styles.cardTitle}>IAC Viability Index</h2>
              <div className={styles.scroll}>
                <table className={styles.table}>
                  <thead>
                    <tr>
                      <th>Index</th>
                      <th>{isIac ? "Full IAC" : scName}</th>
                      <th>Trend</th>
                      <th>Peer Avg</th>
                      <th>IAC Avg</th>
                    </tr>
                  </thead>
                  <tbody>
                    {VIABILITY_ROWS.map((group) => (
                      <ViabilityGroup key={group.key} group={group} scores={viability} />
                    ))}
                    <tr className={styles.sectionRow}>
                      <td colSpan={4}>Final Viability Index Score</td>
                      <td>{viability?.final ?? "TBD"}</td>
                    </tr>
                  </tbody>
                </table>
              </div>
              {viability && <p className={styles.note}>{viability.source}</p>}
            </section>

            <section className={styles.card}>
              <h2 className={styles.cardTitle}>Jurisdiction Table</h2>
              <table className={styles.table}>
                <thead>
                  <tr>
                    <th>System Group</th>
                    <th>Federal</th>
                    <th>State</th>
                    <th>Local</th>
                    <th>Total</th>
                  </tr>
                </thead>
                <tbody>
                  {JURISDICTION.map(([group, ...cells]) => (
                    <tr key={group}>
                      <td>{group}</td>
                      {cells.map((c, i) => (
                        <td key={i}>{c}</td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </section>
          </div>
        </main>
      </div>
      <footer className={styles.footer}>
        Information Age Community · Tele-Commuter Resources · 2026
      </footer>
    </div>
  );
}

function Stat({ label, value, sub }: { label: string; value: string; sub?: string }) {
  return (
    <div className={styles.stat}>
      <dt>{label}</dt>
      <dd>
        {value}
        {sub && <small>{sub}</small>}
      </dd>
    </div>
  );
}

function LandCoverGrid({ land, sqMi }: { land: LandCoverTotals; sqMi: number }) {
  return (
    <div className={styles.landGrid}>
      <div className={styles.landTotal}>
        <span>Total Area</span>
        <strong>{fmt(land.totalAcres)}</strong>
        <span>acres · {fmt(sqMi)} sq mi</span>
      </div>
      {land.totals.map(([name, acres]) => {
        const pct = land.totalAcres > 0 ? (acres / land.totalAcres) * 100 : 0;
        if (Number(pct.toFixed(1)) < 0.1) return null;
        return (
          <div key={name} className={styles.landItem}>
            <div className={styles.landName}>{name}</div>
            <div className={styles.landPct}>{pct.toFixed(1)}%</div>
            <div className={styles.landAcres}>{fmt(acres)} ac</div>
            <ProgressBar className={styles.landBar} percent={pct} height={5} />
          </div>
        );
      })}
    </div>
  );
}

function ViabilityGroup({
  group,
  scores,
}: {
  group: (typeof VIABILITY_ROWS)[number];
  scores: ViabilityScores | null;
}) {
  const data = scores?.groups[group.key];
  return (
    <>
      <tr className={styles.sectionRow}>
        <td colSpan={5}>
          {group.label} {data?.summary}
        </td>
      </tr>
      {group.rows.map(([id, label]) => (
        <tr key={id}>
          <td>{label}</td>
          <td>{data?.scores[id] ?? "TBD"}</td>
          <td>—</td>
          <td>TBD</td>
          <td>TBD</td>
        </tr>
      ))}
    </>
  );
}
