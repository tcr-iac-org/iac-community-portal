import type { Metadata } from "next";
import { ServiceCenterProfile } from "@/components/profile/ServiceCenterProfile";
import { getCommunities } from "@/lib/data/communities";

export const metadata: Metadata = { title: "Full Community Report" };

/** The IAC-wide report: every community across every Service Center. */
export default async function IacProfilePage() {
  return (
    <div data-theme="earth">
      <ServiceCenterProfile scope="iac" communities={await getCommunities()} />
    </div>
  );
}
