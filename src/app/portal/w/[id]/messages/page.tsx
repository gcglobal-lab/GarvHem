import type { Metadata } from "next";
import { MessagePanel } from "@/components/portal/workspace/message-panel";
import { Card } from "@/components/ui/card";
import { requirePageUser } from "@/lib/auth/guards";
import { orNotFound } from "@/lib/page";
import { workspaceMessages } from "@/server/workspace-work";
import { workspaceAccess } from "@/server/workspaces";

export const metadata: Metadata = { title: "Messages" };

const PLACEHOLDER = {
  CLIENT: "Write to your team or GARVHEM support",
  TEAM: "Write to the client and your team",
  ADMIN: "Write as GARVHEM",
} as const;

export default async function WorkspaceMessagesPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requirePageUser({ allowClient: true });
  const access = await orNotFound(workspaceAccess(user, (await params).id));
  return (
    <Card>
      <MessagePanel
        key={access.id}
        workspaceId={access.id}
        initial={await workspaceMessages(access, user)}
        side={access.as === "ADMIN" ? "GARVHEM" : access.as}
        placeholder={PLACEHOLDER[access.as]}
        readOnly={access.ended}
      />
    </Card>
  );
}
