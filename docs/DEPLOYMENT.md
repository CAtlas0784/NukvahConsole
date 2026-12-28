# Deployment

The console is a static site. Both targets build the same code; only the base path differs.

| Variable | Default | Purpose |
|---|---|---|
| `VITE_BASE_PATH` | `/` | `/` for Vercel; `/<repository>/` for a GitHub Pages project site (the workflow sets it; `build:pages` defaults to `/NukvaConsole/`) |
| `VITE_DEFAULT_API_URL` | empty | Pre-fills the server URL on the connect screen |
| `VITE_ASSET_BASE_URL` | empty | Artwork you host and may use (`<base>/index.json` and `<base>/<IconName>.png`) |

These end up in public JavaScript. **Never** put tokens or passwords in them.

## Vercel

1. Push this repository to GitHub and import it in Vercel (framework: Vite — detected).
2. `vercel.json` sets `npm run build` → `dist/`, SPA rewrites (deep links and refresh work),
   long-cache headers for hashed assets and basic security headers.
3. Optionally set `VITE_DEFAULT_API_URL` / `VITE_ASSET_BASE_URL` in *Project → Settings →
   Environment Variables*.
4. Add the deployment origin (e.g. `https://nukva-console.vercel.app`) to the bridge's
   `allowedOrigins`.

## GitHub Pages

1. Push to a repository on **github.com**. The workflow skips itself on other hosts such as Gitea.
   GitHub Free needs a public repository for Pages.
2. *Settings → Pages → Build and deployment → Source: **GitHub Actions***.
3. Push to `main` (or run the workflow manually). `.github/workflows/pages.yml` runs the tests,
   builds with the base path Pages reports, and deploys `dist/`. A project site, a
   `<user>.github.io` site and a custom domain all work without changes.
4. Optional repository *variables*: `NUKVA_DEFAULT_API_URL`, `NUKVA_ASSET_BASE_URL`.
5. Add `https://<user>.github.io` (origin only — no path, lowercase) to the bridge's
   `allowedOrigins` and restart the server. Every Pages site of that account shares this origin, so
   all of them gain access to the bridge.
6. Open the site on the machine that runs the server and allow local network access when the
   browser asks. Preview mode works without a server, on any device.

**SPA routing on Pages:** the build copies `index.html` to `404.html`. Pages serves it for any
unknown path; the app boots with the correct base and the router renders the requested route,
so refreshing `/<repository>/characters` works. (Pages still sends HTTP 404 for those URLs; this
is the standard limitation of Pages and does not affect users.)

To build by hand, run `npm run build:pages`. It uses `/NukvaConsole/` unless `VITE_BASE_PATH` is
set; use `VITE_BASE_PATH=/` for a custom domain or user site.

## Connecting the console to SnezhnayaCore

The bridge is **local-only and has no tokens**: run the server and open the console on the same
machine, then connect to `http://127.0.0.1:<HTTP listener port>` (default `http://127.0.0.1:8088`,
from `server.http.bindPort` in `config.json`).

### 1. Bridge settings (optional)

The bridge is on by default; `nukva.json` in the server's working directory is optional
(template: `nukva.example.json`). Use it to turn the bridge off or to allow another console origin:

```json
{
  "enabled": true,
  "allowedOrigins": ["http://localhost:5173", "http://127.0.0.1:5173", "http://localhost:4173", "http://127.0.0.1:4173"]
}
```

Restart the server after changing it; the log shows `[Nukva] API bridge enabled at /nukva/v1 (local-only …`.

### 2. Run the console

`npm run dev` serves `http://localhost:5173` (`npm run preview` → `http://localhost:4173`); both
origins are allowed by default. For a hosted HTTPS copy, add its exact origin to `allowedOrigins`.
In Chromium, allow loopback network access for that origin when prompted. A denied browser
permission can prevent the request from reaching the bridge even with the correct CORS allowlist.

The local game-art cache is served by Vite dev and preview. Static builds use placeholders unless
an artwork host serves the verified `index.json` and matching PNGs over HTTPS. Configure CORS for
the console origin on that host.

Tailscale Serve, Cloudflare Tunnel and reverse proxies are **not** supported: requests that carry
forwarding headers are refused with `LOCAL_ONLY`.

### Troubleshooting

If the bridge returns HTTP 500 only for requests carrying an Origin header, check the server-wide
HTTP CORS policy. Phase 7 reproduced this with that policy enabled. With it disabled on the
test instance, the bridge handled its own CORS preflight and rejected unlisted origins.
Review any other routes that depend on the server-wide policy before changing it.


| Symptom | Cause |
|---|---|
| `NETWORK` on connect | Server down, wrong port, origin missing from CORS, or browser loopback permission blocked |
| `ORIGIN_NOT_ALLOWED` | Add the exact origin shown in the message to `allowedOrigins` |
| `BRIDGE_NOT_FOUND` / generic `{"retcode":0…}` | Bridge disabled (`enabled: false`), or another process owns the port |
| `LOCAL_ONLY` | Request did not come from this machine via 127.0.0.1/localhost, or went through a proxy/tunnel |
| `PLAYER_OFFLINE` | The bridge acts only on online players |
| `GAME_THREAD_TIMEOUT` | Server tick stalled or overloaded |
