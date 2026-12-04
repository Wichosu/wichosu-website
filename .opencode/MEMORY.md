# Project memory

## Tooling

- **pnpm engine pin (2026-11-05):** `engines.pnpm` is `>=9`; it was `^9 || ^10`, which made every `pnpm` command fail on pnpm 11. `.yarnrc` used to carry `--install.ignore-engines true`, hiding the mismatch — do not reintroduce it.
- **pnpm build scripts (2026-11-05):** approvals live in `pnpm-workspace.yaml` (`onlyBuiltDependencies`); a `pnpm` field in `package.json` is ignored.
- **Global pnpm 11 cannot use this `node_modules` (2026-11-10):** the tree is a pnpm 10 install, so pnpm 11 aborts with `ERR_PNPM_ABORTED_REMOVE_MODULES_DIR_NO_TTY` and wants to purge it. Run scripts as `npx -y pnpm@10.27.0 run …`; do not let pnpm 11 reinstall.
- **Port 3000 belongs to another local app (2026-11-10):** `baul-chino` holds it, so run this site with `next dev --port 3100`. `playwright.config.ts` reads `PLAYWRIGHT_PORT` (default 3000) — pass `PLAYWRIGHT_PORT=3100`, or `reuseExistingServer` tests the wrong app.

## Deployment

- **Coolify builds `main`, not `develop` (2026-11-11):** a push to `develop` alone never deploys. `main` is protected by a ruleset ("Changes must be made through a pull request", GH013) — the flow is develop → PR → merge → auto-deploy. The app uses the **Railpack** build pack since 2026-12-04 (migrated off Nixpacks).
- **Clear Coolify's command overrides after switching build packs (2026-12-04):** the Install/Build/Start Command fields are stored per application and survive the switch. A stale `pnpm run migrate && pnpm run build` build command broke the first Railpack deploy; the generated plan is correct (`pnpm install --frozen-lockfile`, `pnpm run build`, `pnpm start`).
- **Never run `payload migrate` during the image build (2026-12-04):** build containers are not on the app's Docker network, so the Coolify Postgres hostname fails with `getaddrinfo ENOTFOUND <service-id>`. Migrations run in `pnpm start` (before `next start`), where the DB is reachable and a failure stops the container. Coolify's pre-deployment command runs in the _old_ container, and post-deployment failures are only logged. `payload migrate` prompts (and hangs with no TTY) if `payload_migrations` has a dev-mode row (`batch = -1`); only a dev-mode push creates one, so production does not — the local dev DB does.
- **Node is pinned to 22 by `railpack.json` (2026-12-04):** Railpack resolved `engines.node: '>=20.9.0'` to Node 20.20.2 (EOL) instead of a current LTS. Node version comes from `railpack.json` `packages.node`; pnpm comes from `packageManager` (10.27.0).
- **`pnpm-workspace.yaml` keeps `packages: ['.']` (2026-11-11):** Nixpacks' pnpm 9.15.9 aborted `pnpm i --frozen-lockfile` with `packages field missing or empty` when the file had only `onlyBuiltDependencies`; pnpm 10 tolerates the omission. Keep the key rather than depend on that. The repo's `Dockerfile` is a fallback; Coolify builds with Railpack.

## Payload access

- **Public collections need explicit `access.read` (2026-11-05):** Payload's default is authenticated-only, so `BookReview` and `Category` returned 401 to anonymous REST/GraphQL until `read: () => true` was added. Add it to every collection meant to be public.
- **Admin writes require the request origin in `csrf` (2026-12-04):** a cookie-authenticated write from an origin missing from the allowlist is treated as anonymous and returns 403 `You are not allowed to perform this action`, while reads still work because public reads need no auth. `src/payload.config.ts` now derives apex + `www` from `SITE_URL`, adds `localhost`/`127.0.0.1` on 3000/3100 in dev, and accepts `CSRF_ORIGINS` for preview URLs. This is what blocked saving on `www.wichosu.com`.

## Follow-ups

- **`www.wichosu.com` serves a full duplicate of the site (2026-12-04):** there is no redirect to the apex. The code tolerates www now, but a Cloudflare redirect to `https://wichosu.com` is still wanted for canonical URLs and to avoid origin bugs.
- **The local dev admin password was reset during CSRF testing (2026-12-04):** the `luiscalderonmiranda@gmail.com` row in the local `users` table no longer has its old password; change it in the admin when convenient.

## Frontend styling

- **Navbar animations need `tw-animate-css` (2026-11-05):** it must be imported in `src/app/(frontend)/global.css`; the navbar used `animate-enter-*`/`animate-exit-*` classes that exist nowhere. Use `animate-in`/`animate-out` + `slide-*`/`fade-*`/`zoom-*`.
- **The 17px body size is `--text-body`, not `--text-base` (2026-11-10):** `text-base` is Tailwind's built-in font-size, so a `--text-base` token is unreachable. Cream text on terracotta must be `text-[var(--color-base)]` for the same reason.
- **The article drop cap comes from `.article-body > p:first-of-type::first-letter` (2026-11-10):** content that starts with a heading, list or image silently gets no drop cap — that selector is the only thing drawing it.

## Content

- **The contact CTA is deliberately gone (2026-12-03):** the homepage no longer ends with "Have something in mind?", and the navbar has no Contact link — its only target was that section's anchor. Email stays in the hero and footer but is not promoted; do not restore the CTA or the nav item without asking.

## Frontend images

- **CMS images use `next/image` with `unoptimized` (2026-11-05):** image fields are free-text URLs from arbitrary hosts, and `next/image` throws for hosts missing from `images.remotePatterns`. `ContentImage` wraps this; keep `unoptimized` for CMS-sourced sources.
