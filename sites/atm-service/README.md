# ATM26 Service website

A self-contained Vite + TypeScript single-page app for the ATM26 airway analysis
service. It is deployed as a GitHub Pages project site at
`https://journey1234-liu.github.io/atm-service/` (Vite base `/atm-service/`).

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
