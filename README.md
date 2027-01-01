# BataiZW

BataiZW is an independent Zimbabwean community safety and property recovery
prototype. It provides a multilingual PWA interface for lost-property reports,
community alerts, local service information, tip submissions, and legal
reference material.

**BataiZW is not an official Zimbabwe Republic Police (ZRP) application.** In
an emergency, use the appropriate emergency number displayed in the app or call
your local emergency service.

## Project status

The current repository is a static PWA prototype. Supabase Auth is integrated for email/password, SMS phone OTP, and configured OAuth providers. Authentication requires project configuration and the SQL hardening migration below. Payments, WhatsApp Business OTP, data persistence, and moderation still require separate production implementation and review.

## Run locally

From the repository root:

```sh
python3 -m http.server 8080
```

Open `http://localhost:8080/index.html`.

No build step or package installation is required.

## ChatGPT integration

The BataiAI chat uses a server-side OpenAI endpoint. Browser-side API keys are
not supported because they would be publicly visible.

1. Deploy with Netlify.
2. In Netlify, set `OPENAI_API_KEY` to an OpenAI API key.
3. Optionally set `OPENAI_MODEL` (default: `gpt-4o-mini`).
4. Redeploy the site.

The endpoint is `/.netlify/functions/chat`. If it is unavailable or not
configured, BataiAI keeps working with its built-in local safety guidance
fallback.

## Deploy

For GitHub Pages, enable Pages in the repository settings and configure the
site to deploy from the `main` branch and repository root.

The PWA can also be deployed to Netlify, Cloudflare Pages, or another static
host from the repository root. The deployment must use HTTPS for service workers
and geolocation to work reliably.

See [README_DEPLOY.md](README_DEPLOY.md) for the Android/PWA install steps.

## Database setup

The Supabase integration is optional for the prototype.

1. Create a Supabase project.
2. Run `bataizw_schema.sql` in the Supabase SQL Editor.
3. Copy `supabase_config.example.js` to `supabase_config.js`.
4. Copy `supabase_config.example.js` to `supabase_config.js` and replace the placeholder URL and publishable/anonymous key. The publishable key is intended for browser use; never use a service-role key.
5. Run `supabase_auth_hardening.sql` after the base schema in the Supabase SQL Editor.
6. In Supabase Auth, configure allowed site and redirect URLs, email confirmation, password policy, SMS provider and phone templates. Enable only OAuth providers you have configured.
7. Deploy `supabase_config.js` with the site. Keep it out of public source control if you prefer; it contains only the public publishable key.
8. Review and test every Row-Level Security policy before storing real data.

Never commit a Supabase service-role key or other secret. The publishable key is
safe for browser use only when RLS and access policies are correctly enforced.

## Repository layout

- `index.html` — PWA interface and prototype interactions
- `manifest.json` — install metadata
- `sw.js` — offline shell and update cache
- `icon-512.png` — PWA icon
- `bataizw_schema.sql` — draft PostgreSQL/Supabase schema
- `supabase_config.example.js` — non-secret browser configuration template
- `BataiZW_Launch_Pack.md` — draft governance and launch checklist

## Privacy and legal review

Before public deployment, the project owner must complete Zimbabwean legal and
data-protection review, including Data Protection Authority obligations, privacy
terms, consent text, retention periods, moderation procedures, and incident
response. Do not collect real National ID numbers, passport numbers, full IMEI
numbers, location data, or victim information without a documented lawful basis
and a security-reviewed data model.
