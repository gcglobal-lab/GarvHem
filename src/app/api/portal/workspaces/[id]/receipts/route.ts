import { parseInput } from "@/lib/action";
import { handler, json, readJson } from "@/lib/api";
import { requireUser } from "@/lib/auth/guards";
import { enforceLimit } from "@/lib/rate-limit";
import { assertSameOrigin } from "@/lib/request";
import { workspaceReceiptSchema } from "@/lib/validators/workspaces";
import { recordReceipt } from "@/server/workspace-work";
import { workspaceAccess } from "@/server/workspaces";

/**
 * "Received up to n, read up to m". A route rather than a Server Action: actions run one at a time in the
 * browser, and a receipt must never wait behind a message being sent.
 */
export const POST = handler(
  "workspace.receipt",
  async (req: Request, { params }: { params: Promise<{ id: string }> }) => {
    assertSameOrigin(req);
    const user = await requireUser({ allowClient: true });
    await enforceLimit(`receipt:${user.id}`, 240, 60);
    const access = await workspaceAccess(user, (await params).id);
    await recordReceipt(access, user, parseInput(workspaceReceiptSchema, await readJson(req, 1_000)));
    return json({ ok: true });
  },
);
