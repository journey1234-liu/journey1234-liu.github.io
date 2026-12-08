# AI呼吸专家 service website

A self-contained Vite + TypeScript single-page app for the airway analysis
service at `https://www.atm-services.com.cn/atm-service/` (Vite base
`/atm-service/`).  It is built from this directory and deployed to the Aliyun
ECS; the old GitHub Pages copy under `journey1234-liu.github.io/atm-service/`
was retired on 2026-12-07.

The page is laid out as an editorial single column:

- **hero** — a dark lung-artwork band (`img/hero-background.webp`) with the white
  name and the one-line promise (“打造「AI呼吸专家」，为重大呼吸疾病防控构建「数字底座」”);
- **two function cards** — 二值气道建模 (binary mask) and 多类气道建模
  (multi-class labels), each with a description, its clinical significance, the
  accepted formats, and its own upload → progress → log → download workflow;
- **简介 (intro)** — the digital-lung narrative plus two centred highlights (全景式解剖建模, 谱系化语义标定);
- **合作机构 strip** — an auto-scrolling marquee of collaborating institutions;
- **更多能力** — placeholder panels for 数字肺数据平台 and 重症肺炎演化 (a
  centred “<name>介绍” heading only; deliberately no artwork, no status badge
  and no links).

Each function accepts `.nii`, `.nii.gz`, and `.mha` chest CT scans, uploads them
sequentially with XHR byte progress, submits the job, tracks the server over SSE
(with a 3-second polling fallback), and offers the resulting ZIP when the job
completes.

### Run log

The run log is collapsed by default and shows only the newest line next to the
“运行日志” label, so an idle card stays compact. Clicking the header expands the
full server log (the same list the service has always shown); the toggle is a
real button with `aria-expanded`/`aria-controls`, and the latest line keeps the
severity colour of its entry.

### SSO deployment

The same source is built with `VITE_BASE_PATH=/` and served at
<https://respiratory.discovery.intern-ai.org.cn/>, the only visitor entry: nginx
gates every request behind the laboratory SSO (see
`../../atm-service/docs/SSO_INTEGRATION.md`), and the legacy
`www.atm-services.com.cn/atm-service/` 302s there. That build's
`data/service-config.json` sets `"sso": true`, which renders the session chip
(top-right: signed-in name plus a high-contrast 退出登录 button); the default
build omits the field and stays open.

### Waiting queue

When the backend reports `queue` on a job snapshot (the job is waiting for one of
the 8 GPU slots), the card shows a queue banner above the milestones: position
(“前方还有 N 个任务”), slot occupancy (“算力 8 卡 · 当前占用 M”) and, when the
backend can estimate it, the expected wait. The server also appends queue lines
to the run log as the position changes.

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
  "maxFileSizeMB": 500,
  "maxFiles": 20,
  "accept": [".nii", ".nii.gz", ".mha"]
}
```

- `apiBase`: API origin (no trailing slash needed). While empty — which is the
  committed placeholder — upload buttons are disabled and the page shows
  “The service endpoint is not configured yet.”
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
- `GET /api/jobs/{job_id}` (polling fallback every 3 s; carries `queue` while waiting)
- `GET /api/jobs/{job_id}/events` (SSE, `event: update` snapshots)
- `GET /api/jobs/{job_id}/download`

The queued GPU wait and the reused upload bar for the Google Drive copy are
handled without treating them as errors; backend `detail` strings from intake
failures are shown verbatim. The `queue` object is parsed defensively: a missing
or malformed value simply hides the queue banner.
