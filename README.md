# Nasir Digital Consultancy (NDC) Platform

Full-stack executive website, global CMS, Client CRM, Commercial Proposals system, and Telegram Activity Reporting platform built for **NASIR DIGITAL CONSULTANCY LIMITED** (England & Wales Company No. `15349586`).

---

## Tech Stack

| Layer | Technology |
| :--- | :--- |
| **Backend** | PHP 8.2+, Laravel 12, Inertia.js v3 (`inertiajs/inertia-laravel`) |
| **Frontend** | React 19, Vite 6, Tailwind CSS 4, `lucide-react` |
| **Database** | MySQL 8+ / MariaDB 10.4+ (production & local XAMPP) · SQLite (`:memory:` testing) |
| **Media Pipeline** | PHP GD WebP optimization with EXIF orientation fix & deferred responsive variants |
| **Notifications** | Laravel Queues (SMTP mail + BotFather Telegram Bot API) |
| **Hosting Target** | Standard PHP/MySQL shared hosting (cPanel) — zero Node.js runtime in production |

---

## Architecture & Key Features

### 1. Public Executive Website & Technical SEO
- **Pages:** Home (`/`), Capabilities (`/capabilities`), Work Archive (`/work`), Case Blueprint Detail (`/work/{slug}` with multi-image galleries, captions & lightbox), Executive Insights (`/insights` & `/insights/{slug}`), Operating Process (`/process`), About & FAQs (`/about`), Strategy Audit Funnel (`/audit`), and Legal Policies (`/legal/{slug}`).
- **SEO & Performance:** Per-page dynamic meta titles/descriptions, Open Graph & Twitter cards, escaped JSON-LD (`ProfessionalService`, `FAQPage`, `Article`), dynamic `sitemap.xml` and `robots.txt`, responsive `<picture>` images (`AVIF`/`WebP`), gzip/Brotli response compression (skipped on authenticated responses), and optional GA4 + Cloudflare Turnstile.

### 2. Complete CMS & Backend Editability
Every major public element is editable directly from the Admin Panel with instant cache invalidation:
- **Global Settings (`/admin/settings`):** 6 organized tabs covering:
  - **Identity & Contact** — Legal company name, short name, logo wordmark/subtitle, company number, address, email, WhatsApp desk, business hours, and availability badge.
  - **Branding & Media** — Logo, favicon (`PNG`/`WebP`/`ICO`; SVG blocked), homepage hero, About hero, and default OG share image uploads (`POST`/`DELETE /admin/settings/media`), plus validated 6-digit hex theme color overrides.
  - **Homepage** — Every hero, mandate comparison, proof ledger, disciplines, work, process, models, testimonials, insights, and closing section heading/copy plus card limits and section toggles.
  - **Subpages & Audit** — Copy for `/capabilities`, `/work`, `/insights`, `/process`, `/about`, and `/audit`, plus configurable Business Stages, Budget Tiers, and Kickoff Timelines.
  - **SEO & Analytics** — Default and per-page meta titles/descriptions plus optional GA4 Measurement ID.
  - **Nav, Footer & Emails** — Header/footer navigation link builder (validated relative paths or `http`/`https` URLs), footer headings/copyright suffix, social links, and outgoing email subject/heading/intro templates.
- **Capabilities Pillars (`/admin/capabilities`):** Full create, edit, delete, reorder, `short_label`, `pillar_number`, and image upload/picker.
- **Work & Dynamic Categories (`/admin/work`):** Case Study CRUD, custom URL slugs, static thumbnail picker, multi-image galleries with captions & ordering, and dynamic Work Category CRUD (delete-protected while referenced).
- **Pages, Process & Legal (`/admin/content`):** Markdown Legal Pages (`privacy`, `terms`, `sla` with live preview and safe `{{company_name}}` / `{{contact_email}}` token interpolation), Operating Process stages, and Engagement Models (synced with both Homepage cards and Strategy Audit presets).
- **Insights, Testimonials & FAQs:** Markdown editorial publishing with categories, tags, and zero-cron scheduling (`/admin/insights`); verified client endorsements (`/admin/testimonials`); and sortable FAQ accordion (`/admin/faqs`).

### 3. Telegram Visitor & Activity Reporting (`/admin/settings` → `Telegram Alerts`)
Built-in BotFather integration for real-time website visibility without slowing down page loads:
- **Alerts (all individually toggleable):**
  - **New Website Visitor** (landing page, traffic source, referrer, device/browser/OS, UTC timestamp; bot-filtered with configurable cooldown).
  - **High-Intent Page Activity** (case studies, insights, `/audit`, `/capabilities`, `/process`, `/about` with per-visitor/path cooldown).
  - **Strategy Audit Leads** (instant full brief summary, reference code, services, budget, timeline, source; duplicate-guarded).
  - **Admin Sign-In Alerts** (user, role, device, timestamp).
  - **Daily Summary Report** (`telegram:daily-report` scheduled hourly to dispatch once per day at your configured UTC hour, or triggered immediately with 1 click).
