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
   `DatabaseSeeder` uses `firstOrCreate` for the Super Admin account, so re-running seeds later will **never** overwrite a rotated production password.

## 5. Folder Permissions
Ensure these directories are writable (`755` or `775`):
- `storage/` (recursively)
- `bootstrap/cache/`

## 6. Post-Launch Security & SEO Checklist
- Verify HTTPS is enforced (`SESSION_SECURE_COOKIE=true`, `APP_ENV=production`, `APP_DEBUG=false`).
- If using **Cloudflare Free CDN**, keep `TRUSTED_PROXIES=*` in `.env` so rate limits and lead IPs use the real visitor IP and SSL headers work seamlessly.
- Configure SPF, DKIM, and DMARC DNS records for `ndc-agency.co.uk` so Strategy Audit email alerts (`info@ndc-agency.co.uk`) and client confirmation receipts land directly in primary inboxes.
- Sign in at `/admin/login` and verify `/admin/account` password controls, `/admin/activity` audit logs, and `/sitemap.xml`.
- Host showcase videos on **YouTube / Vimeo / Cloudflare R2** (never upload large MP4 files to shared hosting) and paste the HTTPS link inside **Admin → Work & Cases** or **Admin → Site Settings**.
