# NEXUS EDITOR privacy operations

## Required before public launch / TikTok review

1. Apply `supabase/migrations/202612020002_account_deletion_requests.sql` to the production Supabase project. The migration creates a private request queue with RLS enabled and no client-side policies. The trusted server role is the only writer/reader.
2. Configure these Cloudflare Worker environment variables (use the production Worker secrets/settings, never commit values):
   - `NEXUS_SUPPORT_EMAIL`: monitored support inbox.
   - `NEXUS_PRIVACY_EMAIL`: monitored privacy inbox; if omitted, the support inbox is displayed.
3. Test the deployed `GET /api/support/config` endpoint. It must return the configured public contact addresses and must never return credentials.
4. Test a signed-in account's deletion request in the live app. The user must type `DELETE`. The endpoint validates the Supabase access token, stores the authenticated user ID and email, and prevents multiple pending/in-review requests for one account.
5. Publish the verified legal operator name, postal/business address, applicable governing law and a realistic privacy-request response timeframe in the Privacy Policy and Terms after review by the responsible operator.

## How requests are processed

- Review `public.account_deletion_requests` in the Supabase dashboard using an authorised operator account. Do not expose this table to the browser or add anon/authenticated RLS policies.
- Verify the request belongs to the account holder before processing. Contact the requester using the account's verified channel if additional confirmation is required.
- Before deleting the Auth user, identify and delete or anonymise the user's records in any tables/storage buckets that do not have an appropriate cascading foreign key. Revoke connected third-party tokens where possible. Deleting the Supabase Auth user cascades through rows with `ON DELETE CASCADE`, including the NEXUS TikTok connection, OAuth state and publishing-job records.
- Mark the request completed and record the processing timestamp before/after account deletion according to the operator's audit procedure. If deleting the Auth user cascades the request row, retain only a separate minimal audit record where legally justified; do not retain unnecessary personal data.
- Tell the requester what was completed and identify any information retained under a legal/security exception.

## Important behaviour

Submitting a request does **not** immediately delete an account. It creates a private pending request for operator review. The user's account remains active until an authorised operator completes the deletion. This avoids accidental irreversible deletion and allows the operator to verify identity and check related data first.

A request to delete NEXUS account data does not delete videos already published to TikTok or data held by TikTok, Cloudflare, Supabase backups or other providers under their own retention rules. Those services may require separate requests.
