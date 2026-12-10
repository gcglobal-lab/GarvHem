import { z } from "zod";
import { handler, json } from "@/lib/api";
import { requireUser } from "@/lib/auth/guards";
import { workspaceMessages } from "@/server/workspace-work";
import { workspaceAccess } from "@/server/workspaces";

const seq = z.coerce.number().int().min(0).max(2_147_483_647).optional().catch(undefined);
const query = z.object({ after: seq, before: seq });

/** Polled while a conversation is open: one access check and one indexed read. */
export const GET = handler(
  "workspace.messages",
  async (req: Request, { params }: { params: Promise<{ id: string }> }) => {
    const user = await requireUser({ allowClient: true });
    const access = await workspaceAccess(user, (await params).id);
    const q = query.parse(Object.fromEntries(new URL(req.url).searchParams));
    return json(await workspaceMessages(access, user, q));
  },
);
