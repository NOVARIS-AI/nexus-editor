import { getConfig, methodOnly, sendJson } from "../server/social-api.js";

/**
 * Returns only the public browser credentials. Never expose the service-role key.
 */
export default function handler(req: any, res: any, workerEnv: Record<string, unknown> = {}) {
  if (!methodOnly(req, res, "GET")) return;
  const config = getConfig(workerEnv);
  const configured = Boolean(config.supabaseUrl && config.anonKey);
  res.setHeader("Cache-Control", "no-store");
  res.setHeader("Vary", "Accept");
  return sendJson(res, 200, {
    configured,
    supabaseUrl: configured ? config.supabaseUrl : "",
    supabasePublishableKey: configured ? config.anonKey : ""
  });
}
