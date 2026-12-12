# Storefront & Multi-Vendor E-Commerce Platform

Complete full-stack TypeScript e-commerce storefront and CMS-driven Admin Portal built with **React 19, Vite 8, Tailwind CSS 4, Express 4, Node.js, PDFKit, and Nodemailer**.

---

## 1. System Requirements

- **Node.js**: `v20.0.0` or higher (`v22.x` recommended)
- **Package Manager**: `npm` (or `bun`)
- **Port**: `3000` (required by the runtime and proxy environment)
- **Optional (PHP Export)**: PHP `8.1+` & MySQL `8.0+` / MariaDB `10.6+` only if you download and self-host the optional `/php-website` bundle.

---

## 2. Quick Start (For New Developers & Operators)

1. **Install dependencies**
   ```bash
   npm install
   ```

2. **Create environment configuration**
   Copy `.env.example` to `.env` (or configure secrets in your hosting / AI Studio **Secrets** panel):
   ```bash
   cp .env.example .env
   ```

3. **Start the development server**
   ```bash
   npm run dev
   ```
   The Express server serves both API routes (`/api/*`) and the Vite client on **`http://localhost:3000`**.

4. **Type-check & build for production**
   ```bash
   npm run lint
   npm run build
   npm start
   ```

---

## 3. Environment Variables (`.env` Reference)

> **Security Rule:** Keep ALL secret keys, passwords, and tokens strictly inside server-side environment variables (`.env` or host Secrets manager). Never expose secret keys in client-side `VITE_*` variables or commit `.env` to Git.

### A. Core Server & Admin Security
| Variable | Required | Default | Description |
| :--- | :---: | :--- | :--- |
| `PORT` | Yes | `3000` | HTTP server port (must remain `3000` in AI Studio / Cloud Run preview). |
| `APP_URL` | Recommended | `http://localhost:3000` | Public HTTPS URL of your live site (e.g. `https://yourstore.com`). Required for OAuth callback redirects and payment webhook verification. |
| `SESSION_SECRET` | **Yes (Prod)** | Random fallback in dev | Long random string (`openssl rand -hex 32`) used to sign cookies and admin/customer tokens. |
| `ADMIN_PASSCODE` | **Yes (Prod)** | First-run claim UI if unset | Master admin passcode. If left blank, the portal lets you claim/create the first admin password via UI on first launch; once set in env, `ADMIN_PASSCODE` overrides any claimed fallback. |
| `GEMINI_API_KEY` | Optional | — | Needed only if AI features are configured. |

### B. Email Delivery (Worldwide SMTP & Cloud HTTP APIs)
Go to **Admin Panel → Notifications & Email → SMTP Email Settings** and pick any of **40+ worldwide email providers** from the **Email Service Provider** dropdown (automatically configures host, port, and TLS security).

**Base SMTP Variables:**
| Variable | Example | Notes |
| :--- | :--- | :--- |
| `EMAIL_PROVIDER` | `gmail`, `sendgrid`, `resend`, `aws_ses`, `zoho_mail`, `custom_smtp` | Default preset ID before Admin Panel overrides. |
| `EMAIL_TRANSPORT` | `smtp` or `api` | Use `api` for Cloud HTTP REST API delivery (port 443 HTTPS) or `smtp` for standard SMTP. |
| `SMTP_HOST` | `smtp.gmail.com` | Overrides host if set in environment (otherwise Admin Panel host is used). |
| `SMTP_PORT` | `587` or `465` | `465` uses direct SSL/TLS; `587` / `2525` use STARTTLS. |
| `SMTP_USER` | `orders@domain.com` | Provider-specific (e.g., `"apikey"` for SendGrid, `"resend"` for Resend, `"emailapikey"` for ZeptoMail). |
| `SMTP_PASS` | *(secret)* | **NEVER** stored in `store.json` — set this in `.env` / Secrets. For Gmail, Yahoo, iCloud, or Zoho 2FA, use an **App Password**, not your main account password. |
| `SMTP_FROM` | `orders@yourdomain.com` | Default sender email address. |
| `SMTP_REPLY_TO` | `support@yourdomain.com` | Optional Reply-To mailbox. |
| `ADMIN_ALERT_EMAIL` | `admin@yourdomain.com` | Receives new order, failed payment, and abandoned checkout alerts. |

