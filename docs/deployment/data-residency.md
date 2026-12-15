# Canadian data residency

Fourss can report whether an installation keeps OH&S data in Canada (NFR-PRV-01).

## Host the server in Canada

- In **Buho Deploy**, choose DigitalOcean region **tor1** (Toronto), or install on a server physically located in Canada.
- The API reads the droplet **region from DigitalOcean metadata** (link-local `169.254.169.254`) at startup. Do not rely on `HOSTING_REGION` in `.env`; it is not used for the compliance report.

## Environment variables

| Variable | Purpose |
|----------|---------|
| `DATA_RESIDENCY` | `CA` (default) or `none` |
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

- Hosting country (cloud metadata region: DigitalOcean, AWS, or GCP maps in `web_backend/src/residency/region-country.ts`)
- Database, Redis, RabbitMQ, and file storage on this server
- Email transport country and minimal mode
- AI acknowledgement when AI features are on
- Warnings (not failures) for outbound integrations and playground fetch hosts