- **Security:** BotFather token is stored encrypted (`Crypt::encryptString`), excluded from public Inertia payloads and `audit_logs`, redacted from log lines (`bot[REDACTED]`), strictly validated, HTML-escaped, and protected by `CircuitBreaker`. Optional visitor IP display defaults to **off** for GDPR friendliness.

### 4. Role-Protected Command Desk (`/admin`), Client CRM & Proposals
- **RBAC Roles:** `super_admin`, `consultant`, `project_manager`, `finance`, and `editor`, enforced by middleware and model policies.
- **Client Operations:** Zero-duplication lead-to-client conversion, multi-contact management, itemized minor-unit proposals, immutable send snapshots, version cloning, and printable A4 views with stripped/safe Markdown.
- **Security & Hardening:** Per-request nonce-based Content Security Policy (no `'unsafe-inline'` in `script-src`), cross-driver session revocation on password change/reset (`EnforceSessionValidity`), encrypted queued password-reset tokens, sensitive-data log redaction, tiered rate limits, CSV formula-injection neutralization, GD pixel-bomb guards, and Super Admin System Health dashboard (`/admin/health`).

### 5. Modern Platform & Operations Features
- **UK GDPR / PECR Cookie Consent:** Client banner (`CookieConsentBanner`) gating optional GA4 `gtag.js` behind explicit `ndc_cookie_consent=accepted` consent, with footer `Cookie Preferences` withdrawal support.
- **Client-Facing Proposal Portal (`/p/{token}`):** Token-protected public proposal view (`noindex, nofollow`, `no-store`) with electronic acceptance, revision requests, client feedback notes in Admin, native **PDF download** (`dompdf/dompdf` with `DejaVu Sans`, remote assets disabled, safe stripped Markdown), and optional HTTPS Stripe payment link.
- **Automated Backups (`/admin/backups`):** Super Admin backup manager powered by `php artisan ops:backup` — creates portable pure-PHP PDO MySQL/MariaDB SQL dumps (or SQLite copies) plus `storage/app/public/uploads/` ZIP archives in `storage/app/private/backups/` (scheduled daily at `03:45`, keeping latest 14).
- **Central Media Library (`/admin/media`):** Unified upload asset browser for `super_admin`/`editor` hiding responsive variant siblings, tracking `in_use` references across models & settings slots, blocking deletion of referenced assets, and cleaning up variants on delete.
- **Failed Jobs & Outbound Delivery Monitor (`/admin/jobs`):** Super Admin view of pending jobs, failed job retry/retry-all/delete actions, and the latest masked `outbound_logs` entries across SMTP mail and Telegram deliveries.
- **Signed Draft Preview Links (`/preview/*`):** Time-limited signed URLs (7 days) allowing editors/admins to review unpublished Insights posts and Case Studies with a Draft Preview banner (`noindex`, `no-store`).
- **Newsletter Double Opt-In (`/insights` & `/admin/newsletter`):** Public subscription form with honeypot guard, encrypted queued confirmation/unsubscribe links, Admin subscriber list, formula-safe CSV export, and Telegram confirmation alerts.
- **Admin Command Palette (`Ctrl+K`) & Notification Bell:** RBAC-filtered quick search (`GET /admin/quick-search`) and unread/actionable notifications summary (`GET /admin/notifications-summary`) inside the Admin utility bar.
- **GitHub Actions CI (`.github/workflows/ci.yml`):** Automatically runs `npm ci`, `npm run build`, `./vendor/bin/pint --test`, and `php artisan test` on every push and PR to `main`.

### 6. Modern UI/UX & Accessibility
- **Global Toast & Accessible Confirm Dialogs:** Root `ToastProvider` (`aria-live="polite"`, pause-on-hover, action support) and nested-safe `ConfirmDialogProvider` replacing all native `window.confirm()` prompts across Admin pages and modals.
- **Public Site Search (`Ctrl+K` / Header Icon):** Throttled `GET /search` API (`PublicSearchController`, excluded from analytics tracking) searching published capabilities, case blueprints, insights, and FAQs with keyboard navigation.
- **Editorial Reading Experience:** Fixed `ReadingProgressBar`, sticky desktop & mobile `TableOfContents` (`IntersectionObserver` active tracking), heading anchor links, `A- / A / A+` reader text-size toggle, and native `ShareBar` (`navigator.share`, LinkedIn, X, WhatsApp, Copy Link, Print).
- **Navigation, Conversion & Motion:** Unified `Breadcrumbs` + server-side `BreadcrumbList` JSON-LD across all public subpages, floating Back-to-Top button, mobile sticky CTA bar (`Book Audit` + `WhatsApp`), animated KPI counters (`AnimatedMetric`), CSS `@view-transition`, and clean `@media print` stylesheet.
- **Audit Funnel & Editor Draft UX:** Debounced `localStorage` draft auto-save/restore/clear in both the Strategy Audit form and new Admin Insights articles, plus downloadable `.ics` follow-up calendar reminders.
- **PWA & Offline Fallback:** Installable `manifest.webmanifest`, generated `192×192` / `512×512` PNG icons, `offline.html`, and strict network-only-for-private-routes `sw.js` with `manifest-src 'self'` & `worker-src 'self'` CSP directives.
- **Keyboard Focus Traps:** Stack-aware `useFocusTrap` across drawers, lightboxes, search palettes, video players, and confirmation dialogs.

