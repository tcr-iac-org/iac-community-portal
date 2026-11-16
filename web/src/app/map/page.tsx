import { withUrlData } from "@/components/ui/PageLoading";
import type { Metadata } from "next";
import { IacMapLoader } from "@/components/maps/loaders";
import { getScLocations } from "@/lib/data/service-centers";

export const metadata: Metadata = { title: "Find Your Community" };

/** Find Your Community search + national map. ?view=map opens straight onto the map. */
async function MapPage({ searchParams }: PageProps<"/map">) {
  const [{ view }, locations] = await Promise.all([searchParams, getScLocations()]);
  return <IacMapLoader locations={locations} startOnMap={view === "map"} />;
}

export default withUrlData(MapPage);
