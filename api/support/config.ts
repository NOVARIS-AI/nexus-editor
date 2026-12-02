import { getConfig, methodOnly, sendJson } from "../../server/social-api.js";

export default async function handler(req: any, res: any) {
  if (!methodOnly(req, res, "GET")) return;
  const config = getConfig();
  return sendJson(res, 200, {
    supportEmail: config.supportEmail || "",
    privacyEmail: config.privacyEmail || config.supportEmail || "",
    configured: Boolean(config.supportEmail || config.privacyEmail)
  });
}
