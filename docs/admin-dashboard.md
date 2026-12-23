# Admin dashboard (`/admin`)

Read-only analytics from the production MongoDB. Click a user's email in the table to open their profile stats.

Date ranges can be a preset or a custom start and end, always in UTC. Ranges of three days or less are charted by hour.

## Server environment variables

| Name | Value |
| --- | --- |
| `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` | The app's Clerk publishable key. `pk_live_…` works only on mondy.ai; use the development instance's keys on localhost. |
| `CLERK_SECRET_KEY` | Secret key of the same Clerk instance. It can manage every user: keep it server-side only. |
| `ADMIN_CLERK_USER_IDS` | Comma-separated Clerk user ids allowed in. Empty means nobody. |
| `ADMIN_MONGODB_URI` | Connection string for a **read-only** database user. |
| `ADMIN_MONGODB_DB` | Database name. Only needed if the backend's `MONGODB_URI` names one; otherwise both use `test`. |

| `ADMIN_AUDIT_MONGODB_URI` | Optional. A second database user that can write only to `mondy_admin`, for the access log. |

Never prefix these with `NEXT_PUBLIC_`.

## Read-only database user (Atlas)

Database Access → Add New Database User → Specific Privileges → role `read` on the app database.
Do not reuse the backend's user, which can write. Under Network Access, the website host must be allowed to connect.

## Who gets in

People sign in with their normal Mondy account. Only ids in `ADMIN_CLERK_USER_IDS` see anything; anyone else is refused and shown their own id, which is how to add a new admin (then redeploy). Removing an id and redeploying removes access.

## Access log

Create a second Atlas user with role `readWrite` on the database `mondy_admin` only, and set its connection string as `ADMIN_AUDIT_MONGODB_URI`. Sign-ins, refused accounts, sign-outs and views of the user list and profiles are listed on `/admin/access` with the person's email, and kept for 180 days. Search text is not logged. Without it, events only reach the server's log.

## Limits

- Two-step sign-in is whatever the Clerk instance requires; the dashboard does not check for it.
- Post text, transcripts, tokens and password hashes are never displayed.
