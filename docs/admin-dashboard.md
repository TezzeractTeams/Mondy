# Admin dashboard (`/admin`)

Read-only analytics from the production MongoDB. Click a user's email in the table to open their profile stats.

Date ranges can be a preset or a custom start and end, always in UTC. Ranges of three days or less are charted by hour.

## Server environment variables

| Name | Value |
| --- | --- |
| `ADMIN_DASHBOARD_PASSWORD` | Shared password, 16 characters or more. Changing it signs everyone out. |
| `ADMIN_MONGODB_URI` | Connection string for a **read-only** database user. |
| `ADMIN_MONGODB_DB` | Database name. Only needed if the backend's `MONGODB_URI` names one; otherwise both use `test`. |

Never prefix these with `NEXT_PUBLIC_`.

## Read-only database user (Atlas)

Database Access → Add New Database User → Specific Privileges → role `read` on the app database.
Do not reuse the backend's user, which can write. Under Network Access, the website host must be allowed to connect.

## Limits

- One shared password: no per-person audit or revocation.
- Failed sign-ins are throttled per server instance only.
- Post text, transcripts, tokens and password hashes are never displayed.
