# Stakeholder staging backend

API: https://veil-api.techover.pro

Server: `169.58.31.181`, application directory `/opt/the-veil`.
Apache terminates TLS and forwards to `127.0.0.1:3100`.
The API (Node 22), PostgreSQL 15, and MinIO run in Docker Compose.
PostgreSQL and MinIO have no host ports. The API runs as the Node user.
MinIO is built from official source revision
`7aac2a2c5b7c882e68c1ce017d8256be2feea27f` because its former public
container images are unavailable. This upstream repository is archived; plan a
storage maintenance/replacement review before production use.
Docker volumes retain database and uploaded files across container recreation.
No Redis service is required by the currently implemented application.

## Operations

Connect using `ssh -i ~/.ssh/contabo_ed25519 root@169.58.31.181`.
Run these commands from `/opt/the-veil`:

```sh
docker compose --env-file .env.staging -f compose.staging.yml ps
docker compose --env-file .env.staging -f compose.staging.yml logs --tail=100 api
docker compose --env-file .env.staging -f compose.staging.yml restart api
```

The root-only `.env.staging` holds generated secrets. Do not copy the development
`.env` to the server. Application and infrastructure services restart automatically.
Certbot's timer renews the webroot certificate; a deploy hook reloads Apache.
Apache configuration is `/etc/apache2/sites-available/veil-api.techover.pro.conf`.
The initial Apache/certificate setup is recorded in `deploy/setup-apache.sh`;
it intentionally refuses to overwrite an existing host configuration.

## Updates and schema changes

Upload the backend source, Dockerfile, and Compose file, excluding dependencies,
build output, and environment files. Preserve `.env.staging` and Docker volumes.
Then build and recreate the API:

```sh
docker compose --env-file .env.staging -f compose.staging.yml build api
docker compose --env-file .env.staging -f compose.staging.yml up -d api
```

The staging service has automatic schema synchronization disabled. Initial setup
uses a one-time application context with `DB_SYNCHRONIZE=true` on the empty
database. Future schema changes need reviewed migrations and a database backup;
do not enable synchronization against existing stakeholder data.

Example manual database backup (keep the output private and copy it off-server):

```sh
umask 077
docker compose --env-file .env.staging -f compose.staging.yml exec -T postgres pg_dump -U veil -d veil -Fc > veil-backup.dump
```

Uploaded objects live in the `the-veil_minio_data` Docker volume and also need
backup before destructive storage changes. Automated/off-server backups have not
been configured. Never run `docker compose down -v` unless intentionally erasing
the staging database and files.

## Testing limits

Payments are **simulated**, with no real STK push or charge. The existing code can
confirm bookings without payment and still needs a complete payment/security
review before commercial use. Use synthetic identities and KYC documents.
No existing local database or uploads are copied into staging.
The initial deployment smoke tests use disposable synthetic accounts/listings,
including an image round trip and a private KYC upload; their data is removed
after verification. A fresh deployment therefore has no listings or member accounts.

Registration still accepts any invitation code of three or more characters.
The deployed baseline excludes password hashes from responses, restricts user
listing to administrators, prevents public KYC streaming, and enables DTO
validation. These changes are not a full security audit.
The production dependency audit at deployment reported 16 advisories (6 moderate,
9 high, 1 critical), including `proxy-addr`, upload/parser dependencies, Axios,
and MinIO's SDK. Dependency updates and security review remain prerequisites for
handling real customer data or live payments.

## APK configuration

Before building the APK, update both API base URL declarations in
`the_veil_app/lib/core/constants/api.dart` and
`the_veil_app/lib/data/services/api_client.dart` to the HTTPS API URL.
Add `android.permission.INTERNET` to the main Android manifest, then build and
test a release APK. Flutter code and Android release setup are unchanged by this
backend deployment.
