# BataiZW — Quick Deploy & Android Install Guide ($0 Free Hosting)

Everything in this folder is **already wired as an installable PWA** (`manifest.json`, `icon-512.png`, and `sw.js` are linked directly inside `index.html`).

## Option A — Cloudflare Pages or Netlify Drop (Fastest, 2 Minutes)
1. Sign up free at https://app.netlify.com/drop (or Cloudflare Pages).
2. Drag and drop this extracted folder onto the page.
3. Copy your live HTTPS URL and paste it into your WhatsApp Community description (`https://chat.whatsapp.com/FgzruoBeN3YA3UGXkz2DEv`).

## Option B — GitHub Pages (Free Forever)
1. Create a free GitHub repo named `bataizw` (Public).
2. Upload all files from this folder directly to the main branch.
3. Go to **Settings -> Pages -> Deploy from branch (`main` / `/root`) -> Save**.
4. Open `https://<your-username>.github.io/bataizw/` on your Android phone.

## Install as an App on Android (e.g. Gtel Delta 17)
1. Open the live HTTPS link in Chrome.
2. Tap Menu (`⋮`) -> **Add to Home screen / Install app**.
3. The BataiZW shield icon appears on your home screen.

## Connecting the Real Database (When Ready)
1. Create a free project at https://supabase.com
2. Open **SQL Editor**, paste the contents of `bataizw_schema.sql`, and click **Run**.
3. Fill in `supabase_config.example.js` with your real Project URL & anon key when integrating live persistence.

**WhatsApp Desk:** +263 719 244 155
**WhatsApp Community:** https://chat.whatsapp.com/FgzruoBeN3YA3UGXkz2DEv

## Optional ChatGPT Integration

For the BataiAI assistant to use OpenAI instead of local demo answers:

1. Deploy the repository with Netlify.
2. Add `OPENAI_API_KEY` in **Site configuration -> Environment variables**.
3. Optionally add `OPENAI_MODEL` (`gpt-4o-mini` is used by default).
4. Redeploy the site.

Never place the API key in `index.html`, a `supabase_config.js` file, or another
browser-loaded file. The repository's Netlify function keeps it server-side.