**Optional Cloud Email REST API Keys (Recommended on Serverless / Cloud Hosts):**
Many cloud container platforms (Cloud Run, Heroku, DigitalOcean App Platform, Vercel, AWS Lambda) block outbound SMTP ports `25`, `465`, or `587`. Using **Cloud REST API** mode sends transactional email securely over HTTPS (`port 443`):
| Provider | Environment Variable(s) | Free / Quick Note |
| :--- | :--- | :--- |
| **Resend** | `RESEND_API_KEY` | Verify your domain in Resend → Domains before emailing customers. |
| **Twilio SendGrid** | `SENDGRID_API_KEY` | Also usable over SMTP (`SMTP_USER=apikey`, `SMTP_PASS=SG....`). |
| **Brevo (Sendinblue)** | `BREVO_API_KEY` | 300 free emails/day; requires sender/domain verification. |
| **Postmark** | `POSTMARK_SERVER_TOKEN` | Built specifically for fast transactional order/OTP delivery. |
| **Mailgun (US / EU)** | `MAILGUN_API_KEY`, `MAILGUN_DOMAIN` | Set host to `smtp.eu.mailgun.org` for EU API endpoint (`api.eu.mailgun.net`). |
| **MailerSend** | `MAILERSEND_API_KEY` | Requires verified sending domain. |
| **Zoho ZeptoMail** | `ZEPTOMAIL_API_KEY` | Dedicated transactional REST API (`api.zeptomail.in` / `.com` / `.eu` / `.com.au` / `.jp`). |
| **Zoho Mail (Free Plan REST API)** | `ZOHO_MAIL_CLIENT_ID`, `ZOHO_MAIL_CLIENT_SECRET`, `ZOHO_MAIL_REFRESH_TOKEN`, `ZOHO_MAIL_ACCOUNT_ID` | Required on **Zoho Mail Forever Free**, which disables SMTP. Select Data Center (`in`, `com`, `eu`, etc.) in Admin. |
| **Generic Cloud REST API** | `CUSTOM_MAIL_API_URL`, `CUSTOM_MAIL_API_KEY` | Any public HTTPS mail gateway accepting `{from, to, subject, text, html}` with Bearer token. |

> **Preview Log Fallback Mode:** If neither `SMTP_PASS` nor a Cloud Email API key is configured yet, emails do not crash checkout — every test email, OTP, order confirmation, and dispatch alert is safely recorded under **Admin Panel → Notifications & Email → Email Dispatch Log** so you can inspect subject/recipient output while testing.

### C. Payment Gateways (Indian & Global)
| Gateway | Env Variables (Keys stay server-side only) |
| :--- | :--- |
| **Razorpay** | `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET` |
| **Cashfree** | `CASHFREE_APP_ID`, `CASHFREE_SECRET_KEY` |
| **PhonePe** | `PHONEPE_MERCHANT_ID`, `PHONEPE_SALT_KEY` |
| **Paytm** | `PAYTM_MID`, `PAYTM_MERCHANT_KEY` |
| **PayU** | `PAYU_MERCHANT_KEY`, `PAYU_MERCHANT_SALT` |
| **Instamojo** | `INSTAMOJO_API_KEY`, `INSTAMOJO_AUTH_TOKEN` |

> Live gateways can be toggled on/off individually in **Admin Panel → Payment Gateways**. Keep **Test Mode / Prepaid** active while testing without live merchant keys.

### D. Courier / Shipping & SSO OAuth Logins
- **Shiprocket API**: `SHIPROCKET_EMAIL`, `SHIPROCKET_PASSWORD` *(Note: Shiprocket API credentials must come from a dedicated API User created in Shiprocket Settings → API → Configure)*.
- **OAuth / Social Login**:
  - `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET`
  - `MICROSOFT_CLIENT_ID` / `MICROSOFT_CLIENT_SECRET` / `MICROSOFT_TENANT_ID`
  - `FACEBOOK_CLIENT_ID` / `FACEBOOK_CLIENT_SECRET`
  - `WORDPRESS_CLIENT_ID` / `WORDPRESS_CLIENT_SECRET`
  - `GITHUB_CLIENT_ID` / `GITHUB_CLIENT_SECRET`
  - `DISCORD_CLIENT_ID` / `DISCORD_CLIENT_SECRET`
  - `LINKEDIN_CLIENT_ID` / `LINKEDIN_CLIENT_SECRET`
  - `TWITTER_CLIENT_ID` / `TWITTER_CLIENT_SECRET`
  - **Callback URL format to register in each OAuth app**:
    `{YOUR_APP_URL}/api/auth/oauth/{provider}/callback` (e.g., `https://yourstore.com/api/auth/oauth/google/callback`).

