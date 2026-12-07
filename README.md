# journey1234-liu.github.io

Personal GitHub Pages repository, currently hosting **two independent static
sites**:

| Site | Source | Deployed at | Notes |
|---|---|---|---|
| Personal homepage | `sites/homepage/` | `/` | hand-written HTML/CSS/JS; build substitutes cross-site links |
| ATM26 Challenge site | `sites/atm26/` | `/atm26/` | Vite + TypeScript SPA with the visitor panel; see its [README](sites/atm26/README.md) |

The sites share no files: `.github/workflows/deploy.yml` builds each one on its
own and assembles them into a single Pages artifact. Any site can therefore be
extracted into its own repository without touching the others — the ATM26 site
documents that recipe in
[`sites/atm26/README.md`](sites/atm26/README.md#standalone-repository).

`sites/atm-service/` is kept here as the source of the airway analysis service,
but it is **no longer part of the Pages artifact**: the service is served from
<https://www.atm-services.com.cn/atm-service/> on the Aliyun ECS.  Its API
origin is read at runtime from `data/service-config.json`, which the ECS copy
overrides; CI no longer builds or publishes it.

## Layout

```text
.
├── .github/workflows/deploy.yml   # builds all sites, deploys to Pages
├── sites/
│   ├── homepage/
│   │   ├── index.html  styles.css  script.js
│   │   ├── data/  pages/  assets/
│   │   ├── site.config.json       # atm26Url
│   │   └── build.mjs              # substitutes __ATM26_URL__, writes the deploy dir
│   ├── atm26/                     # self-contained Vite site (src/ tests/ public/ tools/)
│   └── atm-service/               # Vite client for the ECS-hosted service (not published here)
└── README.md
```

## Local development

```bash
# Personal homepage: build into a directory, then serve it
node sites/homepage/build.mjs --out /tmp/homepage
python3 -m http.server -d /tmp/homepage 8080

# ATM26 site
cd sites/atm26 && npm ci && npm run dev

# ATM26 Service site (point it at a backend by editing public/data/service-config.json)
cd sites/atm-service && npm ci && npm run dev
```

## Cross-site links

`index.html` and `data/news.json` carry the token `__ATM26_URL__`, which
`build.mjs` replaces with `atm26Url` from `sites/homepage/site.config.json`. To
move the ATM26 site to another URL or domain, change that one value (plus the
ATM26 site's own base path); no HTML edit is needed. The build fails when a
token survives, so a placeholder can never be deployed by accident.

## Visitor statistics

The **ATM26 site** shows an aggregate visitor panel on its home page — all-time
visits and a country/region breakdown, deliberately without a world map. The
numbers come from [GoatCounter](https://www.goatcounter.com/), which is
cookie-free and does not store IP addresses. The browser loads GoatCounter's
`count.js` only when `goatcounterCode` is set in
`sites/atm26/site.config.json`, and reads a snapshot (`data/visits.json`) so
the API token never reaches the browser. The committed snapshot is the fallback;
the deploy job overwrites it with fresh GoatCounter data after assembling the
site. The homepage is not tracked.

GoatCounter counts visits rather than raw pageviews: one visit per
User-Agent + IP per path per 8-hour session. Reloads and return visits within
that window do not add another count; the [ATM26 README](sites/atm26/README.md#visitor-statistics)
documents the rule and how to count every page load instead.

One-time setup:

1. The site is
   [`journey1234-liu.goatcounter.com`](https://journey1234-liu.goatcounter.com/);
   `goatcounterCode` in `sites/atm26/site.config.json` points at it, and
   `goatcounterPath` (`/atm26` — GoatCounter strips the trailing slash) is the
   path aggregated in the snapshot. An empty code removes the tracking snippet
   and hides the panel.
2. Create an API token with the stats/read permission in GoatCounter
   (`[username] → API`) and add it as the repository secret
   `GOATCOUNTER_API_TOKEN`.
3. Push. The deploy job writes `deploy/atm26/data/visits.json` after the site is
   assembled, and the daily scheduled run refreshes it. Without the token the
   committed snapshot is deployed, so the panel remains visible and the build
   still succeeds. To refresh immediately, run the workflow manually (Actions →
   Deploy sites to GitHub Pages → Run workflow).

To refresh the snapshot locally:

```bash
cd sites/atm26
GOATCOUNTER_API_TOKEN=... node tools/fetch_visits.mjs --out /tmp/visits.json
node --test tools/fetch_visits.test.mjs
```

## Deployment

Push to `master`: GitHub Actions builds the homepage, runs the ATM26 test suite
and visitor-tool tests, builds the ATM26 site, assembles `deploy/`
(`/` = homepage, `/atm26/` = ATM26 site), and publishes it. A daily schedule
rebuilds the same artifact so the ATM26 visitor snapshot stays fresh. GitHub
Pages must use **GitHub Actions** as its source (Settings → Pages).

The service site is deployed separately to the Aliyun ECS:
`cd sites/atm-service && npm run build`, then rsync `dist/` to
`/var/www/atm-service/` (excluding `data/`, which holds the host-specific API
configuration).  See its [README](sites/atm-service/README.md).

The ATM26 leaderboard data (`sites/atm26/public/data/leaderboard.json`) is
regenerated by an organizer-side publisher on the evaluation host, which commits
to this repository and thereby triggers the deployment above.
