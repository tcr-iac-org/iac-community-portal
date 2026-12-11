import { withUrlData } from "@/components/ui/PageLoading";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ServiceCenterProfile } from "@/components/profile/ServiceCenterProfile";
import { getCommunitiesForServiceCenter } from "@/lib/data/communities";
import { getServiceCenter, getViabilityScores } from "@/lib/data/service-centers";
import { firstParam } from "@/lib/params";

export async function generateMetadata({
  params,
}: PageProps<"/service-centers/[scid]/profile">): Promise<Metadata> {
  const sc = await getServiceCenter((await params).scid);
  return { title: sc ? sc.name : "Service Center Profile" };
}

async function ServiceCenterProfilePage({
  params,
  searchParams,
}: PageProps<"/service-centers/[scid]/profile">) {
  const { scid } = await params;
  const zip = firstParam((await searchParams).zip);
  const [communities, viability] = await Promise.all([
    getCommunitiesForServiceCenter(scid),
    getViabilityScores(scid),
  ]);
  if (!communities.length) notFound();
  return (
    <ServiceCenterProfile
      scope="service-center"
      scid={scid}
      zip={zip}
      communities={communities}
      viability={viability}
    />
  );
}

export default withUrlData(ServiceCenterProfilePage);
