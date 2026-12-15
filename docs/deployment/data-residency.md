# Canadian data residency

Fourss can report whether an installation keeps OH&S data in Canada (NFR-PRV-01).

## Host the server in Canada

- In **Buho Deploy**, choose DigitalOcean region **tor1** (Toronto), or install on a server physically located in Canada.
- Set `HOSTING_REGION=tor1` (or your region slug) and optional `HOSTING_COUNTRY=CA` in the API `.env`. Buho will write `HOSTING_REGION` in a future desktop-shell release (WI-2099 out of scope here).

## Environment variables

| Variable | Purpose |
|----------|---------|
| `DATA_RESIDENCY` | `CA` (default) or `none` |
| `HOSTING_REGION` | e.g. `tor1` — mapped to country when `HOSTING_COUNTRY` is empty |
| `EMAIL_TRANSPORT` | `resend` (default) or `smtp` |
| `SMTP_*` | Canadian SMTP relay when `EMAIL_TRANSPORT=smtp` |
| `SMTP_COUNTRY` | `CA` when using a Canadian relay |
| `EMAIL_MINIMAL` | `auto` (default): strip record text from email when mail leaves Canada |

## Email leaving Canada

- **Resend** has no Canadian region. With `DATA_RESIDENCY=CA`, notification and reminder emails use **minimal** bodies (greeting, fixed sentence, link only) unless you use Canadian SMTP.
- Account emails (activation, password reset) are unchanged.

## AI

When `DATA_RESIDENCY=CA`, an administrator must acknowledge cross-border AI on **Admin → AI** before any AI feature or the agent helper runs.

## Backups

Buho backup downloads copy the database and files to the administrator's computer. Keep those backups on storage located in Canada if residency is required.

## Report

Administrators with **Data residency** permission open **Admin → Data residency** or call `GET /system/data-residency`. The API logs non-compliance at startup but never refuses to start.

The report checks:

- Hosting country (DigitalOcean region map or `HOSTING_COUNTRY`)
- Database, Redis, RabbitMQ, and file storage on this server
- Email transport country and minimal mode
- AI acknowledgement when AI features are on
- Warnings (not failures) for outbound integrations and playground fetch hosts