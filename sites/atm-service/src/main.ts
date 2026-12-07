import "./styles.css";
import "./service.css";
import { currentBase, resolveAsset } from "./basePath";
import {
  DEFAULT_CHALLENGE_URL,
  loadServiceConfig,
  type ServiceConfig,
} from "./config";
import {
  INPUT_TAG,
  OUTPUT_TAG,
  SERVICE_TRACKS,
  SITE,
  type ServiceTrack,
} from "./content";
import { DOWNLOAD_ICON } from "./icons";
import { TrackController } from "./trackController";
import { safeHttpUrl } from "./url";

function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function renderTrackCard(track: ServiceTrack, apiAvailable: boolean): string {
  const uploadState = apiAvailable
    ? ""
    : ' disabled aria-describedby="service-config-notice"';

  return `
    <article
      class="task-card service-track-card task-card--track-${track.id}"
      data-track-card="${track.id}"
      aria-labelledby="track-${track.id}-title"
    >
      <div class="service-track-cover">
        <span class="service-track-badge" aria-hidden="true">${track.number}</span>
        <div class="service-track-panes">
          <figure class="service-pane">
            <figcaption class="service-pane-tag">输入</figcaption>
            <img
              class="service-pane-input"
              src="${escapeHtml(resolveAsset(track.inputFigure))}"
              alt="${escapeHtml(track.inputFigureAlt)}"
              loading="lazy"
              decoding="async"
            />
          </figure>
          <span class="service-pane-arrow" aria-hidden="true"></span>
          <figure class="service-pane">
            <figcaption class="service-pane-tag">输出</figcaption>
            <img
              class="service-pane-output"
              src="${escapeHtml(resolveAsset(track.figure))}"
              alt="${escapeHtml(track.figureAlt)}"
              loading="lazy"
              decoding="async"
            />
          </figure>
        </div>
      </div>

      <div class="service-track-body">
        <div class="task-card-kicker">${escapeHtml(track.kicker)}</div>
        <h3 id="track-${track.id}-title">${escapeHtml(track.title)}</h3>
        <p class="service-track-description">${escapeHtml(track.description)}</p>
        <div class="service-track-tags">
          <span class="tag">${escapeHtml(INPUT_TAG)}</span>
          <span class="tag">${escapeHtml(OUTPUT_TAG)}</span>
        </div>

        <button
          type="button"
          class="button button-primary service-upload-button"
          data-role="upload"
          aria-controls="track-${track.id}-input"
          ${uploadState}
        >上传 CT</button>
        <input
          id="track-${track.id}-input"
          class="visually-hidden"
          data-role="file-input"
          type="file"
          multiple
          accept=".nii,.nii.gz,.gz,.mha,application/gzip,application/x-gzip"
          tabindex="-1"
          aria-hidden="true"
          hidden
        />

        <div class="progress-block upload-progress" data-role="upload-progress" hidden>
          <p class="progress-label" data-role="upload-label">Uploading your CT scans… 0%</p>
          <div
            class="progress-track"
            data-role="upload-bar"
            role="progressbar"
            aria-label="CT 影像上传进度"
            aria-valuemin="0"
            aria-valuemax="100"
            aria-valuenow="0"
          ><span class="progress-fill" data-role="upload-fill"></span></div>
        </div>

        <div class="selected-files" data-role="selected" hidden>
          <div class="selected-files-head">
            <span class="selected-files-title">已选影像
              <span class="selected-files-count" data-role="file-count"></span>
            </span>
            <button type="button" class="link-button" data-role="clear">清除</button>
          </div>
          <ul class="selected-file-list" data-role="file-list"></ul>
        </div>

        <div class="inline-notice inline-notice-error" data-role="file-error" role="alert" hidden></div>

        <p class="visually-hidden" data-role="live" role="status" aria-live="polite" aria-atomic="true"></p>

        <section class="job-status" data-role="job-status" aria-labelledby="track-${track.id}-status-heading" hidden>
          <div class="job-status-head">
            <h4 id="track-${track.id}-status-heading">处理进度</h4>
            <span class="connection-note" data-role="connection" role="status" aria-live="polite" hidden></span>
          </div>
          <ol class="milestone-list" data-role="milestones" aria-label="处理步骤"></ol>
          <p class="queue-note" data-role="queue-note" data-state="queued" hidden>正在等待空闲算力…</p>

          <div class="inference-progress" data-role="inference" hidden>
            <p class="inference-title">推理进度</p>
            <div class="inference-row">
              <div
                class="progress-track"
                data-role="inference-bar"
                role="progressbar"
                aria-label="推理进度"
                aria-valuemin="0"
                aria-valuemax="100"
                aria-valuenow="0"
              ><span class="progress-fill" data-role="inference-fill"></span></div>
              <span class="inference-percent" data-role="inference-percent">0%</span>
              <span class="inference-count" data-role="inference-count">(0/0)</span>
            </div>
            <p class="inference-current" data-role="inference-current" hidden></p>
          </div>

          <div class="job-log-panel">
            <div class="job-log-head">
              <span>运行日志</span>
              <span data-role="log-count">0 条</span>
            </div>
            <div
              class="job-log"
              data-role="log"
              role="log"
              aria-live="polite"
              aria-relevant="additions"
              aria-label="服务器运行日志"
            ></div>
          </div>
        </section>

        <section class="job-error-card" data-role="job-error" role="alert" aria-labelledby="track-${track.id}-error-heading" hidden>
          <h4 id="track-${track.id}-error-heading" data-role="error-heading">分析失败</h4>
          <p data-role="error-message"></p>
          <button type="button" class="button button-secondary" data-role="retry">重试</button>
        </section>

        <section class="job-complete" data-role="complete" aria-labelledby="track-${track.id}-complete-heading" hidden>
          <h4 id="track-${track.id}-complete-heading" class="analysis-complete">
            <span class="analysis-complete-icon" aria-hidden="true">✓</span>
            <span>分析完成</span>
          </h4>
          <p class="result-summary" data-role="result-summary" hidden></p>
          <div class="result-actions">
            <a class="button button-primary" data-role="download" hidden>
              <span class="button-icon" aria-hidden="true">${DOWNLOAD_ICON}</span>
              下载结果（.zip）
            </a>
            <button type="button" class="button button-secondary" data-role="new-analysis">
              开始新的分析
            </button>
          </div>
        </section>
      </div>
    </article>`;
}

