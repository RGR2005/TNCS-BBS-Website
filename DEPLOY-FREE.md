# Free hosting for this site

## Option 1: Cloudflare Pages, static copy (public pages only)

`npm run export` (scripts/export-static.mjs) writes the public site to `out/` as plain
files. It reads `data/quotes.db` at build time, so the copy, colours, layout and
published samples you set in the admin are baked in. Run it on the machine that has
the database.

What changes in the static copy:

- No admin panel (`/admin` redirects to the home page). Edit locally with `npm run dev`,
  then export and upload again.
- Sample sheets are written as watermarked `.webp` files under `/sample-files/`.
- The assistant answers in the browser from the same built-in replies.
- No visitor statistics.
- The enquiry form: set `NEXT_PUBLIC_WEB3FORMS_KEY` before exporting (free key from
  https://web3forms.com, sent to the address that should receive enquiries) and each
  enquiry is emailed to you. Without a key, the form opens the visitor's email app,
  addressed to the studio email from Settings.
- Redirects for old links come from `public/_redirects`.

Steps:

```
$env:NEXT_PUBLIC_WEB3FORMS_KEY = "your-key"   # optional, PowerShell
npm run export
```

Cloudflare dashboard → Workers & Pages → Create application → Pages → Upload assets
(direct upload), name the project, drag in the `out` folder, deploy. Then add your
domain under the project's Custom domains. Repeat the export and upload after edits.

Do not connect the GitHub repository for automatic builds: the database is not in Git,
so a build there would only show the code defaults.

## Option 2: the full site (admin, enquiries, stats)

## Why the full site cannot run on Cloudflare Pages or Workers

The whole application state is one SQLite file, `data/quotes.db`, opened with Node's
built-in `node:sqlite` (`src/lib/db.ts`), and admin uploads are written to
`public/uploads` (`src/lib/media.ts`). Cloudflare Pages and Workers give a Node app
no writable disk and no `node:sqlite`, so the site cannot be deployed there as it
stands. A Workers build would mean porting every query to D1 and moving uploads to
R2 — a rewrite of the data layer, not a setting.

## What free does work

A free always-on VM runs Node 24 and keeps the database on disk; Cloudflare sits in
front of it on the free plan for DNS, TLS, caching and the tunnel, so the origin
needs no open ports and no public IP.

- **VM:** Oracle Cloud Always Free (Ampere ARM, 4 OCPU / 24 GB, 200 GB disk) — free
  with no end date. Any equivalent always-on free VM works; hosts that sleep or wipe
  the disk (Render free, Koyeb free, Hugging Face Spaces without paid storage) lose
  the database on restart, so they are unsuitable.
- **In front:** Cloudflare free plan + a named tunnel (`cloudflared`).

## Steps

1. Create the VM, choose Ubuntu 24.04, and add your SSH key.
2. Install Docker on it:
   ```
   curl -fsSL https://get.docker.com | sudo sh
   sudo usermod -aG docker $USER
   ```
3. Clone the repository and enter it:
   ```
   git clone <your repo url> bbs && cd bbs
   ```
4. In Cloudflare Zero Trust → Networks → Tunnels, create a tunnel, copy its token,
   then add a public hostname pointing at `http://app:3000`.
5. Create `.env` beside `docker-compose.yml`:
   ```
   CLOUDFLARE_TUNNEL_TOKEN=<token from step 4>
   SITE_URL=https://your-domain
   ```
6. Build and start:
   ```
   docker compose up -d --build
   ```
7. Open `https://your-domain/admin/login` and sign in with the first account. If the
   database is new, the oldest account is promoted on first open — see `RUN.txt` for
   the seed script.
8. Set the site address on the desk (Settings) so links and mail use the real domain,
   and set the mail sender on the Mail screen.

## What persists, and what to back up

Two named volumes hold everything that changes:

- `site-data` → `/app/data` (the SQLite database)
- `site-uploads` → `/app/public/uploads` (uploaded files)

Back up with:
```
docker run --rm -v bbs_site-data:/d -v $PWD:/out alpine tar czf /out/data-backup.tgz -C /d .
```

## Do not put these in Git

- `data/quotes.db` — carries the admin accounts and the saved mail credentials.
- The handover zips (`*.zip`) — each one embeds a copy of that same database.

Both are in `.gitignore`. The public download page links to files under
`public/files/`, so after deploying, copy those zips onto the server by hand (into
the `public/files` folder of the running container or the repo checkout) if the
download page is meant to work in production.
