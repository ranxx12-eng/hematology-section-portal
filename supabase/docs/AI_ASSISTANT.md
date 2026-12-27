# AI Assistant

The `/en/ai-assistant` and `/ar/ai-assistant` pages provide a signed-in, bilingual, read-only assistant.

## What it can access

The assistant uses the signed-in user's Supabase session. Row Level Security and `get_my_permissions()` decide which modules are summarized. The service-role key is never used.

Permitted summaries may include:

- Tasks: counts by status and priority, overdue titles
- Instruments and maintenance: status counts and due items
- QC: status counts and out-of-control test names
- Critical values and sample rejections: aggregates only; restricted viewers use the existing statistics RPCs
- TAT and pending samples: status counts and averages, without patient identifiers
- Training: course and enrollment status counts
- Inventory: low-stock and expiry counts plus item names
- Risk and CAPA: open and overdue counts
- Employees: headcount by employment status and section, without names, emails, or staff IDs

Patient names, MRNs, accession numbers, protected sample IDs, credentials, and employee contact details are not selected for the provider payload.

## Security controls

- Authentication is required on `/api/ai-assistant/status` and `/api/ai-assistant/chat`
- Portal data access uses the user-scoped Supabase server client
- The assistant never writes clinical records
- User text is length-limited and redacted before it is sent to the provider
- Each signed-in user is rate-limited in memory
- `OPENAI_API_KEY` stays on the server

No database migration is required.

## Enable on Vercel

1. Open the Vercel project for this portal.
2. Go to **Settings → Environment Variables**.
3. Add `OPENAI_API_KEY` as a server-side secret for Production and Preview as needed.
4. Optionally set `OPENAI_MODEL` (default `gpt-4o-mini`) and `OPENAI_BASE_URL`.
5. Redeploy the environment so the new server variable is available.
6. Sign in and open `/en/ai-assistant` or `/ar/ai-assistant`.

If the key is missing, the page shows a clear configuration message and does not call the provider.

Do not add the key as `NEXT_PUBLIC_OPENAI_API_KEY`.
