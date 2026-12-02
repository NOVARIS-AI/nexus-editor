import { supabase } from "../lib/supabase";

export type TikTokConnection = {
  connected: boolean;
  profile: { openId: string; displayName: string; avatarUrl: string } | null;
  grantedScopes: string[];
};
export type TikTokVideo = {
  id: string; title: string; duration: number; coverImageUrl: string;
  shareUrl: string; embedLink: string; createTime: number;
};
export async function tiktokApi<T = any>(path: string, method = "GET", body?: unknown): Promise<T> {
  if (!supabase) throw new Error("Sign in and configure your NEXUS account before connecting TikTok.");
  const { data } = await supabase.auth.getSession();
  const token = data.session?.access_token;
  if (!token) throw new Error("Sign in to NEXUS first.");
  const response = await fetch(path, {
    method,
    headers: { Authorization: "Bearer " + token, ...(body === undefined ? {} : { "Content-Type": "application/json" }) },
    ...(body === undefined ? {} : { body: JSON.stringify(body) })
  });
  const payload = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(payload.error || "TikTok could not complete this request.");
  return payload as T;
}
export const loadTikTokConnection = () => tiktokApi<TikTokConnection>("/api/tiktok/connection");
export const loadTikTokVideos = () => tiktokApi<{videos:TikTokVideo[];hasMore:boolean}>("/api/tiktok/videos");
export async function startTikTokConnect() {
  const result = await tiktokApi<{authorizationUrl:string}>("/api/tiktok/connect","POST",{});
  if (!result.authorizationUrl) throw new Error("TikTok did not return an authorization page.");
  window.location.assign(result.authorizationUrl);
}
