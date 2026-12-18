# Hosting on Scaleway (EU cloud, pay per use): advanced option

For users who need an EU provider. More steps than Cloudflare or the own computer, and not free:
- Serverless Function (Node 22) runs the site: fits Scaleway's monthly free tier for small events.
- Serverless SQL Database (PostgreSQL) stores the data: billed while busy, about 0.14 EUR per hour of
  event at 1 vCPU, nothing while it sleeps (after about 5 minutes without requests). The viewer page's
  waiting mode (one check a minute, none after 15 minutes) lets it sleep between events.
Check current prices on scaleway.com before quoting them. Tested end to end against PostgreSQL 16;
the console steps below were written for, not yet walked through by, a real user.

## Build

```bash
python3 scripts/build_site.py config.json site
bash core/scaleway/build.sh site        # needs Node and npm; writes site/scaleway-function.zip
```

`core/scaleway/d1-pg.js` maps the site's database calls to PostgreSQL (`?` to `$1`, INTEGER to
BIGINT for millisecond times, `rooms.rev` in upserts). `handler.js` turns Scaleway's HTTP event into a
web Request and back.

## Console steps (one at a time, the user clicks)

1. **Database**: Databases > Serverless SQL Databases > Create, region fr-par, name `live-page`,
   autoscaling min 0, max 1 vCPU.
2. **Login for the function**: IAM > Applications > Create (`live-page`), add a policy with
   Serverless SQL Database read and write access to the project, then create an API key for it.
   Connection string: `postgres://<application id>:<secret key>@<database host>:5432/<database name>?sslmode=require`
   (the database's Connect tab shows host and name). The user copies the secret key themselves.
3. **Function**: Serverless > Functions > Create namespace, then Create function: runtime Node 22,
   upload `scaleway-function.zip`, handler `handler.handle`, privacy Public.
4. **Secrets** on the function: `DATABASE_URL` (step 2) and `HOST_KEY` (a password the user makes up).
   Deploy.
5. **Open it**: the function's endpoint is the viewer page; add `/studio` for the host page.

Updating: rebuild the zip, upload it to the same function, Deploy. Database and secrets stay.
