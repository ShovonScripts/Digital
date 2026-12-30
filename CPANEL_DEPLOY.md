# cPanel / BDIX Shared Hosting Deployment Guide — Nasir Digital Consultancy (NDC)

This application runs **100% on standard PHP 8.2+ & MySQL shared hosting** with **no Node.js server required**. All React + Tailwind assets are compiled locally into `public/build/`.

## 1. Local Pre-Build (Before Uploading)
```bash
npm run build
```
Confirm that `public/build/manifest.json` exists and is up to date.

## 2. Server Requirements (cPanel)
- PHP **8.2** or **8.3** (select via **MultiPHP Manager**)
- Required extensions: `pdo_mysql`, `mbstring`, `openssl`, `fileinfo`, `gd`, `zip`, `curl`, `tokenizer`, `xml`
- One MySQL database + user with **ALL PRIVILEGES**

## 3. Upload & Directory Layout
1. Upload the project files to `/home/<cpanel-user>/ndc-app` (outside `public_html` for maximum security).
   - **Exclude:** `node_modules/`, `.git/`, `tests/`, `.env`
   - **Include:** `app/`, `bootstrap/`, `config/`, `database/`, `public/`, `resources/`, `routes/`, `storage/`, `vendor/`, `artisan`, `composer.json`
2. Either point your domain/addon domain Document Root directly to `/home/<cpanel-user>/ndc-app/public`, **or** copy the contents of `public/` into `public_html/` and update the two `require` paths inside `public_html/index.php` to point to `../ndc-app/vendor/autoload.php` and `../ndc-app/bootstrap/app.php`.
3. Create the storage symlink (via cPanel Terminal or a one-time PHP script):
   ```bash
   cd ~/ndc-app
   php artisan storage:link
   ```

## 4. Environment & Database Setup
1. Copy `.env.cpanel.example` to `.env` inside `~/ndc-app`.
2. Fill in your live `APP_URL`, `DB_DATABASE`, `DB_USERNAME`, `DB_PASSWORD`, and SMTP settings.
3. Run via cPanel Terminal:
   ```bash
   php artisan key:generate
   php artisan migrate --seed --force
   php artisan optimize
   ```
   *(If SSH/Terminal is disabled on your plan, export the local schema+data as SQL or run `migrate --seed` through a temporary protected setup route and remove it immediately afterwards.)*

## 5. Folder Permissions
Ensure these directories are writable (`755` or `775`):
- `storage/` (recursively)
- `bootstrap/cache/`

## 6. Post-Launch Security Checklist
- Sign in at `https://your-domain.co.uk/admin/login` using the seeded admin account:
  - Email: `admin@ndc-agency.co.uk`
  - **Immediately change the seeded password** via `php artisan tinker` or database hash update.
- Keep `APP_DEBUG=false` in production.
- Host heavy showcase videos on **YouTube / Vimeo / Cloudflare R2** (never upload large MP4 files to shared hosting) and paste the video URL inside **Admin → Work & Cases** or **Admin → Site Settings**.
- Put **Cloudflare Free DNS/CDN** in front of your domain for fast global TTFB and free SSL.
