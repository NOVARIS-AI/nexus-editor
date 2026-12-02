# NEXUS EDITOR — TikTok app review readiness

Status: core web integration code committed; database setup, credentials, TikTok approval and end-to-end testing remain pending. Do not submit an app-review recording until the real flows are tested.

## Registration details

- App name: NEXUS EDITOR
- Category: Photo & Video, if TikTok offers it; otherwise Others
- Description (under 120 characters): Video editor for creating, editing and exporting videos with timelines, effects, text and audio tools.
- Platform: Web for Login Kit / Content Posting API / Display API. Add Android only when Share Kit is integrated and demonstrated in the native Capacitor app.
- Web/Desktop URL: https://nexus-studio-app.schoolershubit5.workers.dev
- OAuth redirect URI: https://nexus-studio-app.schoolershubit5.workers.dev/api/tiktok/callback

## Selected integration scope

The user selected all eligible creator integrations and both publishing modes. The complete technical plan is in [TIKTOK-INTEGRATION-IMPLEMENTATION-PLAN.md](TIKTOK-INTEGRATION-IMPLEMENTATION-PLAN.md).

Expected products and least-privilege scopes:
- Login Kit: `user.info.basic`
- Display API: `user.info.basic`, `video.list`
- Content Posting API Direct Post: `video.publish`
- Content Posting API Upload-to-Inbox: `video.upload`
- Android Share Kit: product approval and native SDK configuration; no extra OAuth scope assumed.
- TikTok Embed Player / oEmbed: public embeds; no creator OAuth scope.
- Commercial Music Library: separate TikTok Business API access and business-side credentials; not part of creator Login Kit OAuth.

Do not request `user.info.profile`, `user.info.stats`, `video.manage`, Research API or Commercial Content API unless a separate approved requirement is added.

## Current repository status

NEXUS has a Cloudflare Worker entry point, Supabase user authentication, a secure NEXUS Community video upload pipeline, and an audio-worker trend collector that can use optional TikTok CML signals. The existing community publishing flow is not TikTok publishing. Do not describe it as such.

Core web integration code is now committed: server-side OAuth/token handling, connected-account profile/videos, Direct Post and Inbox draft initialisation, status checks, a TikTok destination in Studio publishing, and a TikTok tab in For You with public embeds and chart-backed audio trend signals. The Supabase migration still needs to be applied and Worker secrets must be configured. The app has not yet completed real TikTok sandbox testing or approval. Android Share Kit remains deferred until Android is added as an approved TikTok platform/product and its native flow can be demonstrated. No simulated connection or publish success is used.

## For You and Studio integration

The For You page now has a TikTok tab for the connected user’s own public videos, official Player embeds for public video references, and chart-backed audio trend signals. It is not a general-purpose global TikTok video feed. Studio has a separate TikTok destination for Direct Post and Inbox draft upload; NEXUS Community publishing remains independent. TikTok CML is surfaced only as a trend signal through the separate Business API credentials and must not be treated as an unrestricted audio export licence.

## Important TikTok publishing constraints

- Direct Post requires querying creator information before rendering the final posting controls.
- Direct Post uses `video.publish`; Inbox draft upload uses `video.upload`.
- Draft upload requires the user to open TikTok and finish the flow there.
- Unaudited Content Posting API clients are restricted to private-only viewing. Public publishing must remain disabled until TikTok's required audit is passed.
- CML music discovery is not a general NEXUS export licence.

## Required server-side secrets

- `TIKTOK_CLIENT_KEY`
- `TIKTOK_CLIENT_SECRET`
- `TIKTOK_REDIRECT_URI`
- `TIKTOK_TOKEN_ENCRYPTION_KEY` (dedicated 256-bit key)
- Existing trusted Supabase server configuration

Never put credentials in browser code, screenshots, demo recordings, Git commits or chat. The encryption key must be a base64-encoded 32-byte key. Optional `TIKTOK_REQUESTED_SCOPES` can restrict the requested list to scopes already approved for the app. Apply the migration `supabase/migrations/202612020001_tiktok_integration.sql` before testing. Set secrets only in the Cloudflare Worker secret store. See the implementation plan for token encryption, state handling, routes, tests and rollout gates.

## Legal and account-owner requirements

A responsible adult/legal app owner must control the TikTok developer account, accept platform terms, confirm the legal operator and contact details, review Terms of Service and Privacy Policy, and complete app review. Do not invent legal operator details, publish placeholder legal pages as final, or bypass platform age/identity requirements.

## Official documentation

- https://developers.tiktok.com/docs/en/login-kit-overview
- https://developers.tiktok.com/docs/en/tiktok-api-scopes
- https://developers.tiktok.com/doc/display-api-get-started
- https://developers.tiktok.com/docs/en/content-posting-api-get-started
- https://developers.tiktok.com/docs/en/content-posting-api-get-started-upload-content
- https://developers.tiktok.com/docs/en/share-kit-android-quickstart-v2
- https://developers.tiktok.com/docs/en/embed-videos