function renderApp(config: ServiceConfig, challengeUrl: string): string {
  const apiAvailable = config.apiBase.length > 0;
  const base = currentBase();
  const tracks = SERVICE_TRACKS.map((track) =>
    renderTrackCard(track, apiAvailable),
  ).join("");

  return `
    <a class="skip-link" href="#main">跳至主要内容</a>
    <header class="site-header">
      <div class="header-inner">
        <a class="brand" href="${escapeHtml(base)}">
          <span class="brand-mark" aria-hidden="true">
            <svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v6.5"/><path d="M12 9.5 8.5 12.6"/><path d="M12 9.5l3.5 3.1"/><path d="M8.5 12.6v3.2"/><path d="M15.5 12.6v3.2"/><path d="M8.5 12.6 7 15.4"/><path d="M15.5 12.6 17 15.4"/></svg>
          </span>
          <span lang="zh-CN">${escapeHtml(SITE.title)}</span>
        </a>
        <nav class="nav" aria-label="主导航">
          <a class="nav-item" href="${escapeHtml(challengeUrl)}">${escapeHtml(SITE.headerLink)}</a>
        </nav>
      </div>
    </header>

    <main id="main" class="site-main" tabindex="-1">
      <section class="hero service-hero" aria-labelledby="service-page-title">
        <span class="hero-mark" aria-hidden="true">
          <svg viewBox="0 0 24 24" width="31" height="31" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2.5v6.7"/><path d="M12 9.2 8.2 12.4"/><path d="M12 9.2l3.8 3.2"/><path d="M8.2 12.4v3.3"/><path d="M15.8 12.4v3.3"/><path d="M8.2 12.4 6.6 15.3"/><path d="M15.8 12.4l1.6 2.9"/></svg>
        </span>
        <h1 id="service-page-title" lang="zh-CN">${escapeHtml(SITE.title)}</h1>
        <p class="subtitle">${escapeHtml(SITE.subtitle)}</p>
      </section>

      <section class="service-panel" aria-labelledby="service-heading">
        <h2 id="service-heading" class="visually-hidden">服务</h2>
        <p class="service-config-notice" id="service-config-notice"${apiAvailable ? " hidden" : ""}>
          服务接口尚未配置。
        </p>
        <div class="service-track-grid">${tracks}</div>
      </section>
    </main>`;
}

async function mount(): Promise<void> {
  const app = document.getElementById("app");
  if (!app) return;

  const config = await loadServiceConfig();
  const challengeUrl =
    safeHttpUrl(config.challengeUrl) ?? DEFAULT_CHALLENGE_URL;

  document.title = "AI呼吸专家";
  app.innerHTML = renderApp(config, challengeUrl);

  for (const track of SERVICE_TRACKS) {
    const root = app.querySelector<HTMLElement>(
      `[data-track-card="${track.id}"]`,
    );
    if (root) new TrackController(root, track, config);
  }
}

void mount();
