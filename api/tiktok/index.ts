import { authenticate, getConfig, methodOnly, sendJson, supabaseRest } from "../../server/social-api.js";

const env = (globalThis as any).process?.env || {};
const TOKEN_URL = "https://open.tiktokapis.com/v2/oauth/token/";
const API_BASE = "https://open.tiktokapis.com";
const MAX_VIDEO_BYTES = 500 * 1024 * 1024;
const CHUNK_BYTES = 10 * 1024 * 1024;
const REQUIRED_DEFAULT_SCOPES = ["user.info.basic", "video.list", "video.publish", "video.upload"];

function config() {
  return {
    clientKey: String(env.TIKTOK_CLIENT_KEY || ""),
    clientSecret: String(env.TIKTOK_CLIENT_SECRET || ""),
    redirectUri: String(env.TIKTOK_REDIRECT_URI || ""),
    encryptionKey: String(env.TIKTOK_TOKEN_ENCRYPTION_KEY || ""),
    returnUrl: String(env.TIKTOK_APP_RETURN_URL || "https://nexus-studio-app.schoolershubit5.workers.dev/?tiktok=")
  };
}
function configured() {
  const c = config();
  return Boolean(c.clientKey && c.clientSecret && c.redirectUri && c.encryptionKey && getConfig().supabaseUrl && getConfig().serviceKey);
}
function b64(bytes: Uint8Array) {
  let binary = "";
  bytes.forEach(value => { binary += String.fromCharCode(value); });
  return btoa(binary);
}
function unb64(value: string) {
  const binary = atob(value.replace(/-/g, "+").replace(/_/g, "/"));
  return Uint8Array.from(binary, char => char.charCodeAt(0));
}
async function encryptionKey() {
  const raw = unb64(config().encryptionKey);
  if (raw.length !== 32) throw new Error("TikTok token encryption key must be a base64-encoded 256-bit key.");
  return crypto.subtle.importKey("raw", raw, "AES-GCM", false, ["encrypt", "decrypt"]);
}
async function encryptTokens(tokens: unknown) {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const key = await encryptionKey();
  const cipher = await crypto.subtle.encrypt({ name: "AES-GCM", iv }, key, new TextEncoder().encode(JSON.stringify(tokens)));
  return { token_ciphertext: b64(new Uint8Array(cipher)), token_iv: b64(iv), token_key_version: 1 };
}
async function decryptTokens(row: any) {
  const key = await encryptionKey();
  const plain = await crypto.subtle.decrypt({ name: "AES-GCM", iv: unb64(row.token_iv) }, key, unb64(row.token_ciphertext));
  return JSON.parse(new TextDecoder().decode(plain));
}
async function sha256(value: string) {
  const hash = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value));
  return Array.from(new Uint8Array(hash)).map(value => value.toString(16).padStart(2, "0")).join("");
}
function randomToken() {
  return b64(crypto.getRandomValues(new Uint8Array(32))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}
function scopesOf(value: unknown): string[] {
  if (Array.isArray(value)) return value.map(String);
  return String(value || "").split(/[ ,]+/).filter(Boolean);
}
function assertTikTokOk(payload: any) {
  const error = payload?.error || payload?.data?.error;
  if (error && error.code && error.code !== "ok") throw new Error(error.message || "TikTok could not complete the request.");
  if (payload?.message && payload.message !== "success" && payload?.data?.error_code) throw new Error(payload.description || payload.message);
  return payload?.data || payload;
}
async function tiktokRequest(path: string, token: string, body?: unknown, method = "POST") {
  const response = await fetch(API_BASE + path, {
    method,
    headers: { Authorization: "Bearer " + token, "Content-Type": "application/json; charset=UTF-8" },
    ...(body === undefined ? {} : { body: JSON.stringify(body) })
  });
  const payload = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(payload?.error?.message || payload?.data?.error?.message || "TikTok API request failed (" + response.status + ").");
  return assertTikTokOk(payload);
}
async function exchangeToken(form: URLSearchParams) {
  const response = await fetch(TOKEN_URL, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: form.toString()
  });
  const payload = await response.json().catch(() => ({}));
  if (!response.ok || payload?.error || payload?.data?.error_code) throw new Error(payload?.error_description || payload?.error?.message || "TikTok account authorization failed.");
  return payload?.data || payload;
}
async function connectionFor(userId: string) {
  const rows = await supabaseRest("tiktok_connections?select=*&user_id=eq." + encodeURIComponent(userId) + "&limit=1");
  return rows?.[0] || null;
}
async function accessFor(userId: string) {
  const row = await connectionFor(userId);
  if (!row || row.revoked_at) throw new Error("Connect your TikTok account first.");
  let tokens = await decryptTokens(row);
  if (Number(row.access_expires_at ? Date.parse(row.access_expires_at) : 0) < Date.now() + 5 * 60 * 1000) {
    if (!tokens.refresh_token) throw new Error("Your TikTok connection expired. Connect it again.");
    const c = config();
    const refreshed = await exchangeToken(new URLSearchParams({
      client_key: c.clientKey, client_secret: c.clientSecret,
      grant_type: "refresh_token", refresh_token: tokens.refresh_token
    }));
    tokens = { ...tokens, ...refreshed };
    const encrypted = await encryptTokens(tokens);
    await supabaseRest("tiktok_connections?user_id=eq." + encodeURIComponent(userId), {
      method: "PATCH", body: JSON.stringify({
        ...encrypted, access_expires_at: new Date(Date.now() + Number(tokens.expires_in || 86400) * 1000).toISOString(),
        refresh_expires_at: new Date(Date.now() + Number(tokens.refresh_expires_in || 31536000) * 1000).toISOString(),
        granted_scopes: scopesOf(tokens.scope), updated_at: new Date().toISOString()
      })
    });
  }
  return { row, tokens };
}
function redirect(res: any, target: string) {
  res.status(302).setHeader("Location", target).setHeader("Cache-Control", "no-store").end();
}
function callbackReturn(status: string) {
  const base = config().returnUrl;
  return base + encodeURIComponent(status);
}
async function currentCreatorInfo(token: string) {
  return tiktokRequest("/v2/post/publish/creator_info/query/", token, {});
}

