import { withUrlData } from "@/components/ui/PageLoading";
import type { Metadata } from "next";
import { NeighborhoodMapLoader } from "@/components/maps/loaders";
import type { CenterSummary } from "@/components/maps/NeighborhoodMap";
import { ComingSoon } from "@/components/ui/ComingSoon";
import loading from "@/components/ui/page-status.module.css";
import { getCommunitiesByZip } from "@/lib/data/communities";
import {
  getScClassifications,
  getScLocations,
  getServiceCenter,
  getServiceCenters,
} from "@/lib/data/service-centers";
import { firstParam } from "@/lib/params";

type Props = PageProps<"/service-centers/[scid]/map">;

export const metadata: Metadata = { title: "Neighbourhood Map" };

/**
 * A Service Center's community map (legacy files/neighborhood-map.html).
 * ?zip= highlights a community, ?view=neighborhood zooms in tighter and
 * ?pop=1 opens on the Population Change indicator.
 */
async function NeighborhoodMapPage({ params, searchParams }: Props) {
  const { scid } = await params;
  const sp = await searchParams;
  const sc = await getServiceCenter(scid);

  if (!sc || sc.zips.length < 2) {
    return (
      <main className={loading.loading}>
        <ComingSoon icon="🗺️" title={sc ? `${sc.name} — Coming Soon` : "Coming Soon"}>
          The neighbourhood map for this Service Center is being prepared.
        </ComingSoon>
      </main>
    );
  }

  const [communities, locations, classifications, centers] = await Promise.all([
    getCommunitiesByZip(sc.zips.map((z) => z.zip)),
    getScLocations(),
    getScClassifications(),
    getServiceCenters(),
  ]);
  const summaries: Record<string, CenterSummary> = Object.fromEntries(
    Object.entries(centers).map(([id, c]) => [
      id,
      { name: c.name, zips: c.zips.map((z) => z.zip) },
    ]),
  );

  return (
    <NeighborhoodMapLoader
      scid={scid}
      selectedZip={firstParam(sp.zip) ?? ""}
      neighborhoodView={firstParam(sp.view) === "neighborhood"}
      startInPopChange={firstParam(sp.pop) === "1"}
      serviceCenter={sc}
      communities={communities}
      locations={locations}
      classifications={classifications}
      centers={summaries}
    />
  );
}

export default withUrlData(NeighborhoodMapPage);
