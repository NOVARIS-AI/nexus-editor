import { authenticate, getConfig, methodOnly, sendJson, supabaseRest } from "../../server/social-api.js";

export default async function handler(req: any, res: any) {
  if (!methodOnly(req, res, "POST")) return;
  try {
    const user = await authenticate(req);
    if (!user) return sendJson(res, 401, { error: "Sign in to request account deletion." });
    const body = typeof req.body === "string" ? JSON.parse(req.body) : (req.body || {});
    if (String(body.confirmation || "") !== "DELETE") {
      return sendJson(res, 400, { error: "Type DELETE to confirm your request." });
    }
    const config = getConfig();
    if (!config.supabaseUrl || !config.serviceKey) {
      return sendJson(res, 503, { error: "Account deletion requests are not configured yet. Please contact NEXUS support." });
    }
    const existing = await supabaseRest(
      "account_deletion_requests?select=id,status&user_id=eq." + encodeURIComponent(user.id) +
      "&status=in.(pending,in_review)&limit=1"
    );
    if (existing?.[0]) {
      return sendJson(res, 200, { accepted: true, requestId: existing[0].id, status: existing[0].status, alreadyPending: true });
    }
    const created = await supabaseRest("account_deletion_requests", {
      method: "POST",
      headers: { Prefer: "return=representation" },
      body: JSON.stringify({ user_id: user.id, account_email: user.email || "", status: "pending" })
    });
    const request = created?.[0];
    if (!request?.id) throw new Error("The deletion request could not be saved.");
    return sendJson(res, 202, {
      accepted: true,
      requestId: request.id,
      status: "pending",
      message: "Your request has been securely recorded for account-owner review. Your account remains active until deletion is completed."
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "";
    if (/duplicate key|unique constraint/i.test(message)) {
      return sendJson(res, 200, { accepted: true, alreadyPending: true, status: "pending" });
    }
    return sendJson(res, 500, { error: "NEXUS could not record your deletion request. Please try again later." });
  }
}
