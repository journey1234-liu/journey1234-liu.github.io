# ATM26 Service website

A self-contained Vite + TypeScript single-page app for the airway analysis
service at `https://www.atm-services.com.cn/atm-service/` (Vite base
`/atm-service/`).  It is built from this directory and deployed to the Aliyun
ECS; the old GitHub Pages copy under `journey1234-liu.github.io/atm-service/`
was retired on 2026-12-07.

The page has one panel and two independent track workflows:

1. Binary Airway Modeling
2. Branch-wise Airway Anatomical Labeling

Each workflow accepts `.nii`, `.nii.gz`, and `.mha` chest CT scans, uploads them
sequentially with XHR byte progress, submits the job, tracks the server over SSE
(with a 3-second polling fallback), and offers the resulting ZIP when the job
completes.

## Commands

```bash
npm ci
npm test
npm run build       # tsc --noEmit && vite build
npm run typecheck
npm run preview
```

The source requires Node 22 (`.nvmrc`). Build output goes to `dist/` with the
base path from `VITE_BASE_PATH`, defaulting to `/atm-service/`.

## Deployment

```bash
npm run build
rsync -a --delete --exclude data -e "ssh -i ~/.ssh/atm26_sg_ecs_ed25519" \
  dist/ root@47.84.229.237:/var/www/atm-service/
```

`data/` is excluded: the deployed `service-config.json` carries the production
API origin and must not be overwritten by the committed development copy.

## Runtime configuration

The API endpoint is **not baked into the JavaScript bundle**. The browser fetches

```
<site-base>/data/service-config.json
```

at page load, resolved against the Vite base path. Edit
`public/data/service-config.json` and rebuild to configure a deployment:

```json
{
  "apiBase": "https://example.trycloudflare.com",
  "challengeUrl": "https://journey1234-liu.github.io/atm26/",
  "maxFileSizeMB": 500,
  "maxFiles": 20,
  "accept": [".nii", ".nii.gz", ".mha"]
}
```

- `apiBase`: API origin (no trailing slash needed). While empty — which is the
  committed placeholder — upload buttons are disabled and the page shows
  “The service endpoint is not configured yet.”
- `challengeUrl`: header destination for “Challenge site”.
- `maxFileSizeMB` / `maxFiles`: enforced client-side per upload.
- `accept`: informational; the UI accepts the three documented CT extensions.

A missing, malformed, or timed-out config file falls back to
`{ apiBase: "", maxFileSizeMB: 500, maxFiles: 20 }` and the same disabled state.
The file is served verbatim from `public/`, so it can also be replaced on the
deployed static host without rebuilding if the base URL stays unchanged.

## Backend API used

- `POST /api/jobs`
- `PUT /api/jobs/{job_id}/files/{index}?name=...` (raw bytes, sequential)
- `POST /api/jobs/{job_id}/submit`
- `GET /api/jobs/{job_id}` (polling fallback every 3 s)
- `GET /api/jobs/{job_id}/events` (SSE, `event: update` snapshots)
- `GET /api/jobs/{job_id}/download`

The queued GPU wait and the reused upload bar for the Google Drive copy are
handled without treating them as errors; backend `detail` strings from intake
failures are shown verbatim.
