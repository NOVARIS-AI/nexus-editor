# NEXUS EDITOR — TikTok app review readiness

Status: integration scope selected; implementation and TikTok approval are still pending. Do not submit an app-review recording until the real end-to-end flows are implemented and tested.

## Registration details

- App name: NEXUS EDITOR
- Category: Photo & Video, if TikTok offers it; otherwise Others
- Description (under 120 characters): Video editor for creating, editing and exporting videos with timelines, effects, text and audio tools.
- Platform: Web for Login Kit / Content Posting API / Display API. Add Android only when Share Kit is integrated and demonstrated in the native Capacitor app.
- Web/Desktop URL: https://nexus-studio-app.schoolershubit5.workers.dev
- Register the exact HTTPS OAuth redirect URI implemented by the Cloudflare Worker. Do not invent a callback URL.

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

No complete TikTok OAuth connection, creator profile/videos, Direct Post, TikTok Inbox draft upload, Android Share Kit or user-facing embed workflow is confirmed implemented yet. The app must not show simulated TikTok connection or publish success.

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

Never put credentials in browser code, screenshots, demo recordings, Git commits or chat. See the implementation plan for token encryption, state handling, routes, tests and rollout gates.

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