### E. Database Servers, DirectAdmin Node.js & GitHub Safe Upgrade Sync
Supports **SQLite 3 WAL** (default zero-config), **MySQL 8.0+ / MariaDB 10.4+** (DirectAdmin / cPanel / PHP export), and **PostgreSQL 14+/15+/16+**:
- `STORE_DATA_DIR`: Set a folder path **outside your Git repository** (e.g., `/home/username/advitya-data`) so GitHub pulls/imports never overwrite `store.json`, `store.db`, or `backups/`.
- `DB_CLIENT`: `sqlite` (default), `mysql`, or `postgres`
- `DB_HOST`, `DB_PORT` (`3306` MySQL / `5432` Postgres), `DB_NAME`, `DB_USER`, `DB_PASS`, `DB_SSL` (`true`/`false`)
- **Storage sizing**: Base store takes ~**3–6 MB**; 500–2,000 products + orders take **15–60 MB**; allocate **250 MB – 1 GB** minimum database quota (plus 500 MB–2 GB disk for images and auto-backups).
- **Safe Upgrade Sync**: In **Admin Panel → Download PHP Website + MySQL Database**, click **Auto-Backup & Safe Upgrade / Sync Database** after updating code from GitHub — it automatically saves readable `.json` + `.csv` backups before upgrading schema tables and merging new settings without overwriting your website name, theme, or catalog.

---

## 4. Important Notices for New Users & Store Owners

1. **First-Time Admin Sign-In & Custom Portal URLs**
   - Default Admin Portal slug is `/login-admin` (can be customized anytime under **Admin Panel → Security, Roles & 2FA → Portal URL Paths** along with Vendor Portal & Customer Login paths).
   - Admin, Vendor, and Customer custom URL slugs must each be unique.
   - Login cookies persist for **7 days** by default, or **30 days** when **Remember Me** is checked.

2. **Email Deliverability Checklist (Avoid Spam Folder)**
   - **Never use a free `@gmail.com` From Email** when sending through SendGrid, Resend, Brevo, AWS SES, or Mailgun — modern DMARC policies (Gmail/Yahoo 2024+ requirements) will reject unauthenticated `@gmail.com` mail. Send from an address on **your own verified domain** (e.g. `orders@yourdomain.com`).
   - Add **SPF**, **DKIM**, and **DMARC** TXT/CNAME records provided by your email vendor in your domain DNS.
   - Always test delivery using **Admin Panel → Notifications & Email → Send Test** after saving settings.

3. **Data Storage, Readable JSON/CSV Backups & GitHub Sync**
   - Storefront catalog, orders, CMS pages, multi-seller ledger, theme presets, reviews, and website settings persist across **`store.json`**, **`store.db` (SQLite WAL)**, optional **MySQL / PostgreSQL**, and automatic readable **`backups/latest_settings_backup.json`** & **`backups/latest_settings_backup.csv`**.
   - Download or restore any `.json` / `.csv` backup anytime under **Admin Panel → Download PHP Website + MySQL Database**.

4. **Website Name, Tagline, Logo & Theme Overrides**
   - Edit **Website Name** and **Website Tagline** under **Admin Panel → Homepage Banners, Categories & Testimonials** (clearing the tagline removes tagline text everywhere).
   - Enable **Replace Logo Text with Image Logo Only** to hide header text and render just your custom image logo with adjustable height, max width, and 4-side padding.

5. **Security Best Practices**
   - Change `SESSION_SECRET` and `ADMIN_PASSCODE` before going live on a public domain.
   - Never share `.env` files, `SMTP_PASS`, or payment gateway secrets in screenshots, support tickets, or Git commits.
   - Restrict Admin SSO access to trusted admin emails under **Security, Roles & 2FA**.
