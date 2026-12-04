// Static page renderers. Each returns an HTML string; content comes from
// `content.ts` so copy can be edited without touching markup.

import {
  SITE,
  IMAGES,
  TRACKS,
  INTRODUCTION,
  TRACKS_INTRO,
  TRACK3_NOTICE,
  NEWS,
  WORKSHOP,
  RANKING_POLICY_DESCRIPTION,
  TIMELINE,
  ORGANIZERS,
  COLLABORATORS,
  CITATIONS,
  FAQ,
  CONTACT,
  COMMON_PITFALLS,
  SUBMISSION_PORTALS,
  SUBMISSION_TIPS,
  TRACK3_LABEL_INTRO,
  TRACK3_PROXIMAL_LABELS,
  TRACK3_SEGMENTAL_LABELS,
  TRACK3_LABEL_NOTES,
  LINKS,
} from "./content";
import type {
  WorkshopAgendaItem,
  WorkshopPhoto,
  CollaboratorLogo,
  Track3Label,
  TrackLabelFigure,
  TrackInfo,
  TrackFigure,
  TrackFigurePane,
} from "./content";
import { GITHUB_ICON, HUGGINGFACE_ICON, TRACK_ICONS } from "./icons";
import { resolveAsset } from "./basePath";
import { metricLabel } from "./metricLabels";

