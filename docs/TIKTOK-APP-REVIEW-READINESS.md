# NEXUS EDITOR — TikTok app review readiness

Status: preparation guide only. Do not submit an app-review recording until the CML flow is implemented in the visible NEXUS UI and tested end to end.

## Registration details

- App name: NEXUS EDITOR
- Category: Photo & Video, if TikTok offers it; otherwise Others
- Description (under 120 characters): Video editor for creating, editing and exporting videos with timelines, effects, text and audio tools.
- Platform: Web only for this review, unless a separate Android integration is actually being demonstrated.
- Web/Desktop URL: https://nexus-studio-app.schoolershubit5.workers.dev

Use the same exact hostname in the recording. The Cloudflare app URL above is declared as the canonical URL in index.html and the app's Wrangler deployment configuration.

## Product and scope selection

The only intended TikTok permission for CML discovery is:

- discovery.cml.read — read popular tracks from TikTok's Commercial Music Library, including track details and audio previews, so users can choose music for their TikTok posts.

Do not add Login Kit, Share Kit, Display API, Content Posting API, video.publish, video.upload, user.info.*, or unrelated scopes for this CML-only feature. Add a product only if TikTok's portal explicitly requires one for the selected CML permission and the product is genuinely implemented.

Official scope reference: https://developers.tiktok.com/docs/en/tiktok-api-scopes

## What is implemented in the repository today

The NEXUS audio Worker has optional TikTok credentials (TIKTOK_ACCESS_TOKEN and TIKTOK_BUSINESS_ID). When configured, its background trend collector reads CML track metadata and uses the results as discovery/search signals alongside Apple Music and Deezer. This is not yet proof of a complete user-facing CML integration.

The current integration must not be described as downloading full CML tracks or granting general rights to use CML music in NEXUS exports. CML previews and music permissions are for choosing music for TikTok posts; they do not grant NEXUS a blanket licence to redistribute or export those tracks.

## Demo recording required before review

Use TikTok's sandbox if this is the first app approval. Record the actual NEXUS website on the exact domain above and show the complete, working interaction:

1. Open the NEXUS Editor website.
2. Open the Audio Library.
3. Show the TikTok authorization/consent flow for the CML permission.
4. Show real CML popular tracks returned for the selected region.
5. Open a track and play its official preview.
6. Show the user choosing the track for a TikTok post, without implying that NEXUS can download or export the full CML recording.
7. Show clear attribution/source labeling and any relevant limitation text.

Do not fabricate API results, simulate a successful OAuth flow, or record placeholder UI as if it were live. If any of these steps is not implemented, finish the integration first and only then record the demo. Keep the recording under TikTok's 50 MB per-file limit and use an accepted MP4 or MOV format.

## Website legal pages — owner action required

The repository does not currently contain public Terms of Service or Privacy Policy pages. Do not enter guessed URLs or publish generic policies as if they were approved legal documents.

Before publishing these pages, the responsible adult/legal app owner must confirm:
- the legal operator's correct name and contact address/email;
- which account, profile, project, media, analytics and device data NEXUS actually collects;
- which services process data (including Supabase, Cloudflare, TikTok and any enabled audio/AI providers);
- retention/deletion periods, user rights, security contact and age eligibility;
- applicable countries and governing law.

A responsible adult owner should review and approve the legal text and the TikTok developer terms before submission. Do not expose API keys, access tokens, client secrets or other credentials in a demo video, screenshots, browser code or repository.

## Required secrets (server-side only)

The existing Worker expects:
- TIKTOK_ACCESS_TOKEN
- TIKTOK_BUSINESS_ID (the authorised TikTok account's open_id, not an arbitrary numeric advertiser ID)

Store these only as encrypted GitHub Actions / Cloudflare Worker secrets. Never paste them into chat or commit them. Confirm the exact token grant and refresh lifecycle against the current TikTok documentation before production use.
