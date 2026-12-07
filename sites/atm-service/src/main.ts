import "./styles.css";
import "./service.css";
import { currentBase, resolveAsset } from "./basePath";
import {
  DEFAULT_CHALLENGE_URL,
  loadServiceConfig,
  type ServiceConfig,
} from "./config";
import { IO_LINE, SERVICE_TRACKS, SITE, type ServiceTrack } from "./content";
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
      <div class="task-card-cover service-track-cover">
        <img
          class="service-track-figure"
          src="${escapeHtml(resolveAsset(track.figure))}"
          alt="${escapeHtml(track.figureAlt)}"
          loading="lazy"
          decoding="async"
        />
        <span class="service-track-badge" aria-hidden="true">${track.number}</span>
        <span class="task-card-cover-caption" aria-hidden="true">Track ${track.number} · CT service</span>
      </div>

      <div class="task-card-body service-track-body">
        <div class="task-card-kicker">${escapeHtml(track.kicker)}</div>
        <h3 id="track-${track.id}-title">${escapeHtml(track.title)}</h3>
        <p class="service-track-description">${escapeHtml(track.description)}</p>
        <p class="service-track-io">${escapeHtml(IO_LINE)}</p>

        <button
          type="button"
          class="button button-primary service-upload-button"
          data-role="upload"
          aria-controls="track-${track.id}-input"
          ${uploadState}
        >Upload CT</button>
        <input
          id="track-${track.id}-input"
          class="visually-hidden"
          data-role="file-input"
          type="file"
          multiple
          accept=".nii,.nii.gz,.mha"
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
            aria-label="CT scan upload progress"
            aria-valuemin="0"
            aria-valuemax="100"
            aria-valuenow="0"
          ><span class="progress-fill" data-role="upload-fill"></span></div>
        </div>

        <div class="selected-files" data-role="selected" hidden>
          <div class="selected-files-head">
            <span class="selected-files-title">Selected scans
              <span class="selected-files-count" data-role="file-count"></span>
            </span>
            <button type="button" class="link-button" data-role="clear">Clear</button>
          </div>
          <ul class="selected-file-list" data-role="file-list"></ul>
        </div>

        <div class="inline-notice inline-notice-error" data-role="file-error" role="alert" hidden></div>

        <p class="visually-hidden" data-role="live" role="status" aria-live="polite" aria-atomic="true"></p>

        <section class="job-status" data-role="job-status" aria-labelledby="track-${track.id}-status-heading" hidden>
          <div class="job-status-head">
            <h4 id="track-${track.id}-status-heading">Processing timeline</h4>
            <span class="connection-note" data-role="connection" role="status" aria-live="polite" hidden></span>
          </div>
          <ol class="milestone-list" data-role="milestones" aria-label="Processing milestones"></ol>
          <p class="queue-note" data-role="queue-note" data-state="queued" hidden>Waiting for a free GPU slot…</p>

          <div class="inference-progress" data-role="inference" hidden>
            <p class="inference-title">Inference progress</p>
            <div class="inference-row">
              <div
                class="progress-track"
                data-role="inference-bar"
                role="progressbar"
                aria-label="Inference progress"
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
              <span>Server log</span>
              <span data-role="log-count">0 entries</span>
            </div>
            <div
              class="job-log"
              data-role="log"
              role="log"
              aria-live="polite"
              aria-relevant="additions"
              aria-label="Server log output"
            ></div>
          </div>
        </section>

        <section class="job-error-card" data-role="job-error" role="alert" aria-labelledby="track-${track.id}-error-heading" hidden>
          <h4 id="track-${track.id}-error-heading">Analysis failed</h4>
          <p data-role="error-message"></p>
          <button type="button" class="button button-secondary" data-role="retry">Try again</button>
        </section>

        <section class="job-complete" data-role="complete" aria-labelledby="track-${track.id}-complete-heading" hidden>
          <h4 id="track-${track.id}-complete-heading" class="analysis-complete">
            <span class="analysis-complete-icon" aria-hidden="true">✓</span>
            <span>Analysis complete</span>
          </h4>
          <p class="result-summary" data-role="result-summary" hidden></p>
          <div class="result-actions">
            <a class="button button-primary" data-role="download" hidden>
              <span class="button-icon" aria-hidden="true">${DOWNLOAD_ICON}</span>
              Download results (.zip)
            </a>
            <button type="button" class="button button-secondary" data-role="new-analysis">
              Start a new analysis
            </button>
          </div>
          <p class="drive-note">
            <span data-role="drive-note-text">Results are stored in Google Drive.</span>
            <a data-role="drive-link" target="_blank" rel="noopener noreferrer" hidden>Open the results folder</a>
          </p>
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
    <a class="skip-link" href="#main">Skip to content</a>
    <header class="site-header">
      <div class="header-inner">
        <a class="brand" href="${escapeHtml(base)}">ATM26 Service</a>
        <nav class="nav" aria-label="Primary">
          <a class="nav-item" href="${escapeHtml(challengeUrl)}">${escapeHtml(SITE.headerLink)}</a>
        </nav>
      </div>
    </header>

    <main id="main" class="site-main" tabindex="-1">
      <section class="hero service-hero" aria-labelledby="service-page-title">
        <div class="section-kicker">${escapeHtml(SITE.kicker)}</div>
        <h1 id="service-page-title">ATM26 Service</h1>
        <p class="subtitle">${escapeHtml(SITE.subtitle)}</p>
        <p class="lede">${escapeHtml(SITE.lede)}</p>
      </section>

      <section class="panel service-panel" aria-labelledby="service-heading">
        <div class="section-kicker">${escapeHtml(SITE.serviceKicker)}</div>
        <h2 id="service-heading">${escapeHtml(SITE.serviceTitle)}</h2>
        <p class="service-intro">${escapeHtml(SITE.serviceIntro)}</p>
        <p class="service-config-notice" id="service-config-notice"${apiAvailable ? " hidden" : ""}>
          The service endpoint is not configured yet.
        </p>
        <div class="service-track-grid">${tracks}</div>
      </section>
    </main>

    <footer class="site-footer">
      <p>${escapeHtml(SITE.organizer)}</p>
      <p class="muted">${escapeHtml(SITE.footerNote)}</p>
      <p class="muted footer-legal">
        <a href="${escapeHtml(base)}privacy.html">Privacy policy</a>
        <span aria-hidden="true"> · </span>
        <a href="${escapeHtml(base)}terms.html">Terms of use</a>
      </p>
    </footer>`;
}

async function mount(): Promise<void> {
  const app = document.getElementById("app");
  if (!app) return;

  const config = await loadServiceConfig();
  const challengeUrl =
    safeHttpUrl(config.challengeUrl) ?? DEFAULT_CHALLENGE_URL;

  document.title = "ATM26 Service — Run the top-1 airway models on your CT";
  app.innerHTML = renderApp(config, challengeUrl);

  for (const track of SERVICE_TRACKS) {
    const root = app.querySelector<HTMLElement>(
      `[data-track-card="${track.id}"]`,
    );
    if (root) new TrackController(root, track, config);
  }
}

void mount();
