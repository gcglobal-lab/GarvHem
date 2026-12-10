import type { Metadata } from "next";
import { formatInTimeZone } from "date-fns-tz";
import { Handshake } from "lucide-react";
import { redirect } from "next/navigation";
import { ClientMap } from "@/components/portal/clients/client-map";
import { PageHeader } from "@/components/portal/page-header";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/misc";
import { requirePageUser } from "@/lib/auth/guards";
import { getSettings } from "@/server/settings";
import { clientMap, homeWorkspaceId } from "@/server/workspaces";

export const metadata: Metadata = { title: "Home" };

/** Where everyone lands: admins on the map of clients, clients and employees in their own base. */
export default async function PortalHome() {
  const user = await requirePageUser({ allowClient: true });
  if (user.permissions.has("workspaces.manage")) return <ClientMap data={await clientMap()} />;
  const workspaceId = await homeWorkspaceId(user.id);
  if (workspaceId) redirect(`/portal/w/${workspaceId}`);

  const { company } = await getSettings();
  const hour = Number(formatInTimeZone(new Date(), company.timezone, "H"));
  const greeting = hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";
  return (
    <>
      <PageHeader title={`${greeting}, ${user.name.split(" ")[0]}`} />
      <Card>
        <EmptyState
          icon={Handshake}
          title="You are not with a client yet"
          description="As soon as your administrator attaches you to one, your project opens here."
          className="py-14"
        />
      </Card>
    </>
  );
}