---

## Local Setup (XAMPP MySQL / MariaDB)

1. **Install dependencies and initialize environment:**
   ```bash
   composer install
   npm install
   cp .env.example .env
   php artisan key:generate
   php artisan storage:link
   ```

2. **Configure MySQL in `.env`:**
   ```env
   DB_CONNECTION=mysql
   DB_HOST=127.0.0.1
   DB_PORT=3306
   DB_DATABASE=ndc_digital
   DB_USERNAME=root
   DB_PASSWORD=
   ```

3. **Create the `ndc_digital` database (`utf8mb4_unicode_ci`) and either migrate & seed OR import the ready dump:**
   - **Option A — Migrate & Seed (recommended):**
     ```bash
     php artisan migrate --seed
     ```
   - **Option B — Import SQL dump:** Import [`database/ndc_digital.sql`](database/ndc_digital.sql) via phpMyAdmin / MySQL CLI.

4. **Build frontend assets and run locally:**
   ```bash
   npm run build
   php artisan serve
   ```
   Or run the full dev workflow (web server, queue worker, logs, Vite HMR):
   ```bash
   composer dev
   ```

5. **Admin Sign-In & Security Note:**
   - Local seeded Super Admin email: `admin@ndc-agency.co.uk`
   - In **production**, `DatabaseSeeder` requires a unique `NDC_ADMIN_PASSWORD` (12+ characters). If importing `database/ndc_digital.sql` into a live environment, **change the seeded admin password immediately** from `/admin/account`.

---

## Telegram BotFather Quick Setup
1. Open **`@BotFather`** on Telegram, run `/newbot`, and copy the Bot Token.
2. Start a chat with your new bot (or add it to a private group as an administrator).
3. Obtain your numeric Chat ID (e.g. via `@userinfobot` or Telegram `getUpdates`).
4. Sign in as Super Admin → **`/admin/settings` → `Telegram Alerts`** → paste Token & Chat ID → Save → click **`Send Test Message`**.
5. Ensure the queue worker / scheduler is running (`php artisan queue:work` and cron `schedule:run`) so async visitor alerts and daily reports dispatch automatically.

---

## Operations & Artisan Commands

| Command | Purpose |
| :--- | :--- |
| `php artisan ops:health --json` | Readiness and storage/DB/queue diagnostics |
| `php artisan ops:maintain` | Prunes stale `page_views`, `audit_logs`, `outbound_logs`, `failed_jobs`, and marks overdue proposals `expired` (scheduled daily at `03:15`) |
| `php artisan ops:backup` | Creates portable DB + uploaded media ZIP in `storage/app/private/backups/` (retains latest 14; scheduled daily at `03:45`) |
| `php artisan telegram:daily-report` | Sends the 24-hour Telegram activity summary when due (`--force` to send immediately) |
| `php artisan queue:work --stop-when-empty` | Processes queued emails, responsive image variants, and Telegram alerts (ideal for cPanel cron) |

---

## Quality Checks & Verification

```bash
php artisan test          # 87 passed
./vendor/bin/pint --test  # Laravel Pint style check passed
npm run build             # Vite production bundle
```

GitHub Actions CI (`.github/workflows/ci.yml`) automatically runs `npm run build`, `./vendor/bin/pint --test`, and `php artisan test` on pushes and pull requests to `main`.

MySQL/MariaDB strict compatibility (`ONLY_FULL_GROUP_BY`, portable `ESCAPE '!'` `LIKE` search across all controllers, `utf8mb4_unicode_ci`) has been verified against live MariaDB 10.4.32.

---

## Production Deployment (cPanel)
See [CPANEL_DEPLOY.md](CPANEL_DEPLOY.md) and [.env.cpanel.example](.env.cpanel.example) for complete shared-hosting setup, `TRUSTED_PROXIES`, SMTP (`smtps`), queue/cron jobs, and post-deploy verification steps.

---

## License & Ownership
Proprietary platform built for **NASIR DIGITAL CONSULTANCY LIMITED** (UK Company No. `15349586`).
