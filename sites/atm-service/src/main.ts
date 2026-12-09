import "./service.css";
import { resolveAsset } from "./basePath";
import { renderLogoMarquee } from "./collaborators";
import { loadServiceConfig, type ServiceConfig } from "./config";
import {
  INTRO,
  NETWORK,
  SERVICE_TRACKS,
  SITE,
  UPCOMING,
  type ServiceTrack,
  type UpcomingFeature,
} from "./content";
import { DOWNLOAD_ICON } from "./icons";
import { TrackController } from "./trackController";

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
  const id = track.id;

  return `
    <article
      class="fn-card"
      data-track-card="${id}"
      aria-labelledby="track-${id}-title"
    >
      <div class="fn-cover" aria-hidden="false">
        <figure class="fn-pane">
          <figcaption class="fn-pane-tag">输入</figcaption>
          <img
            class="fn-pane-input"
            src="${escapeHtml(resolveAsset(track.inputFigure))}"
            alt="${escapeHtml(track.inputFigureAlt)}"
            loading="lazy"
            decoding="async"
          />
        </figure>
        <span class="fn-pane-arrow" aria-hidden="true"></span>
        <figure class="fn-pane">
          <figcaption class="fn-pane-tag">输出</figcaption>
          <img
            class="fn-pane-output"
            src="${escapeHtml(resolveAsset(track.figure))}"
            alt="${escapeHtml(track.figureAlt)}"
            loading="lazy"
            decoding="async"
          />
        </figure>
      </div>

      <div class="fn-body">
        <header class="fn-head">
          <h3 id="track-${id}-title">${escapeHtml(track.title)}</h3>
          <p class="fn-desc">${escapeHtml(track.description)}</p>
          <p class="fn-clinical">
            <span class="fn-clinical-label">临床意义</span>${escapeHtml(track.clinical)}
          </p>
          <div class="fn-tags">
            <span class="tag">${escapeHtml(track.inputTag)}</span>
            <span class="tag">${escapeHtml(track.outputTag)}</span>
          </div>
        </header>

        <div class="fn-actions">
          <button
            type="button"
            class="button button-primary fn-upload"
            data-role="upload"
            aria-controls="track-${id}-input"
            ${uploadState}
          >上传 CT</button>
          <p class="fn-hint">支持 .nii / .nii.gz / .mha，可一次选择多份影像。</p>
          <input
            id="track-${id}-input"
            class="visually-hidden"
            data-role="file-input"
            type="file"
            multiple
            accept=".nii,.nii.gz,.gz,.mha,application/gzip,application/x-gzip"
            tabindex="-1"
            aria-hidden="true"
            hidden
          />
        </div>

        <div class="progress-block upload-progress" data-role="upload-progress" hidden>
          <p class="progress-label" data-role="upload-label">正在上传影像… 0%</p>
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

        <section class="job-status" data-role="job-status" aria-labelledby="track-${id}-status-heading" hidden>
          <div class="job-status-head">
            <h4 id="track-${id}-status-heading">处理进度</h4>
            <span class="connection-note" data-role="connection" role="status" aria-live="polite" hidden></span>
          </div>

          <p class="queue-note" data-role="queue-note" hidden>正在排队等待算力…</p>

          <ol class="milestone-list" data-role="milestones" aria-label="处理步骤"></ol>

          <div class="inference-progress" data-role="inference" hidden>
            <div class="inference-head">
              <span class="inference-title">推理进度</span>
              <span class="inference-percent" data-role="inference-percent">0%</span>
              <span class="inference-count" data-role="inference-count">(0/0)</span>
            </div>
            <div
              class="progress-track"
              data-role="inference-bar"
              role="progressbar"
              aria-label="推理进度"
              aria-valuemin="0"
              aria-valuemax="100"
              aria-valuenow="0"
            ><span class="progress-fill" data-role="inference-fill"></span></div>
            <p class="inference-current" data-role="inference-current" hidden></p>
          </div>

          <div class="job-log-panel" data-role="log-panel" data-expanded="false">
            <button
              type="button"
              class="job-log-toggle"
              data-role="log-toggle"
              aria-expanded="false"
              aria-controls="track-${id}-log"
            >
              <span class="job-log-label">运行日志</span>
              <span class="job-log-latest" data-role="log-latest">等待服务器响应…</span>
              <span class="job-log-count" data-role="log-count">0 条</span>
              <span class="job-log-chevron" aria-hidden="true"></span>
            </button>
            <div
              class="job-log"
              id="track-${id}-log"
              data-role="log"
              role="log"
              aria-live="polite"
              aria-relevant="additions"
              aria-label="服务器运行日志"
            ></div>
          </div>
        </section>

        <section class="job-error-card" data-role="job-error" role="alert" aria-labelledby="track-${id}-error-heading" hidden>
          <h4 id="track-${id}-error-heading" data-role="error-heading">分析失败</h4>
          <p data-role="error-message"></p>
          <button type="button" class="button button-secondary" data-role="retry">重试</button>
        </section>

        <section class="job-complete" data-role="complete" aria-labelledby="track-${id}-complete-heading" hidden>
          <h4 id="track-${id}-complete-heading" class="analysis-complete">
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

/** Placeholder panel for a capability that is not available yet. */
function renderUpcomingCard(feature: UpcomingFeature): string {
  return `
          <article class="feature-card">
            <h3>${escapeHtml(feature.title)}介绍</h3>
          </article>`;
}

/** Affiliation marks shown above the network copy. */
function renderPartners(): string {
  return `
        <div class="partners">
          <img
            class="partner-mark partner-mark-ailab"
            src="${escapeHtml(resolveAsset("img/partners/ailab-logo.webp"))}"
            alt="上海人工智能实验室"
            width="452"
            height="260"
            decoding="async"
          /><span class="partners-divider" aria-hidden="true"></span><img
            class="partner-mark partner-mark-sjtu"
            src="${escapeHtml(resolveAsset("img/partners/sjtu-logo.webp"))}"
            alt="上海交通大学"
            width="437"
            height="114"
            decoding="async"
          />
        </div>`;
}

function renderIntro(): string {
  const paragraphs = INTRO.paragraphs
    .map((text) => `<p>${escapeHtml(text)}</p>`)
    .join("");
  const highlights = INTRO.highlights
    .map(
      (item) => `
          <div class="intro-highlight">
            <h3>${escapeHtml(item.title)}</h3>
            <p>${escapeHtml(item.text)}</p>
          </div>`,
    )
    .join("");

  return `
      <section class="intro" id="about" aria-labelledby="intro-title">
        <div class="intro-inner">
          <h2 id="intro-title">${escapeHtml(INTRO.title)}</h2>
          <div class="intro-body">${paragraphs}</div>
          <div class="intro-highlights">${highlights}
          </div>
        </div>
      </section>

      <section class="network" aria-labelledby="network-title">
        <h2 id="network-title" class="visually-hidden">${escapeHtml(NETWORK.marqueeLabel)}</h2>
        ${renderPartners()}
        <p class="network-lead">${escapeHtml(NETWORK.lead)}</p>
        ${renderLogoMarquee(NETWORK.marqueeLabel)}
      </section>

      <section class="upcoming" aria-labelledby="upcoming-title">
        <h2 id="upcoming-title" class="upcoming-title">更多能力（敬请期待）</h2>
        <div class="upcoming-grid">${UPCOMING.map(renderUpcomingCard).join("")}
        </div>
      </section>`;
}

/** Session chip shown only when the page runs behind the laboratory SSO. */
const LOGOUT_ICON = `<svg class="user-chip-icon" width="15" height="15" viewBox="0 0 24 24"
          fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"
          stroke-linejoin="round" aria-hidden="true"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/></svg>`;

const USER_CHIP = `
      <div class="user-chip" data-role="user-chip" hidden>
        <span class="user-chip-dot" aria-hidden="true"></span>
        <span class="user-chip-name" data-role="user-name"></span>
        <button type="button" class="user-chip-logout" data-role="logout"
          title="退出登录（同时退出实验室统一登录）">
          ${LOGOUT_ICON}<span>退出登录</span>
        </button>
      </div>`;

function renderApp(config: ServiceConfig): string {
  const apiAvailable = config.apiBase.length > 0;
  const tracks = SERVICE_TRACKS.map((track) =>
    renderTrackCard(track, apiAvailable),
  ).join("");
  const heroStyle = `--hero-image: url('${resolveAsset("img/hero-background.webp")}')`;

  return `
    <a class="skip-link" href="#main">跳至主要内容</a>

    <main id="main" class="page" tabindex="-1">
      ${config.sso ? USER_CHIP : ""}
      <section class="hero" aria-labelledby="service-page-title" style="${heroStyle}">
        <h1 id="service-page-title" lang="zh-CN">${escapeHtml(SITE.title)}</h1>
        <p class="hero-sub">${escapeHtml(SITE.subtitle)}</p>
      </section>

      <section class="functions" aria-labelledby="functions-heading">
        <h2 id="functions-heading" class="visually-hidden">分析功能</h2>
        <p class="service-config-notice" id="service-config-notice"${apiAvailable ? " hidden" : ""}>
          服务接口尚未配置。
        </p>
        <div class="fn-grid">${tracks}</div>
      </section>

      ${renderIntro()}
    </main>`;
}

async function initSsoChip(config: ServiceConfig): Promise<void> {
  const chip = document.querySelector<HTMLElement>('[data-role="user-chip"]');
  if (!chip) return;
  const base = config.apiBase;
  try {
    const response = await fetch(`${base}/api/sso/session`, {
      credentials: "same-origin",
      cache: "no-store",
    });
    if (!response.ok) return;
    const data = (await response.json()) as { displayName?: string };
    const label = chip.querySelector<HTMLElement>('[data-role="user-name"]');
    if (label) label.textContent = data.displayName || "已登录";
    chip.hidden = false;
  } catch {
    return;
  }

  chip
    .querySelector<HTMLButtonElement>('[data-role="logout"]')
    ?.addEventListener("click", (event) => {
      const button = event.currentTarget as HTMLButtonElement;
      button.disabled = true;
      // A full navigation: the server clears the session and bounces the
      // browser to the SSO login page, so no cached shell can linger.
      window.location.href = `${base}/_sso/logout`;
    });
}

async function mount(): Promise<void> {
  const app = document.getElementById("app");
  if (!app) return;

  const config = await loadServiceConfig();

  document.title = "AI呼吸专家";
  app.innerHTML = renderApp(config);

  if (config.sso) void initSsoChip(config);

  for (const track of SERVICE_TRACKS) {
    const root = app.querySelector<HTMLElement>(
      `[data-track-card="${track.id}"]`,
    );
    if (root) new TrackController(root, track, config);
  }
}

void mount();
