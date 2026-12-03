import { getConfig, methodOnly, sendJson } from "../server/social-api.js";

/**
 * Returns only the Supabase browser credentials. The publishable/anon key is
 * designed to be public; the service-role key is never included here.
 */
export default function handler(req: any, res: any) {
  if (!methodOnly(req, res, "GET")) return;
  const config = getConfig();
  res.setHeader("Cache-Control", "no-store");
  res.setHeader("Vary", "Accept");
  const configured = Boolean(config.supabaseUrl && config.anonKey);
  return sendJson(res, 200, {
    configured,
    supabaseUrl: configured ? config.supabaseUrl : "",
    supabasePublishableKey: configured ? config.anonKey : ""
  });
}