export default async function handler(req: any, res: any) {
  const path = new URL(String(req.url || "https://nexus.invalid")).pathname;
  const c = config();
  if (!configured() && path !== "/api/tiktok/connection") {
    return sendJson(res, 503, { error: "TikTok integration is not configured on the NEXUS server yet." });
  }

  try {
    if (path === "/api/tiktok/connect") {
      if (!methodOnly(req, res, "POST")) return;
      const user = await authenticate(req);
      if (!user) return sendJson(res, 401, { error: "Sign in to NEXUS before connecting TikTok." });
      const state = randomToken();
      const stateHash = await sha256(state);
      const expiresAt = new Date(Date.now() + 10 * 60 * 1000).toISOString();
      await supabaseRest("tiktok_oauth_states", {
        method: "POST", headers: { Prefer: "return=minimal" },
        body: JSON.stringify({ state_hash: stateHash, user_id: user.id, expires_at: expiresAt })
      });
      const requested = scopesOf(env.TIKTOK_REQUESTED_SCOPES || REQUIRED_DEFAULT_SCOPES.join(","));
      const authUrl = new URL("https://www.tiktok.com/v2/auth/authorize/");
      authUrl.searchParams.set("client_key", c.clientKey);
      authUrl.searchParams.set("scope", requested.join(","));
      authUrl.searchParams.set("response_type", "code");
      authUrl.searchParams.set("redirect_uri", c.redirectUri);
      authUrl.searchParams.set("state", state);
      return sendJson(res, 200, { authorizationUrl: authUrl.toString(), requestedScopes: requested });
    }

    if (path === "/api/tiktok/callback") {
      if (!methodOnly(req, res, "GET")) return;
      const query = req.query || {};
      if (query.error) return redirect(res, callbackReturn("denied"));
      const state = String(query.state || "");
      const code = String(query.code || "");
      if (!state || !code) return redirect(res, callbackReturn("invalid"));
      const stateHash = await sha256(state);
      const states = await supabaseRest("tiktok_oauth_states?select=user_id,state_hash&state_hash=eq." + encodeURIComponent(stateHash) + "&expires_at=gt." + encodeURIComponent(new Date().toISOString()) + "&limit=1");
      const pending = states?.[0];
      if (!pending) return redirect(res, callbackReturn("expired"));
      await supabaseRest("tiktok_oauth_states?state_hash=eq." + encodeURIComponent(stateHash), { method: "DELETE" });
      const tokens = await exchangeToken(new URLSearchParams({
        client_key: c.clientKey, client_secret: c.clientSecret, code,
        grant_type: "authorization_code", redirect_uri: c.redirectUri
      }));
      if (!tokens.access_token || !tokens.open_id) throw new Error("TikTok did not return an account token.");
      const profile = await tiktokRequest("/v2/user/info/?fields=open_id,display_name,avatar_url", tokens.access_token, undefined, "GET").catch(() => ({}));
      const encrypted = await encryptTokens(tokens);
      await supabaseRest("tiktok_connections?on_conflict=user_id", {
        method: "POST", headers: { Prefer: "resolution=merge-duplicates,return=minimal" },
        body: JSON.stringify({
          user_id: pending.user_id, open_id: tokens.open_id, ...encrypted,
          granted_scopes: scopesOf(tokens.scope),
          display_name: profile.display_name || "",
          avatar_url: profile.avatar_url || "",
          access_expires_at: new Date(Date.now() + Number(tokens.expires_in || 86400) * 1000).toISOString(),
          refresh_expires_at: new Date(Date.now() + Number(tokens.refresh_expires_in || 31536000) * 1000).toISOString(),
          revoked_at: null, updated_at: new Date().toISOString()
        })
      });
      return redirect(res, callbackReturn("connected"));
    }

    if (path === "/api/tiktok/connection" && req.method === "DELETE") {
      const user = await authenticate(req);
      if (!user) return sendJson(res, 401, { error: "Sign in to disconnect TikTok." });
      const row = await connectionFor(user.id);
      if (row) {
        try {
          const tokens = await decryptTokens(row);
          await fetch(API_BASE + "/v2/oauth/revoke/", {
            method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" },
            body: new URLSearchParams({ client_key: c.clientKey, client_secret: c.clientSecret, token: tokens.access_token }).toString()
          });
        } catch { /* Local credential deletion is still required if remote revocation is unavailable. */ }
        await supabaseRest("tiktok_connections?user_id=eq." + encodeURIComponent(user.id), { method: "DELETE" });
      }
      return sendJson(res, 200, { connected: false });
    }

    if (path === "/api/tiktok/connection") {
      if (!methodOnly(req, res, "GET")) return;
      const user = await authenticate(req);
      if (!user) return sendJson(res, 401, { error: "Sign in to view your TikTok connection." });
      const row = await connectionFor(user.id);
      return sendJson(res, 200, { connected: Boolean(row && !row.revoked_at), profile: row && !row.revoked_at ? { openId: row.open_id, displayName: row.display_name, avatarUrl: row.avatar_url } : null, grantedScopes: row?.granted_scopes || [] });
    }

    if (path === "/api/tiktok/connection" && req.method === "DELETE") {
      const user = await authenticate(req);
      if (!user) return sendJson(res, 401, { error: "Sign in to disconnect TikTok." });
      const row = await connectionFor(user.id);
      if (row) {
        try {
          const tokens = await decryptTokens(row);
          await fetch(API_BASE + "/v2/oauth/revoke/", {
            method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" },
            body: new URLSearchParams({ client_key: c.clientKey, client_secret: c.clientSecret, token: tokens.access_token }).toString()
          });
        } catch { /* Local credential deletion is still required if remote revocation is unavailable. */ }
        await supabaseRest("tiktok_connections?user_id=eq." + encodeURIComponent(user.id), { method: "DELETE" });
      }
      return sendJson(res, 200, { connected: false });
    }

    const user = await authenticate(req);
    if (!user) return sendJson(res, 401, { error: "Sign in to use TikTok with NEXUS." });
    if (path === "/api/tiktok/profile") {
      if (!methodOnly(req, res, "GET")) return;
      const { tokens } = await accessFor(user.id);
      const profile = await tiktokRequest("/v2/user/info/?fields=open_id,display_name,avatar_url", tokens.access_token, undefined, "GET");
      return sendJson(res, 200, { profile: { openId: profile.open_id, displayName: profile.display_name, avatarUrl: profile.avatar_url } });
    }
    if (path === "/api/tiktok/videos") {
      if (!methodOnly(req, res, "GET")) return;
      const { tokens } = await accessFor(user.id);
      const data = await tiktokRequest("/v2/video/list/?fields=id,title,video_description,duration,cover_image_url,share_url,embed_link,create_time", tokens.access_token, { max_count: 20 });
      return sendJson(res, 200, { videos: (data.videos || []).map((video: any) => ({
        id: String(video.id), title: String(video.title || video.video_description || "TikTok video"),
        duration: Number(video.duration || 0), coverImageUrl: video.cover_image_url || "",
        shareUrl: video.share_url || "", embedLink: video.embed_link || "",
        createTime: Number(video.create_time || 0)
      })), hasMore: Boolean(data.has_more), cursor: data.cursor || null });
    }
    if (path === "/api/tiktok/creator-info") {
      if (!methodOnly(req, res, "POST")) return;
      const { tokens } = await accessFor(user.id);
      const data = await currentCreatorInfo(tokens.access_token);
      return sendJson(res, 200, { creator: {
        username: data.creator_username || "", nickname: data.creator_nickname || "",
        avatarUrl: data.creator_avatar_url || "",
        privacyOptions: data.privacy_level_options || [],
        commentDisabled: Boolean(data.comment_disabled),
        duetDisabled: Boolean(data.duet_disabled),
        stitchDisabled: Boolean(data.stitch_disabled),
        maxVideoDurationSeconds: Number(data.max_video_post_duration_sec || 0)
      } });
    }
    if (path === "/api/tiktok/publish/direct/init" || path === "/api/tiktok/publish/draft/init") {
      if (!methodOnly(req, res, "POST")) return;
      const { tokens, row } = await accessFor(user.id);
      const direct = path.endsWith("/direct/init");
      const neededScope = direct ? "video.publish" : "video.upload";
      if (!scopesOf(row.granted_scopes).includes(neededScope)) return sendJson(res, 403, { error: "This TikTok connection has not granted " + neededScope + ". Reconnect after TikTok approves the scope." });
      const body = typeof req.body === "string" ? JSON.parse(req.body) : (req.body || {});
      const videoSize = Number(body.videoSize);
      if (!Number.isSafeInteger(videoSize) || videoSize <= 0 || videoSize > MAX_VIDEO_BYTES) return sendJson(res, 413, { error: "TikTok uploads must be between 1 byte and 500 MB." });
      const title = String(body.caption || "").slice(0, 2200);
      const chunkSize = Math.min(CHUNK_BYTES, videoSize);
      const totalChunkCount = Math.ceil(videoSize / chunkSize);
      const source_info = { source: "FILE_UPLOAD", video_size: videoSize, chunk_size: chunkSize, total_chunk_count: totalChunkCount };
      let endpoint = "/v2/post/publish/inbox/video/init/";
      let payload: any = { source_info };
      if (direct) {
        const creator = await currentCreatorInfo(tokens.access_token);
        const privacy = String(body.privacyLevel || "");
        if (!(creator.privacy_level_options || []).includes(privacy)) return sendJson(res, 400, { error: "Choose a privacy option returned by TikTok's current creator information." });
        payload = { post_info: {
          title, privacy_level: privacy,
          disable_comment: body.allowComments === false || creator.comment_disabled === true,
          disable_duet: body.allowDuet === false || creator.duet_disabled === true,
          disable_stitch: body.allowStitch === false || creator.stitch_disabled === true
        }, source_info };
        endpoint = "/v2/post/publish/video/init/";
      }
      const result = await tiktokRequest(endpoint, tokens.access_token, payload);
      if (!result.publish_id || !result.upload_url) throw new Error("TikTok did not return an upload session.");
      await supabaseRest("tiktok_publish_jobs", {
        method: "POST", headers: { Prefer: "return=minimal" },
        body: JSON.stringify({ user_id: user.id, publish_id: result.publish_id, mode: direct ? "direct" : "draft", status: "uploading" })
      });
      return sendJson(res, 201, { publishId: result.publish_id, uploadUrl: result.upload_url, chunkSize, totalChunkCount, mode: direct ? "direct" : "draft" });
    }
    if (path === "/api/tiktok/publish/status") {
      if (!methodOnly(req, res, "POST")) return;
      const body = typeof req.body === "string" ? JSON.parse(req.body) : (req.body || {});
      const publishId = String(body.publishId || "");
      if (!publishId || publishId.length > 180) return sendJson(res, 400, { error: "A valid TikTok publish reference is required." });
      const jobs = await supabaseRest("tiktok_publish_jobs?select=publish_id,mode,status&user_id=eq." + encodeURIComponent(user.id) + "&publish_id=eq." + encodeURIComponent(publishId) + "&limit=1");
      if (!jobs?.[0]) return sendJson(res, 404, { error: "This TikTok upload does not belong to your NEXUS account." });
      const { tokens } = await accessFor(user.id);
      const data = await tiktokRequest("/v2/post/publish/status/fetch/", tokens.access_token, { publish_id: publishId });
      const status = String(data.status || "PROCESSING");
      await supabaseRest("tiktok_publish_jobs?publish_id=eq." + encodeURIComponent(publishId) + "&user_id=eq." + encodeURIComponent(user.id), {
        method: "PATCH", body: JSON.stringify({ status, updated_at: new Date().toISOString() })
      });
      return sendJson(res, 200, { publishId, mode: jobs[0].mode, status, publicPostIds: data.publicaly_available_post_id || data.publicly_available_post_id || [], failReason: data.fail_reason || "", uploadedBytes: Number(data.uploaded_bytes || 0) });
    }
    return sendJson(res, 404, { error: "TikTok endpoint not found." });
  } catch (error) {
    return sendJson(res, 500, { error: error instanceof Error ? error.message : "TikTok request failed." });
  }
}