function escapeHtml(value: unknown): string {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

/** Inline link placeholders used inside content.ts strings. */
const INLINE_LINKS: Record<string, { href: string; label: string }> = {
  leaderboard: { href: "#/leaderboard/longterm-test", label: "leaderboard" },
  guidelines: {
    href: "https://github.com/EndoluminalSurgicalVision-IMR/Airway-Tree-Modeling-26/tree/master/baseline-and-submission-guideline",
    label: "guidelines",
  },
  "batch contract section": {
    href: "https://github.com/EndoluminalSurgicalVision-IMR/Airway-Tree-Modeling-26/tree/master/baseline-and-submission-guideline#batch-execution-validation--final-test-phases",
    label: "batch contract section",
  },
};

/** Escape plain text, then expand {placeholder} tokens into safe inline links. */
function renderInlineLinks(value: string): string {
  let html = escapeHtml(value);
  for (const [token, link] of Object.entries(INLINE_LINKS)) {
    const rel = link.href.startsWith("http")
      ? ' rel="noopener noreferrer" target="_blank"'
      : "";
    const anchor = `<a href="${escapeHtml(link.href)}"${rel}>${escapeHtml(link.label)}</a>`;
    html = html.replaceAll(`{${token}}`, anchor);
  }
  return html;
}

/** Badge shown after the session text for non-team agenda slots. */
const AGENDA_KIND_LABEL: Partial<Record<WorkshopAgendaItem["kind"], string>> = {
  invited: "Invited talk",
  award: "Award ceremony",
};

function renderAgendaRow(item: WorkshopAgendaItem): string {
  const badge = AGENDA_KIND_LABEL[item.kind];
  return `
          <tr>
            <td class="workshop-time">${escapeHtml(item.time)}</td>
            <td>${escapeHtml(item.session)}${
              badge ? ` <span class="workshop-kind">${escapeHtml(badge)}</span>` : ""
            }</td>
            <td>${escapeHtml(item.speaker)}</td>
          </tr>`;
}

/**
 * One slide of the auto-scrolling photo strip. The strip renders the same set
 * twice so a -50% translation loops seamlessly; the second copy is hidden from
 * assistive technology to avoid reading every caption twice.
 */
function renderPhotoFigure(photo: WorkshopPhoto, duplicate: boolean): string {
  return `
            <figure class="photo-marquee-item"${duplicate ? ' aria-hidden="true"' : ""}>
              <img
                src="${escapeHtml(resolveAsset(photo.src))}"
                alt="${escapeHtml(photo.alt)}"
                width="${escapeHtml(photo.width)}"
                height="${escapeHtml(photo.height)}"
                decoding="async"
              />
              <figcaption>${escapeHtml(photo.caption)}</figcaption>
            </figure>`;
}

/** Home-page section for the MICCAI 2026 workshop day: agenda + photos. */
function renderWorkshopSection(): string {
  const agendaRows = WORKSHOP.agenda.map(renderAgendaRow).join("");
  const photoSet = WORKSHOP.photos.map((p) => renderPhotoFigure(p, false)).join("");
  const photoSetDuplicate = WORKSHOP.photos.map((p) => renderPhotoFigure(p, true)).join("");

  return `
    <section class="panel workshop-panel" id="workshop">
      <div class="section-kicker">${escapeHtml(WORKSHOP.kicker)}</div>
      <h2>${escapeHtml(WORKSHOP.title)}</h2>
      <ul class="workshop-meta">
        <li><strong>When:</strong> ${escapeHtml(WORKSHOP.when)}</li>
        <li><strong>Where:</strong> ${escapeHtml(WORKSHOP.where)}</li>
        <li><strong>Hosts:</strong> ${escapeHtml(WORKSHOP.hosts)}</li>
      </ul>
      <p>${escapeHtml(WORKSHOP.intro)}</p>
      <h3>Agenda</h3>
      <p class="muted workshop-note">${escapeHtml(WORKSHOP.agendaNote)}</p>
      <div class="table-wrap">
        <table class="workshop-agenda">
          <thead>
            <tr>
              <th scope="col">Time</th>
              <th scope="col">Session</th>
              <th scope="col">Speaker</th>
            </tr>
          </thead>
          <tbody>${agendaRows}
          </tbody>
        </table>
      </div>
      <details class="workshop-slide">
        <summary>Original agenda slide</summary>
        <img
          src="${escapeHtml(resolveAsset(WORKSHOP.agendaSlide.src))}"
          alt="${escapeHtml(WORKSHOP.agendaSlide.alt)}"
          loading="lazy"
        />
      </details>
      <h3>${escapeHtml(WORKSHOP.photosTitle)}</h3>
      <p class="muted workshop-note">${escapeHtml(WORKSHOP.photosNote)}</p>
      <div class="photo-marquee" role="group" aria-label="Workshop photos">
        <div
          class="photo-marquee-track"
          style="animation-duration: ${escapeHtml(WORKSHOP.photos.length * 8)}s"
        >
          <div class="photo-marquee-set">${photoSet}
          </div>
          <div class="photo-marquee-set" aria-hidden="true">${photoSetDuplicate}
          </div>
        </div>
      </div>
      <p class="workshop-results">
        <a
          href="${escapeHtml(WORKSHOP.resultsUrl)}"
          rel="noopener noreferrer"
          target="_blank"
        >${escapeHtml(WORKSHOP.resultsLinkLabel)}</a>
      </p>
    </section>`;
}

/**
 * One mark of the collaborator strip. The strip renders the same set twice so a
 * -50% translation loops seamlessly; the second copy is hidden from assistive
 * technology, which reads the names once.
 */
function renderCollaboratorLogo(logo: CollaboratorLogo): string {
  return `
            <div class="logo-marquee-item">
              <img
                src="${escapeHtml(resolveAsset(logo.src))}"
                alt="${escapeHtml(logo.name)}"
                width="${escapeHtml(logo.width)}"
                height="${escapeHtml(logo.height)}"
                style="--logo-ratio: ${(logo.width / logo.height).toFixed(3)}"
                loading="eager"
                decoding="async"
              />
            </div>`;
}

/** Display height of a mark, mirrored from `.logo-marquee-item img`. */
const LOGO_ROW_HEIGHT = 60;
/** Widest a single mark may render, mirrored from the same rule. */
const LOGO_MAX_WIDTH = 300;
/** Gap between marks in a row, mirrored from `.logo-marquee-row`. */
const LOGO_ROW_GAP = 24;

function logoDisplayWidth(logo: CollaboratorLogo): number {
  const ratio = logo.width / logo.height;
  return Math.min(LOGO_MAX_WIDTH, LOGO_ROW_HEIGHT * ratio);
}

/**
 * Split the alphabetical list into the two rows of the band. Each row scrolls
 * on its own track, so a shorter row can no longer leave a hole at the seam;
 * balancing the widths still keeps both rows at the same speed and density.
 */
function splitCollaboratorRows(logos: CollaboratorLogo[]): [CollaboratorLogo[], CollaboratorLogo[]] {
  const widths = logos.map(logoDisplayWidth);
  let left = 0;
  let best = 1;
  let bestDelta = Infinity;
  for (let index = 1; index < logos.length; index += 1) {
    left += widths[index - 1] + (index > 1 ? LOGO_ROW_GAP : 0);
    const right = widths.slice(index).reduce((sum, width) => sum + width, 0)
      + LOGO_ROW_GAP * (logos.length - index - 1);
    const delta = Math.abs(left - right);
    if (delta < bestDelta) {
      bestDelta = delta;
      best = index;
    }
  }
  return [logos.slice(0, best), logos.slice(best)];
}

/** One row of marks; order is preserved so the band stays alphabetical. */
function renderCollaboratorRow(logos: CollaboratorLogo[]): string {
  return logos.map(renderCollaboratorLogo).join("");
}

/** One row rendered twice: translating the track by -50% lands on itself. */
function renderCollaboratorTrack(logos: CollaboratorLogo[]): string {
  const row = renderCollaboratorRow(logos);
  // One loop travels one copy. Scale the duration with the row so every row
  // keeps the same optical speed (about 60 px/s) as the list grows.
  const loopWidth = logos.reduce((sum, logo) => sum + logoDisplayWidth(logo), 0)
    + LOGO_ROW_GAP * logos.length;
  const duration = Math.max(30, Math.round(loopWidth / 60));
  return `
          <div class="logo-marquee-track" style="--marquee-duration: ${duration}s">
            <div class="logo-marquee-row">${row}
            </div>
            <div class="logo-marquee-row" aria-hidden="true">${row}
            </div>
          </div>`;
}

/** Closing home-page band crediting the challenge series' collaborators. */
function renderCollaboratorsSection(): string {
  const tracks = splitCollaboratorRows(COLLABORATORS.logos).map(renderCollaboratorTrack).join("");
  return `
    <section class="panel collaborators-panel" id="collaborators">
      <div class="section-kicker">${escapeHtml(COLLABORATORS.kicker)}</div>
      <h2>${escapeHtml(COLLABORATORS.title)}</h2>
      <p class="muted collaborators-intro">${escapeHtml(COLLABORATORS.intro)}</p>
      <div class="logo-marquee" role="group" aria-label="Collaborating institutions">${tracks}
      </div>
    </section>`;
}

/** Thumbnail (or full asset) used inside a home-page task pane. */
function renderTaskImage(pane: TrackFigurePane): string {
  const src = pane.thumbSrc ?? pane.src;
  const width = pane.thumbSrc ? pane.thumbWidth : pane.width;
  const height = pane.thumbSrc ? pane.thumbHeight : pane.height;
  if (!src) return "";
  return `<img
          src="${escapeHtml(resolveAsset(src))}"
          alt="${escapeHtml(pane.alt ?? "")}"
          ${width ? `width="${width}"` : ""}
          ${height ? `height="${height}"` : ""}
          loading="lazy"
          decoding="async"
        />`;
}

/** Small input/output pane used by the home-page task cards. */
function renderTaskPane(pane: TrackFigurePane, role: "input" | "output"): string {
  return `
        <div class="task-pane task-pane--${role}">
          <span class="task-pane-tag">${escapeHtml(pane.label)}</span>
          <div class="task-pane-canvas">${renderTaskImage(pane)}</div>
          <span class="task-pane-kind">${escapeHtml(pane.kind)}</span>
        </div>`;
}

/**
 * Vertical filmstrip for a frame sequence. The home card shows the start,
 * middle and final frames; the Tracks page shows every frame, first at the top.
 */
function renderFrameStrip(fig: TrackFigure, context: "home" | "tracks"): string {
  const frames = fig.frames ?? [];
  const selected =
    context === "tracks" || frames.length === 0
      ? frames
      : [frames[0], frames[Math.floor(frames.length / 2)], frames[frames.length - 1]];
  const items = selected
    .map((frame) => {
      const tag = frame.label ?? "";
      // The large Tracks figure names the landmark next to every frame; the
      // compact home card keeps its timeline-only treatment.
      const anatomy =
        context === "tracks" && frame.anatomy
          ? `<span class="seq-anatomy">${escapeHtml(frame.anatomy)}</span>`
          : "";
      return `
          <li class="seq-step${anatomy ? " seq-step--labelled" : ""}">
            <figure class="seq-frame">
              <img
                src="${escapeHtml(resolveAsset(frame.src))}"
                alt="${escapeHtml(frame.alt)}"
                width="${frame.width}"
                height="${frame.height}"
                loading="lazy"
                decoding="async"
              />
              <figcaption>
                <span class="seq-tag">f${escapeHtml(tag)}</span>
              </figcaption>
            </figure>${anatomy}
          </li>`;
    })
    .join("");
  return `
        <ol class="seq-strip seq-strip--${context}" role="group" aria-label="${escapeHtml(fig.input.kind)} in time order, first frame at the top">${items}
        </ol>`;
}

/** Ranking-metric chips shared by the visual and text-only task cards. */
function renderTaskMetrics(track: TrackInfo): string {
  const metrics = track.metrics
    .slice(0, 3)
    .map((metric) => `<li>${metricLabel(metric.name)}</li>`)
    .join("");
  const more =
    track.metrics.length > 3
      ? `<li class="task-metric-more">+${track.metrics.length - 3}</li>`
      : "";
  return `<ul class="task-metrics" aria-label="Ranking metrics">${metrics}${more}</ul>`;
}

/** Track glyph for a card that has no demo figure yet. */
function taskIcon(slug: string): string {
  if (slug === "track-1") return TRACK_ICONS.t1;
  if (slug === "track-2") return TRACK_ICONS.t2;
  return TRACK_ICONS.t3;
}

/** Text-only card, used while a track's visual demo is still being designed. */
function renderTextTaskCard(track: TrackInfo): string {
  return `
      <article class="task-card task-card--${escapeHtml(track.slug)} task-card--text">
        <div class="task-card-cover" aria-hidden="true">
          ${track.coverNumber ? `<span class="task-card-cover-number">${escapeHtml(track.coverNumber)}</span>` : ""}
          ${track.coverCaption ? `<span class="task-card-cover-caption">${escapeHtml(track.coverCaption)}</span>` : ""}
          <span class="task-card-icon">${taskIcon(track.slug)}</span>
        </div>
        <div class="task-card-body">
          <div class="task-card-kicker">${escapeHtml(track.cardKicker)}</div>
          <h3>${escapeHtml(track.cardTitle)}</h3>
          <p>${escapeHtml(track.cardShort)}</p>
          ${renderTaskMetrics(track)}
          <a class="task-card-link" href="#/tracks/${escapeHtml(track.slug)}" aria-label="${escapeHtml(track.cardTitle)} track details">Track details <span aria-hidden="true">&rarr;</span></a>
        </div>
      </article>`;
}

/** One track card in the home-page Tasks panel. */
function renderTaskCard(track: TrackInfo): string {
  const fig = track.figure;
  if (!fig) return renderTextTaskCard(track);
  const media = fig.frames?.length
    ? `<div class="task-card-sequence">
          <div class="task-card-sequence-input">
            <span class="task-pane-tag">${escapeHtml(fig.input.label)}</span>
            ${renderFrameStrip(fig, "home")}
          </div>
          <span class="task-media-arrow" aria-hidden="true"><span></span></span>
          ${
            fig.output
              ? `<div class="task-pane task-pane--output task-pane--sequence-output">
            <span class="task-pane-tag">${escapeHtml(fig.output.label)}</span>
            <div class="task-pane-canvas">${renderTaskImage(fig.output)}</div>
          </div>`
              : ""
          }
        </div>`
    : `<div class="task-card-panes">
          ${renderTaskPane(fig.input, "input")}
          <span class="task-media-arrow" aria-hidden="true"><span></span></span>
          ${fig.output ? renderTaskPane(fig.output, "output") : ""}
        </div>`;
  return `
      <article class="task-card task-card--${escapeHtml(track.slug)}">
        <div class="task-card-media">${media}
        </div>
        <div class="task-card-body">
          <div class="task-card-kicker">${escapeHtml(track.cardKicker)}</div>
          <h3>${escapeHtml(track.cardTitle)}</h3>
          <p>${escapeHtml(track.cardShort)}</p>
          ${renderTaskMetrics(track)}
          <a class="task-card-link" href="#/tracks/${escapeHtml(track.slug)}" aria-label="${escapeHtml(track.cardTitle)} track details">Track details <span aria-hidden="true">&rarr;</span></a>
        </div>
      </article>`;
}

/** Large input/output pane on the Tracks page. */
function renderTrackFigurePane(
  pane: TrackFigurePane,
  role: "input" | "output",
  noteFirst = false,
): string {
  const img = pane.src
    ? `<img
            src="${escapeHtml(resolveAsset(pane.src))}"
            alt="${escapeHtml(pane.alt ?? "")}"
            ${pane.width ? `width="${pane.width}"` : ""}
            ${pane.height ? `height="${pane.height}"` : ""}
            loading="lazy"
            decoding="async"
          />`
    : "";
  const note = `<p class="track-figure-note">${escapeHtml(pane.note)}</p>`;
  return `
        <div class="track-figure-pane track-figure-pane--${role}">
          <div class="track-figure-head">
            <span class="track-figure-tag">${escapeHtml(pane.label)}</span>
            <span class="track-figure-kind">${escapeHtml(pane.kind)}</span>
          </div>
          ${noteFirst ? note : ""}
          <div class="track-figure-canvas">${img}</div>
          ${noteFirst ? "" : note}
        </div>`;
}

/** Colour key for the class surfaces of a track figure. */
function renderFigureLegend(fig: TrackFigure): string {
  if (!fig.legend?.length) return "";
  return `<ul class="track-figure-legend">${fig.legend
    .map(
      (item) =>
        `<li><span class="legend-swatch ${escapeHtml(item.className)}" aria-hidden="true"></span>${escapeHtml(item.label)}</li>`,
    )
    .join("")}</ul>`;
}

/** Demo figure shared by the home Tasks cards and the Tracks page. */
function renderTrackFigure(track: TrackInfo): string {
  const fig = track.figure;
  if (!fig) return "";
  if (fig.frames?.length) {
    return `
      <figure class="track-figure track-figure--${escapeHtml(track.slug)} track-figure--sequence">
        <div class="track-figure-grid track-figure-grid--sequence">
          <div class="track-figure-pane track-figure-pane--sequence">
            <div class="track-figure-head">
              <span class="track-figure-tag">${escapeHtml(fig.input.label)}</span>
              <span class="track-figure-kind">${escapeHtml(fig.input.kind)}</span>
            </div>
            <p class="track-figure-note">${escapeHtml(fig.input.note)}</p>
            ${renderFrameStrip(fig, "tracks")}
          </div>
          <span class="track-figure-arrow" aria-hidden="true"><span></span></span>
          ${fig.output ? renderTrackFigurePane(fig.output, "output", true) : ""}
        </div>
        ${renderFigureLegend(fig)}
        <figcaption>${escapeHtml(fig.caption)}</figcaption>
      </figure>`;
  }
  return `
    <figure class="track-figure track-figure--${escapeHtml(track.slug)}">
      <div class="track-figure-grid">
        ${renderTrackFigurePane(fig.input, "input")}
        <span class="track-figure-arrow" aria-hidden="true"><span></span></span>
        ${fig.output ? renderTrackFigurePane(fig.output, "output") : ""}
      </div>
      ${renderFigureLegend(fig)}
      <figcaption>${escapeHtml(fig.caption)}</figcaption>
    </figure>`;
}

export function renderHome(): string {
  const introHtml = INTRODUCTION.map((p) => `<p>${escapeHtml(p)}</p>`).join("");
  const newsHtml = NEWS.length
    ? NEWS.map(
        (n) => `<li><strong>${escapeHtml(n.date)}</strong> — ${escapeHtml(n.title)}<br /><span class="muted">${escapeHtml(n.detail)}</span></li>`,
      ).join("")
    : "<li>No news yet.</li>";
  const trackCards = TRACKS.map(renderTaskCard).join("");

  return `
    <section class="panel hero-banner-panel">
      <img
        class="hero-banner"
        src="${escapeHtml(resolveAsset(IMAGES.banner))}"
        alt="${escapeHtml(SITE.fullTitle)} banner"
      />
    </section>
    <section class="panel hero">
      <div class="section-kicker">Airway Tree Modeling &middot; 2026</div>
      <h1>${escapeHtml(SITE.title)}</h1>
      <p class="subtitle">${escapeHtml(SITE.tagline)}</p>
      <p class="lede">${escapeHtml(SITE.intro)}</p>
      <div class="cta-row">
        <a class="cta" href="#/leaderboard">View leaderboard</a>
        <span class="cta-pair">
          <a class="cta cta-resource" href="${escapeHtml(LINKS.github)}" target="_blank" rel="noopener noreferrer">
            <span class="cta-icon">${GITHUB_ICON}</span>Code
          </a>
          <a class="cta cta-resource" href="${escapeHtml(LINKS.huggingFace)}" target="_blank" rel="noopener noreferrer">
            <span class="cta-icon">${HUGGINGFACE_ICON}</span>Model
          </a>
        </span>
        <a class="cta" href="#/rules">Submit Your Algorithm</a>
      </div>
    </section>
    <section class="panel status-card">
      <div class="section-kicker">${escapeHtml(TRACK3_NOTICE.kicker)}</div>
      <p class="status-text">
        <strong class="status-title">${escapeHtml(TRACK3_NOTICE.title)}</strong>
        <strong class="status-emphasis">${escapeHtml(TRACK3_NOTICE.emphasis)}</strong>${escapeHtml(TRACK3_NOTICE.after)}
      </p>
    </section>
    <section class="panel tasks-panel">
      <div class="section-kicker">Tasks</div>
      <h2>Tracks</h2>
      <p class="tasks-intro">
        Each track turns a different data view into a structured airway
        prediction. The visual examples below use training data to show the
        input and output representation for the task.
      </p>
      <div class="home-tracks">${trackCards}</div>
      <p class="muted home-tracks-note">${escapeHtml(TRACKS_INTRO)}</p>
      <p class="tasks-more"><a href="#/tracks">Metric definitions and track details</a></p>
    </section>
    <section class="panel">
      <div class="section-kicker">News</div>
      <h2>Latest updates</h2>
      <ul class="news-list">${newsHtml}</ul>
    </section>${renderWorkshopSection()}
    <section class="panel">
      <div class="section-kicker">Challenge</div>
      <h2>About ATM26</h2>
      ${introHtml}
    </section>${renderCollaboratorsSection()}${renderVisitorsSection()}`;
}

function renderVisitorsSection(): string {
  return `
    <section class="panel visitors-panel" id="visitors" hidden>
      <div class="section-kicker">Visitors</div>
      <h2>Site visits</h2>
      <p class="muted visitor-meta" id="visitor-meta">All time</p>
      <div class="visitor-grid">
        <div class="visitor-total">
          <strong id="visitor-total">0</strong>
          <span id="visitor-total-label">visits to the ATM26 site</span>
        </div>
        <div class="visitor-breakdown">
          <div class="visitor-head">
            <span>By country/region</span>
            <span class="muted" id="visitor-country-count"></span>
          </div>
          <ol class="visitor-country-list" id="visitor-country-list"></ol>
          <p class="muted" id="visitor-empty" hidden>No located visits yet.</p>
        </div>
      </div>
      <p class="muted visitor-note">
        Cookie-free, privacy-friendly analytics by
        <a href="https://www.goatcounter.com/" target="_blank" rel="noopener noreferrer">GoatCounter</a>.
        Only aggregate counts are shown; GoatCounter does not store IP addresses.
      </p>
    </section>`;
}

function renderTrack3Labels(): string {
  const rows = (labels: Track3Label[]): string =>
    labels
      .map(
        (label) => `
          <tr>
            <td>${label.id}</td>
            <td>${escapeHtml(label.name)}</td>
            <td>${escapeHtml(label.meaning)}</td>
          </tr>`,
      )
      .join("");
  const notes = TRACK3_LABEL_NOTES.map((note) => `<li>${escapeHtml(note)}</li>`).join("");
  return `
    <section class="panel" id="track3-labels">
      <h2>Track 3 label guide</h2>
      <p>${escapeHtml(TRACK3_LABEL_INTRO)}</p>
      <figure class="label-figure">
        <img
          src="${escapeHtml(resolveAsset(IMAGES.track3Labels))}"
          alt="All 32 airway labels: the complete airway tree with the 19 segmental labels, and a close-up of the 13 proximal labels"
          loading="lazy"
        />
        <figcaption>
          Left: the complete airway tree with the 19 segmental classes (R = right,
          L = left). Right: close-up of the 13 proximal classes, including the
          trachea and the main, lobar and basal-trunk bronchi.
        </figcaption>
      </figure>
      <h3>Proximal airways (13 classes)</h3>
      <div class="table-wrap">
        <table>
          <thead><tr><th>ID</th><th>Label</th><th>Meaning</th></tr></thead>
          <tbody>${rows(TRACK3_PROXIMAL_LABELS)}</tbody>
        </table>
      </div>
      <h3>Segmental bronchi (19 classes)</h3>
      <div class="table-wrap">
        <table>
          <thead><tr><th>ID</th><th>Label</th><th>Meaning</th></tr></thead>
          <tbody>${rows(TRACK3_SEGMENTAL_LABELS)}</tbody>
        </table>
      </div>
      <h3>Notes</h3>
      <ul class="tips-list">${notes}</ul>
      <p class="muted">
        Official Track 3 resources:
        <a href="${escapeHtml(LINKS.huggingFace)}" rel="noopener noreferrer" target="_blank">baseline checkpoints on Hugging Face</a>
        and
        <a href="${escapeHtml(LINKS.github)}" rel="noopener noreferrer" target="_blank">source code and container contract on GitHub</a>.
      </p>
    </section>`;
}

/** Label-scheme illustration of a track, shown under its description. */
function renderTrackLabelFigure(fig: TrackLabelFigure): string {
  return `
        <h3 class="track-subtitle">Label guide</h3>
        <figure class="label-figure">
          <img
            src="${escapeHtml(resolveAsset(fig.src))}"
            alt="${escapeHtml(fig.alt)}"
            width="${fig.width}"
            height="${fig.height}"
            loading="lazy"
            decoding="async"
          />
          <figcaption>${escapeHtml(fig.caption)}</figcaption>
        </figure>`;
}

export function renderTracks(): string {
  const sections = TRACKS.map((track) => {
    const metricRows = track.metrics
      .map(
        (metric) => `
        <tr>
          <td>${metricLabel(metric.name)}</td>
          <td>${metric.higherIsBetter ? "Higher is better" : "Lower is better"}</td>
          <td>${escapeHtml(metric.note)}</td>
        </tr>`,
      )
      .join("");
    return `
      <section class="panel track-section" id="${escapeHtml(track.slug)}">
        <div class="section-kicker">${escapeHtml(track.cardKicker)}</div>
        <h2>${escapeHtml(track.title)}</h2>
        ${renderTrackFigure(track)}
        <p class="track-summary">${escapeHtml(track.short)}</p>
        <p>${escapeHtml(track.description)}</p>
        ${track.labelFigure ? renderTrackLabelFigure(track.labelFigure) : ""}
        <h3 class="track-metrics-title">Metrics</h3>
        <div class="table-wrap">
          <table>
            <thead><tr><th>Metric</th><th>Direction</th><th>Description</th></tr></thead>
            <tbody>${metricRows}</tbody>
          </table>
        </div>
      </section>`;
  }).join("");

  const jumpNav = TRACKS.map(
    (track) =>
      `<a class="track-jump" href="#/tracks/${escapeHtml(track.slug)}">${escapeHtml(track.cardKicker)}</a>`,
  ).join("");
  return `
    <section class="panel track-intro">
      <h1>Tracks</h1>
      <p>${escapeHtml(TRACKS_INTRO)}</p>
      <nav class="track-jump-row" aria-label="Jump to a track">${jumpNav}</nav>
    </section>
    ${sections}
    ${renderTrack3Labels()}`;
}

export function renderRules(): string {
  const portalCards = SUBMISSION_PORTALS.map(
    (portal) => `
      <div class="portal-card track-${portal.track}${portal.formUrl ? "" : " is-closed"}">
        <span class="portal-icon" aria-hidden="true">${TRACK_ICONS[portal.track]}</span>
        <h3>${escapeHtml(portal.title)}</h3>
        <p class="portal-status">${escapeHtml(portal.status)}</p>
        <ul class="portal-facts">
          ${portal.facts.map((fact) => `<li>${renderInlineLinks(fact)}</li>`).join("")}
        </ul>
        ${
          portal.formUrl
            ? `<p>
          <a
            class="cta-inline"
            href="${escapeHtml(portal.formUrl)}"
            rel="noopener noreferrer"
            target="_blank"
          >Open submission form</a>
        </p>`
            : `<p class="portal-closed">Form opens with this phase</p>`
        }
        ${
          portal.backupForm
            ? `<p class="backup-form">
          Backup upload:
          <a
            class="cta-inline"
            href="${escapeHtml(portal.backupForm.url)}"
            rel="noopener noreferrer"
            target="_blank"
          >${escapeHtml(portal.backupForm.label)}</a>
        </p>`
            : ""
        }
      </div>`,
  ).join("");
  const tipsHtml = SUBMISSION_TIPS.map(
    (tip) => `<li><strong>${escapeHtml(tip.title)}</strong> — ${renderInlineLinks(tip.note)}</li>`,
  ).join("");

  return `
    <section class="panel">
      <h1>Rules and Submission Guide</h1>
      <h2>How to submit</h2>
      <p>
        Register for the challenge and sign the data usage agreement on the
        official Grand Challenge site. Your algorithm container is submitted
        through the track and phase card below and is evaluated on the
        organizers' own machines.
      </p>
      <h2>Submission portals</h2>
      <div class="portal-grid">${portalCards}</div>
      <p class="portal-note">
        Evaluation runs on the organizers' own machines (off-GC platform). One
        submission per 24 hours per team and track; results arrive by email.
      </p>
      <h2>Submission tips</h2>
      <ul class="tips-list">${tipsHtml}</ul>
      <h2>Container contract</h2>
      <p>
        <strong>Track 1 / Track 2.</strong> Submitted containers read the input CT
        image from <code>/input</code> and write the segmentation to
        <code>/output</code>. The exact interface is described in the challenge
        documentation distributed to registered participants.
      </p>
      <p>
        <strong>Track 3.</strong> The container reads every PNG sequence under
        <code>/input/sequences/&lt;sequence-id&gt;/</code> (201 frames per
        sequence) and writes one CSV per sequence to
        <code>/output/predictions/&lt;sequence-id&gt;.csv</code> with the header
        <code>filename,label</code> — one row per input frame, in numeric order,
        using the 32-class
        <a href="#/tracks/track3-labels">label schema</a>. It receives the whole split in one
        run (load the model once, then loop), must run as a non-root user, and
        must not use the network or command-line arguments. Images must declare
        <code>org.atm26.batch="1"</code> and
        <code>org.grand-challenge.api-method="exec"</code>.
      </p>
      <h2>Common pitfalls</h2>
      <p>
        Track-2 labels are 0&ndash;20: 0 is background and 1&ndash;20 are the
        foreground classes; class 20 is a real scored branch. Avoid these
        common submission mistakes:
      </p>
      <ul class="pitfall-list">
        ${COMMON_PITFALLS.map(
          (item) => `<li><strong>${escapeHtml(item.title)}</strong> — ${escapeHtml(item.note)}</li>`,
        ).join("")}
      </ul>
      <h2>Ranking policy</h2>
      <p>${escapeHtml(RANKING_POLICY_DESCRIPTION)}</p>
    </section>`;
}

export function renderTimeline(): string {
  const items = TIMELINE.map(
    (item) => `
      <li>
        <div class="timeline-date">${escapeHtml(item.date)}</div>
        <div><strong>${escapeHtml(item.title)}</strong><br />${escapeHtml(item.detail)}</div>
      </li>`,
  ).join("");
  return `
    <section class="panel">
      <h1>Timeline</h1>
      <ol class="timeline">${items || "<li>Timeline to be announced.</li>"}</ol>
    </section>`;
}

export function renderCitation(): string {
  const items = CITATIONS.map(
    (c, i) => `
      <li>
        <strong>[${i + 1}]</strong> ${escapeHtml(c.authors)} ${escapeHtml(c.title)}
        <em>${escapeHtml(c.venue)}</em>
        ${c.link ? ` <a href="${escapeHtml(c.link)}" rel="noopener noreferrer" target="_blank">${escapeHtml(c.link)}</a>` : ""}
      </li>`,
  ).join("");
  return `
    <section class="panel">
      <h1>Citation</h1>
      <p>If using the ATM26 dataset, please cite the following papers:</p>
      <ol class="citation-list">${items}</ol>
    </section>`;
}

export function renderFaq(): string {
  const items = FAQ.map(
    (item) => `
      <details>
        <summary>${escapeHtml(item.question)}</summary>
        <p>${escapeHtml(item.answer)}</p>
      </details>`,
  ).join("");
  return `
    <section class="panel">
      <h1>FAQ</h1>
      ${items || "<p>No entries yet.</p>"}
    </section>`;
}

export function renderContact(): string {
  return `
    <section class="panel">
      <h1>Contact</h1>
      <p>${escapeHtml(CONTACT.note)}</p>
      <p>Email: <a href="mailto:${escapeHtml(CONTACT.email)}">${escapeHtml(CONTACT.email)}</a></p>
    </section>`;
}

export function renderOrganizers(): string {
  const cards = ORGANIZERS.map(
    (org) => `
      <div class="org-card">
        <div class="org-logo-col">
          ${
            org.logo
              ? `<img src="${escapeHtml(resolveAsset(org.logo))}" alt="${escapeHtml(org.name)} logo" loading="lazy" />`
              : ""
          }
        </div>
        <div>
          <h2>${escapeHtml(org.name)}</h2>
          <p>${escapeHtml(org.members)}</p>
        </div>
      </div>`,
  ).join("");

  return `
    <section class="panel">
      <h1>Organizers</h1>
      <p>ATM26 is organized by the following partners. For challenge-related questions, contact the organizers by email.</p>
      <div class="org-logo-row">
        <img class="org-network-logo" src="${escapeHtml(resolveAsset(IMAGES.keylab))}" alt="Shanghai Key Laboratory of Flexible Medical Robotics" loading="lazy" />
        <img class="org-network-logo" src="${escapeHtml(resolveAsset(IMAGES.tongren))}" alt="Shanghai Tongren Hospital" loading="lazy" />
      </div>
      <div class="org-list">${cards}</div>
    </section>`;
}

export function renderStaticPage(route: string): string {
  switch (route) {
    case "tracks":
      return renderTracks();
    case "organizers":
      return renderOrganizers();
    case "rules":
      return renderRules();
    case "timeline":
      return renderTimeline();
    case "citation":
      return renderCitation();
    case "faq":
      return renderFaq();
    case "contact":
      return renderContact();
    case "home":
    default:
      return renderHome();
  }
}
