import { handler } from "@/lib/api";
import { requireUser } from "@/lib/auth/guards";
import { enforceLimit } from "@/lib/rate-limit";
import { assertSameOrigin } from "@/lib/request";
import { announceTyping } from "@/server/workspace-work";
import { workspaceAccess } from "@/server/workspaces";

/** "Is typing": the browser calls this at most every few seconds while someone writes. */
export const POST = handler(
  "workspace.typing",
  async (req: Request, { params }: { params: Promise<{ id: string }> }) => {
    assertSameOrigin(req);
    const user = await requireUser({ allowClient: true });
    await enforceLimit(`typing:${user.id}`, 30, 60);
    await announceTyping(await workspaceAccess(user, (await params).id), user);
    return new Response(null, { status: 204, headers: { "Cache-Control": "no-store" } });
  },
);
