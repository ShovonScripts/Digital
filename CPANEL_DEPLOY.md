# cPanel / BDIX Shared Hosting Deployment Guide — Nasir Digital Consultancy (NDC)

This application runs **100% on standard PHP 8.2+ & MySQL shared hosting** with **no Node.js server required**. All React + Tailwind assets compile locally into `public/build/`.

## 1. Local Pre-Build (Before Uploading)
```bash
npm run build
```
Confirm `public/build/manifest.json` and `public/images/ndc/*.webp` exist and are current.

## 2. Server Requirements (cPanel)
- PHP **8.2** or **8.3** (select via **MultiPHP Manager**)
- Required extensions: `pdo_mysql`, `mbstring`, `openssl`, `fileinfo`, `gd` (with WebP support for automatic upload optimization), `zip`, `curl`, `tokenizer`, `xml`
- One MySQL database + user with **ALL PRIVILEGES**

## 3. Upload & Directory Layout
1. Upload the project files to `/home/<cpanel-user>/ndc-app` (outside `public_html` for security).
   - **Exclude:** `node_modules/`, `.git/`, `tests/`, `.env`
   - **Include:** `app/`, `bootstrap/`, `config/`, `database/`, `public/`, `resources/`, `routes/`, `storage/`, `vendor/`, `artisan`, `composer.json`
2. Point your domain Document Root directly to `/home/<cpanel-user>/ndc-app/public`, **or** copy the contents of `public/` into `public_html/` and update the two `require` paths inside `public_html/index.php` to `../ndc-app/vendor/autoload.php` and `../ndc-app/bootstrap/app.php`.
3. Create the storage symlink (via cPanel Terminal):
   ```bash
   cd ~/ndc-app
   php artisan storage:link
   ```
   *(If `symlink()` is disabled by your shared host, create the symlink via cPanel File Manager / Cron Job once, or contact host support to link `public/storage` → `storage/app/public`.)*

## 4. Environment, Database & Initial Seed
1. Copy `.env.cpanel.example` to `.env` inside `~/ndc-app`.
2. Fill in live `APP_URL`, `NDC_ADMIN_PASSWORD` (choose a unique 14+ character password), MySQL credentials, and SMTP details.
3. Run via cPanel Terminal:
   ```bash
   php artisan key:generate
   php artisan migrate --seed --force
   php artisan optimize
   ```
   `DatabaseSeeder` preserves existing accounts, settings, services, case studies, FAQs, and categories on re-seed, and refuses to seed in `production` unless `NDC_ADMIN_PASSWORD` is a unique password of 12+ characters.

## 5. Folder Permissions
Ensure these directories are writable (`755` or `775`):
- `storage/` (recursively)
- `bootstrap/cache/`

## 6. Post-Launch Security & SEO Checklist
- Verify HTTPS is enforced (`SESSION_SECURE_COOKIE=true`, `APP_ENV=production`, `APP_DEBUG=false`).
- If using **Cloudflare Free CDN** or a trusted reverse proxy, set `TRUSTED_PROXIES=*` (or exact proxy CIDRs) in `.env` so rate limits and lead IPs use the real visitor IP. Leave `TRUSTED_PROXIES` unset if the server is exposed directly to the internet.
- Configure SPF, DKIM, and DMARC DNS records for `ndc-agency.co.uk` so Strategy Audit email alerts (`info@ndc-agency.co.uk`) and client confirmation receipts land directly in primary inboxes.
- Sign in at `/admin/login` and verify `/admin/account` password controls, `/admin/activity` audit logs, and `/sitemap.xml`.
- Host showcase videos on **YouTube / Vimeo / Cloudflare R2** (never upload large MP4 files to shared hosting) and paste the HTTPS link inside **Admin → Work & Cases** or **Admin → Site Settings**.

## 7. Background Queue Worker & Failed-Job Recovery
Strategy Audit confirmation emails, password recovery notifications (`emails` queue), and responsive WebP image variants (`media` queue) run asynchronously on `QUEUE_CONNECTION=database`.

- **cPanel Cron Job (every minute):**
  ```cron
  * * * * * cd /home/<cpanel-user>/ndc-app && /usr/local/bin/php artisan queue:work --queue=emails,media,default --tries=3 --timeout=60 --sleep=3 --max-time=55 --stop-when-empty >> /dev/null 2>&1
  ```
- **VPS / Supervisor long-running worker:**
  ```bash
  php artisan queue:work --queue=emails,media,default --tries=3 --timeout=60 --sleep=3 --max-time=3600
  ```
- **Inspect & retry failed jobs:**
  ```bash
  php artisan queue:failed
  php artisan queue:retry all
  ```

## 8. Abuse Monitoring & Optional Managed Bot Protection (Turnstile)
- **Tiered rate limits** are defined in `app/Providers/AppServiceProvider.php`: `public-read` (`180/min`), `public-search` (`60/min`), `audit-submit` (`8/min` & `30/hr` per IP, `6/10min` per email+IP), `auth-login` (`20/min` IP + `5/min` email+IP lockout), `auth-password-reset` (`10/min` IP + `10/hr` email), `admin-general` (role-scaled: Super Admin `240/min`, Consultant/PM/Finance `180/min`, Editor `150/min`), and `admin-sensitive` (`15/min`).
- **Daily maintenance cron (optional, recommended):**
  ```cron
  15 3 * * * cd /home/<cpanel-user>/ndc-app && /usr/local/bin/php artisan ops:maintain >> /dev/null 2>&1
  ```
- **False-positive monitoring:** Search daily logs in `storage/logs/laravel-YYYY-MM-DD.log` and `storage/logs/errors-YYYY-MM-DD.log` (or `laravel.log` if using `LOG_STACK=single`) for `abuse.rate_limited`, `abuse.honeypot_triggered`, `abuse.fast_submit_detected`, and `auth.login_throttled` (email values are SHA-256 hashed prefixes; no PII or tokens are logged).
- **Optional Cloudflare Turnstile:** To require managed bot verification on `POST /audit` without affecting existing UX when unset, add `TURNSTILE_SITE_KEY` and `TURNSTILE_SECRET_KEY` to `.env`. The Strategy Audit form renders the Turnstile widget automatically and CSP permits `https://challenges.cloudflare.com` only when both keys are set.
