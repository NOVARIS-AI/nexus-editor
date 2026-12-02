# NEXUS EDITOR × TikTok — implementation plan

Status: core web implementation committed; database migration, Worker secrets, TikTok product/scope approval, sandbox verification and Content Posting API audit remain release gates. This does not claim TikTok has approved the app or any scope.

## Product scope selected

- Integration scope: all eligible TikTok creator integrations.
- Publishing: both Direct Post and Upload-to-Inbox draft.
- Keep TikTok publishing separate from NEXUS Community publishing. TikTok posts must never be inserted into NEXUS `posts` or moderation feeds.
- TikTok account connection is optional. Editing/exporting must continue to work when TikTok is disconnected or unavailable.

## TikTok products and exact permissions

| Capability | TikTok product/API | Requested scope/access | Notes |
|---|---|---|---|
| Connect account | Login Kit (Web OAuth 2.0) | `user.info.basic` | Minimum identity permission; server-side code exchange and refresh |
| Show connected creator profile | Display API | `user.info.basic` | Display name/avatar/open_id only unless extra fields are later justified |
| Show own public videos | Display API | `video.list` | Only the authorizing user's public videos |
| Publish immediately | Content Posting API — Direct Post | `video.publish` | Requires Direct Post configuration, creator-info query, user review and API audit for public visibility |
| Upload as TikTok draft | Content Posting API — Upload | `video.upload` | TikTok notifies the user; they finish editing/posting in TikTok |
| Share from Android | Share Kit / OpenSDK | Product approval + Android app configuration | Native handoff, not a substitute for Content Posting API |
| Inspiration references | Embed Player / oEmbed | No creator OAuth scope | Embed public TikTok content with attribution; do not download/rehost |
| Commercial music trends | TikTok Business API / Commercial Music Library | Business-side access, e.g. approved CML discovery permission | Separate from Login Kit and creator OAuth. Existing audio-worker trend signal only; not a general music export licence |

Do not request `user.info.profile`, `user.info.stats`, `video.manage`, Research API or Commercial Content API unless a separately approved, user-facing requirement is added. Do not request broader access "just in case".

Official references:
- Login Kit: https://developers.tiktok.com/docs/en/login-kit-overview
- Scope reference: https://developers.tiktok.com/docs/en/tiktok-api-scopes
- Display API: https://developers.tiktok.com/doc/display-api-get-started
- Direct Post: https://developers.tiktok.com/docs/en/content-posting-api-get-started
- Upload draft: https://developers.tiktok.com/docs/en/content-posting-api-get-started-upload-content
- Share Kit Android: https://developers.tiktok.com/docs/en/share-kit-android-quickstart-v2
- Embed Player / oEmbed: https://developers.tiktok.com/docs/en/embed-videos

## Implemented in the repository\n\n- Added `api/tiktok/index.ts`: server-side OAuth state, token exchange/refresh, encrypted token storage, connection status/disconnect, profile/videos, creator-info, Direct Post and Inbox draft initialisation, and publish-status polling.\n- Added private-table migration `supabase/migrations/202612020001_tiktok_integration.sql`. It must be applied to the dedicated NEXUS Supabase project before the endpoints can work.\n- Registered TikTok routes in `cloudflare/nexus-app/worker.js`.\n- Added `src/social/TikTokHub.tsx` to the For You page. It shows the connected user’s own videos, official TikTok Player embeds for public references, and chart-backed audio trend signals. TikTok CML appears only when the existing audio worker has its separate TikTok Business credentials.\n- Added `src/social/TikTokPublishPanel.tsx` as a separate TikTok destination in the Studio publish flow. It supports both Direct Post and Inbox draft uploads, live creator privacy settings, chunked transfer and status checks. NEXUS Community publishing remains separate.\n- The For You page automatically opens the TikTok tab after a successful OAuth return.\n- TikTok video uploads use sequential chunks; the final chunk absorbs the remainder in accordance with TikTok’s media transfer guide.\n\nNot implemented yet: native Android Share Kit SDK, because the current TikTok app registration is Web-first and Android product/package approval and native review demo are prerequisites. The current Android system share sheet is not being misrepresented as TikTok Share Kit.\n\n## Existing NEXUS architecture to reuse

- Web app: `src/App.tsx`, React/Vite.
- Cloudflare entry point: `cloudflare/nexus-app/worker.js`.
- API handlers are routed from the Worker through `api/*`.
- Supabase user authentication and trusted server-side Supabase REST helpers exist in `server/social-api.ts`.
- The current `src/social/PublishFlow.tsx` and `src/social/video-upload.ts` publish into NEXUS Community through Cloudflare Stream. They are not TikTok integration and must remain independent.
- Android is a Capacitor app with a native plugin under `native-engine-plugin/android`.

## Backend design

Add dedicated routes under `api/tiktok/` and register them in `cloudflare/nexus-app/worker.js`:

1. `GET /api/tiktok/connect` — require a signed-in NEXUS user; generate cryptographically random OAuth state; store a short-lived, single-use state bound to the NEXUS user; redirect to TikTok OAuth with only the scopes enabled/approved for this app.
2. `GET /api/tiktok/callback` — validate and consume state; exchange the authorization code server-side; retrieve the authorised TikTok open_id; encrypt access and refresh tokens before persistence; redirect back to a fixed NEXUS settings/publish route. Never accept an arbitrary post-login redirect.
3. `GET /api/tiktok/connection` — return connection status and minimal profile data, never tokens.
4. `DELETE /api/tiktok/connection` — revoke TikTok access where supported, delete encrypted credentials and connection metadata.
5. `GET /api/tiktok/profile` and `GET /api/tiktok/videos` — call Display API with the user's token; restrict fields to the minimum needed.
6. `POST /api/tiktok/creator-info` — call creator-info query immediately before preparing Direct Post; return privacy options and creator limits to the UI.
7. `POST /api/tiktok/publish/direct/init` — validate user ownership of the rendered media, caption and settings; initialise Direct Post; return a short-lived upload target and publish ID.
8. `POST /api/tiktok/publish/draft/init` — initialise the inbox upload flow using `video.upload`.
9. `POST /api/tiktok/publish/status` — query status using the publish ID and show a clear state: uploading, processing, published, draft sent, failed, or needs user action.

Use TikTok's documented chunked `FILE_UPLOAD` flow for local rendered files. Use `PULL_FROM_URL` only after NEXUS has a verified TikTok URL prefix and a secure, expiring media URL. Never put TikTok access tokens, client secret, or upload URL in logs or analytics.

## Token and state storage

Add a private Supabase table for TikTok connections and a short-lived OAuth-state table. Enable RLS with no client read/write policies; only the trusted server service role may access them. Store:
- NEXUS user ID and TikTok open_id (unique per NEXUS user + app);
- encrypted access token and refresh token;
- expiry timestamps and granted scopes;
- created/updated/revoked timestamps.

Encrypt tokens server-side with Web Crypto AES-GCM using a dedicated 256-bit `TIKTOK_TOKEN_ENCRYPTION_KEY`. Keep the encryption key and TikTok client secret only in Cloudflare Worker secrets. Rotate encryption keys with a version field and controlled re-encryption migration. Never store raw tokens in browser storage, Supabase client state, URLs, GitHub commits or logs. OAuth state must be random, user-bound, expiring and single-use.

Required Worker secrets (set by the responsible app owner):
- `TIKTOK_CLIENT_KEY`
- `TIKTOK_CLIENT_SECRET`
- `TIKTOK_REDIRECT_URI`
- `TIKTOK_TOKEN_ENCRYPTION_KEY`

Existing Supabase server secrets are also required. Do not ask anyone to paste credentials into chat or commit them.

## Frontend experience

Add a TikTok section to the existing publish/export workflow and account settings, not a separate cluttered creator studio.

- Connection card: Connect, connected account, last refresh, granted capabilities, Disconnect.
- Destination selector: NEXUS Community / TikTok. The destinations are separate.
- TikTok publish mode: Direct Post or Send to TikTok drafts.
- Before Direct Post: fetch fresh creator info; display allowed privacy options and current creator constraints; let the user edit caption and choose settings; require a final explicit Publish confirmation.
- For draft upload: clearly say the upload is sent to TikTok Inbox and the user must open TikTok to finish editing and publish.
- Status card: show upload/processing state and actionable errors. Do not report success until TikTok status confirms it.
- My TikTok: show only the connected user's profile and public videos allowed by Display API.
- Inspiration: use TikTok's supported embed player/oEmbed and preserve attribution/link-back. Embeds are references, not editable imported source media.
- Android: integrate Share Kit with the existing Capacitor native bridge after the Android product configuration and app signing details are approved. Use FileProvider/content URIs and explicit read grants; do not expose private app file paths.

## Media and publishing safeguards

- Render from the current timeline, then validate actual MIME type, size, duration, dimensions and codec against TikTok's current creator/API constraints.
- Do not infer privacy options, duet/stitch/comment permissions or maximum duration. Use the live creator-info response and TikTok's current requirements.
- The Direct Post confirmation must show the destination account, caption, visibility and any enabled interaction settings.
- Respect TikTok's unaudited-client private-only restrictions. Do not claim public posting until TikTok has audited the client and status confirms publication.
- Draft uploads are not completed posts; tell users to continue in TikTok.
- Do not make CML tracks downloadable or exportable as unrestricted NEXUS audio. CML is a TikTok-use rights context, separate from NEXUS audio licensing.
- Handle revocation, expired refresh tokens, denied scopes, rate limits, retries and idempotency without duplicate posts.

## Testing and release gates

1. Unit tests: OAuth state validation/expiry/replay, token encryption/decryption, refresh handling, scope checks, ownership checks, TikTok error parsing, status mapping.
2. API tests with mocked TikTok responses: connect/callback, profile/videos, creator info, direct init, inbox draft init, upload chunks, status, disconnect.
3. Sandbox end-to-end: connect a test account, upload a rendered clip as draft, complete it in TikTok; separately test Direct Post and status polling.
4. Security review: no secrets in client bundle; no raw token logging; user isolation; CSRF protection; fixed callback/redirect URI; rate limits; payload size validation.
5. TikTok app review: record a real demo on the registered domain and demonstrate every requested product/scope. No mock success states.
6. Production gate: publish only after app/product/scope approval and any required Content Posting API audit. Before audit, explain private-only limitation.

## App registration and owner prerequisites

The NEXUS canonical web app URL in the repository is:
`https://nexus-studio-app.schoolershubit5.workers.dev`

Register the exact HTTPS callback URI implemented by the Worker. Configure Login Kit, Content Posting API, Display API, and the approved Android Share Kit product. The responsible adult/legal app owner must control the developer account, accept platform terms, verify legal operator details, approve Terms/Privacy pages, and complete app review. Never bypass platform age or identity requirements.

TikTok approval is not implied by this plan. The app must be reviewed and each requested scope must be granted before production calls can succeed.
