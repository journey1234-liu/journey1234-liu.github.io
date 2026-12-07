import {
  ApiError,
  parseJobSnapshot,
  ServiceApi,
  uploadJobFile,
} from "./api";
import type { ServiceConfig } from "./config";
import type { ServiceTrack } from "./content";
import { validateSelection } from "./files";
import {
  aggregatePercent,
  clampPercent,
  driveUploadLabel,
  formatBytes,
  formatLogTimestamp,
  inferenceCount,
  uploadLabel,
} from "./format";
import { CHECK_ICON, ERROR_ICON } from "./icons";
import { clearJob, loadJob, saveJob } from "./jobStorage";
import {
  MILESTONES,
  milestoneStatuses,
  type JobLogEntry,
  type JobSnapshot,
  type JobState,
  type MilestoneStatus,
} from "./jobs";
import { safeHttpUrl } from "./url";

const MAX_LOG_ENTRIES = 200;
const POLL_INTERVAL_MS = 3000;
const MONITOR_LIMIT_MS = 30 * 60 * 1000;

const STATE_ORDER: Record<JobState, number> = {
  created: 0,
  // The backend may report the background copy as either `uploading` or
  // `queued` while the job waits for a processing slot, so both share the
  // pre-fetch rank.
  queued: 1,
  uploading: 1,
  fetching: 2,
  preparing: 3,
  inferring: 4,
  packing: 5,
  uploading_results: 6,
  done: 7,
  error: 8,
};

function byRole<T extends Element>(root: ParentNode, role: string): T {
  const element = root.querySelector<T>(`[data-role="${role}"]`);
  if (!element) {
    throw new Error(`ATM26 service card is missing [data-role="${role}"]`);
  }
  return element;
}

interface CardElements {
  upload: HTMLButtonElement;
  input: HTMLInputElement;
  uploadProgress: HTMLElement;
  uploadLabel: HTMLElement;
  uploadBar: HTMLElement;
  uploadFill: HTMLElement;
  selected: HTMLElement;
  fileCount: HTMLElement;
  fileList: HTMLUListElement;
  clear: HTMLButtonElement;
  fileError: HTMLElement;
  live: HTMLElement;
  jobStatus: HTMLElement;
  milestones: HTMLOListElement;
  queueNote: HTMLElement;
  inference: HTMLElement;
  inferenceBar: HTMLElement;
  inferenceFill: HTMLElement;
  inferencePercent: HTMLElement;
  inferenceCountValue: HTMLElement;
  inferenceCurrent: HTMLElement;
  connection: HTMLElement;
  log: HTMLElement;
  logCount: HTMLElement;
  jobError: HTMLElement;
  errorMessage: HTMLElement;
  errorHeading: HTMLElement;
  retry: HTMLButtonElement;
  complete: HTMLElement;
  resultSummary: HTMLElement;
  download: HTMLAnchorElement;
  newAnalysis: HTMLButtonElement;
}

function errorText(error: unknown): string {
  if (error instanceof Error && error.message.trim()) return error.message;
  return "Something went wrong while preparing your analysis. Please try again.";
}

function statusLabel(status: MilestoneStatus): string {
  switch (status) {
    case "done":
      return "Completed";
    case "active":
      return "In progress";
    case "error":
      return "Failed";
    default:
      return "Not started";
  }
}

function markerFor(status: MilestoneStatus): HTMLElement {
  const marker = document.createElement("span");
  marker.className = "milestone-marker";
  marker.setAttribute("aria-hidden", "true");

  if (status === "active") {
    const spinner = document.createElement("span");
    spinner.className = "milestone-spinner";
    marker.append(spinner);
  } else if (status === "done") {
    marker.classList.add("is-done");
    marker.innerHTML = CHECK_ICON;
  } else if (status === "error") {
    marker.classList.add("is-error");
    marker.innerHTML = ERROR_ICON;
  } else {
    const dot = document.createElement("span");
    dot.className = "milestone-dot";
    marker.append(dot);
  }
  return marker;
}

/**
 * One independent workflow per track card. Owns its file selection, XHR
 * upload, SSE/poll monitor, timeline, inference bar, and result panel.
 */
export class TrackController {
  private readonly track: ServiceTrack;
  private readonly config: ServiceConfig;
  private readonly api: ServiceApi;
  private readonly apiAvailable: boolean;
  private readonly els: CardElements;

  private files: File[] = [];
  private active = false;
  private terminal = true;
  private jobId: string | null = null;
  private lastActiveState: JobState = "uploading";
  private lastAppliedRank = -1;
  private lastMilestoneKey = "";
  private lastLogKey = "";
  private lastAnnouncedState: JobState | null = null;

  private source: EventSource | null = null;
  private pollTimer: ReturnType<typeof setTimeout> | null = null;
  private polling = false;
  private monitorDeadline = 0;
  /** File names/sizes of a job restored from storage (no File objects). */
  private restoredFiles: Array<{ name: string; size: number }> = [];

  constructor(root: HTMLElement, track: ServiceTrack, config: ServiceConfig) {
    this.track = track;
    this.config = config;
    this.api = new ServiceApi(config.apiBase);
    this.apiAvailable = this.api.configured;

    this.els = {
      upload: byRole(root, "upload"),
      input: byRole(root, "file-input"),
      uploadProgress: byRole(root, "upload-progress"),
      uploadLabel: byRole(root, "upload-label"),
      uploadBar: byRole(root, "upload-bar"),
      uploadFill: byRole(root, "upload-fill"),
      selected: byRole(root, "selected"),
      fileCount: byRole(root, "file-count"),
      fileList: byRole(root, "file-list"),
      clear: byRole(root, "clear"),
      fileError: byRole(root, "file-error"),
      live: byRole(root, "live"),
      jobStatus: byRole(root, "job-status"),
      milestones: byRole(root, "milestones"),
      queueNote: byRole(root, "queue-note"),
      inference: byRole(root, "inference"),
      inferenceBar: byRole(root, "inference-bar"),
      inferenceFill: byRole(root, "inference-fill"),
      inferencePercent: byRole(root, "inference-percent"),
      inferenceCountValue: byRole(root, "inference-count"),
      inferenceCurrent: byRole(root, "inference-current"),
      connection: byRole(root, "connection"),
      log: byRole(root, "log"),
      logCount: byRole(root, "log-count"),
      jobError: byRole(root, "job-error"),
      errorHeading: byRole(root, "error-heading"),
      errorMessage: byRole(root, "error-message"),
      retry: byRole(root, "retry"),
      complete: byRole(root, "complete"),
      resultSummary: byRole(root, "result-summary"),
      download: byRole(root, "download"),
      newAnalysis: byRole(root, "new-analysis"),
    };

    this.els.upload.addEventListener("click", this.handleUploadClick);
    this.els.input.addEventListener("change", this.handleInputChange);
    this.els.clear.addEventListener("click", this.handleClear);
    this.els.retry.addEventListener("click", this.handleRetry);
    this.els.newAnalysis.addEventListener("click", this.handleRetry);

    if (!this.apiAvailable) {
      this.els.upload.title = "The service endpoint is not configured yet.";
    }
    this.syncControls();
    this.restoreStoredJob();
  }

  private handleUploadClick = (): void => {
    if (this.active || !this.apiAvailable) return;
    // Clear the previous value first so selecting the same file again still
    // fires `change`. This is synchronous: the browser opens the picker
    // directly from the user's click.
    this.els.input.value = "";
    this.els.input.click();
  };

  private handleInputChange = (): void => {
    const picked = this.els.input.files ? Array.from(this.els.input.files) : [];
    this.els.input.value = "";
    if (picked.length === 0 || this.active) return;
    this.acceptSelection(picked);
  };

  private acceptSelection(picked: File[]): void {
    this.resetForNewJob(false);

    const validation = validateSelection(picked, {
      maxFiles: this.config.maxFiles,
      maxFileSizeMB: this.config.maxFileSizeMB,
    });

    this.files = validation.accepted;
    this.renderSelectedFiles();

    if (validation.errors.length > 0) {
      this.els.fileError.textContent = validation.errors.join(" ");
      this.els.fileError.hidden = false;
    } else {
      this.els.fileError.hidden = true;
      this.els.fileError.textContent = "";
    }

    if (this.files.length === 0) {
      this.announce(
        validation.errors.length > 0
          ? "No valid CT scans were added. See the file error for details."
          : "No CT scans were selected.",
      );
      return;
    }

    const noun = this.files.length === 1 ? "scan" : "scans";
    this.announce(
      `${this.files.length} ${noun} selected. Upload is starting automatically.`,
    );
    void this.startUpload();
  }

  private async startUpload(): Promise<void> {
    if (
      this.active ||
      !this.apiAvailable ||
      this.files.length === 0
    ) {
      return;
    }

    this.active = true;
    this.terminal = false;
    this.lastAppliedRank = -1;
    this.lastActiveState = "uploading";
    this.lastAnnouncedState = null;
    this.els.jobError.hidden = true;
    this.els.errorMessage.textContent = "";
    this.els.complete.hidden = true;
    this.els.inference.hidden = true;
    this.els.jobStatus.hidden = true;
    this.els.queueNote.hidden = true;
    this.els.connection.hidden = true;
    this.syncControls();
    this.renderSelectedFiles();
    this.setUploadProgress(0);
    this.els.uploadProgress.hidden = false;

    const files = [...this.files];
    const totalBytes = files.reduce((total, file) => total + file.size, 0);
    const noun = files.length === 1 ? "scan" : "scans";
    this.announce(`Uploading ${files.length} ${noun} to the evaluation server.`);

    try {
      const jobId = await this.api.createJob(
        this.track.id,
        files.map((file) => ({ name: file.name, size: file.size })),
      );
      this.jobId = jobId;
      saveJob(this.track.id, jobId);

      let uploadedBytes = 0;
      for (let index = 0; index < files.length; index += 1) {
        const file = files[index];
        await uploadJobFile(
          this.api.fileUrl(jobId, index, file.name),
          file,
          (loadedBytes) => {
            this.setUploadProgress(
              aggregatePercent(uploadedBytes + loadedBytes, totalBytes),
            );
          },
        );
        uploadedBytes += file.size;
        this.setUploadProgress(
          aggregatePercent(uploadedBytes, totalBytes),
        );
      }

      this.setUploadProgress(100);
      const submittedState = await this.api.submitJob(jobId);
      this.startMonitoring(jobId, submittedState);
    } catch (error) {
      this.failJob(errorText(error), false);
    }
  }

  private setUploadProgress(percent: number): void {
    const value = clampPercent(percent);
    this.els.uploadLabel.textContent = uploadLabel(value);
    this.els.uploadBar.setAttribute("aria-label", "CT scan upload progress");
    this.els.uploadBar.setAttribute("aria-valuenow", String(value));
    this.els.uploadBar.setAttribute("aria-valuetext", `${value}%`);
    this.els.uploadFill.style.width = `${value}%`;
  }

  /**
   * The server reuses the browser upload bar for the copy to Google Drive.
   * Keep it visible through the pre-fetch states, switch to the Drive label
   * as soon as progress (or the `uploading` state) is reported, and hide it
   * once fetching starts.
   */
  private updateUploadBarForSnapshot(snapshot: JobSnapshot): void {
    const preFetch =
      snapshot.state === "created" ||
      snapshot.state === "queued" ||
      snapshot.state === "uploading";
    if (!preFetch) {
      this.els.uploadProgress.hidden = true;
      return;
    }

    this.els.uploadProgress.hidden = false;
    if (snapshot.state === "uploading") {
      this.setDriveProgress(snapshot.drive_upload?.percent ?? 0);
    } else if (snapshot.state === "queued" && snapshot.drive_upload) {
      this.setDriveProgress(snapshot.drive_upload.percent);
    }
  }

  private setDriveProgress(percent: number): void {
    const value = clampPercent(percent);
    this.els.uploadProgress.hidden = false;
    this.els.uploadLabel.textContent = driveUploadLabel(value);
    this.els.uploadBar.setAttribute("aria-label", "Google Drive upload progress");
    this.els.uploadBar.setAttribute("aria-valuenow", String(value));
    this.els.uploadBar.setAttribute("aria-valuetext", `${value}%`);
    this.els.uploadFill.style.width = `${value}%`;
  }

  private setQueueNote(visible: boolean): void {
    this.els.queueNote.hidden = !visible;
  }

  private startMonitoring(jobId: string, submittedState: JobState | null): void {
    this.monitorDeadline = Date.now() + MONITOR_LIMIT_MS;
    this.els.jobStatus.hidden = false;
    this.els.uploadProgress.hidden = false;
    this.els.connection.hidden = true;
    this.els.connection.textContent = "";
    this.setQueueNote(submittedState === "queued");
    if (submittedState === "uploading") this.setDriveProgress(0);
    this.renderMilestones(
      milestoneStatuses(submittedState ?? "created", this.lastActiveState),
    );
    this.renderLog([]);
    this.lastAnnouncedState = submittedState;
    if (submittedState === "queued") {
      this.announce("Upload complete. Waiting for a free GPU slot.");
    } else {
      this.announce(
        "Upload complete. The evaluation server is preparing the job.",
      );
    }
    this.openEventStream(jobId);

    void this.api
      .fetchSnapshot(jobId)
      .then((snapshot) => {
        if (this.terminal || this.jobId !== jobId) return;
        this.applySnapshot(snapshot);
      })
      .catch(() => {
        if (this.terminal || this.jobId !== jobId) return;
        this.setConnection("Waiting for live updates…");
      });
  }

  private openEventStream(jobId: string): void {
    this.closeEventStream();

    if (typeof EventSource === "undefined") {
      this.startPolling(
        "Live updates are unavailable; checking the job every 3 seconds.",
      );
      return;
    }

    let source: EventSource;
    try {
      source = new EventSource(this.api.eventsUrl(jobId));
    } catch {
      this.startPolling(
        "Live updates are unavailable; checking the job every 3 seconds.",
      );
      return;
    }
    this.source = source;

    source.addEventListener("update", (event) => {
      this.consumeSseEvent(
        (event as MessageEvent<string>).data,
        jobId,
        source,
      );
    });
    source.onmessage = (event) => {
      this.consumeSseEvent(event.data, jobId, source);
    };
    source.onopen = () => {
      if (this.source !== source || this.terminal) return;
      this.setConnection(null);
    };
    source.onerror = () => {
      if (this.source !== source || this.terminal) return;
      this.closeEventStream();
      this.startPolling(
        "Live updates disconnected; checking the job every 3 seconds.",
      );
    };
  }

  private consumeSseEvent(
    data: string,
    jobId: string,
    source: EventSource,
  ): void {
    if (
      this.terminal ||
      this.jobId !== jobId ||
      this.source !== source
    ) {
      return;
    }

    let raw: unknown;
    try {
      raw = JSON.parse(data) as unknown;
    } catch {
      return;
    }
    const snapshot = parseJobSnapshot(raw);
    if (snapshot && snapshot.job_id === jobId) {
      this.applySnapshot(snapshot);
    }
  }

  private closeEventStream(): void {
    if (!this.source) return;
    this.source.close();
    this.source = null;
  }

  private startPolling(note: string): void {
    if (this.terminal || !this.jobId) return;
    this.closeEventStream();
    this.setConnection(note);
    if (this.polling) return;
    this.polling = true;

    const jobId = this.jobId;

    const tick = (): void => {
      this.pollTimer = null;
      if (this.terminal || this.jobId !== jobId) {
        this.polling = false;
        return;
      }
      if (Date.now() >= this.monitorDeadline) {
        this.polling = false;
        this.handleMonitorTimeout();
        return;
      }

      void this.api
        .fetchSnapshot(jobId)
        .then((snapshot) => {
          if (this.terminal || this.jobId !== jobId) return;
          this.setConnection(
            "Live updates are unavailable; checking the job every 3 seconds.",
          );
          this.applySnapshot(snapshot);
        })
        .catch(() => {
          if (this.terminal || this.jobId !== jobId) return;
          this.setConnection(
            "Connection interrupted — retrying every 3 seconds…",
          );
        })
        .finally(() => {
          if (this.terminal || this.jobId !== jobId) {
            this.polling = false;
            return;
          }
          this.pollTimer = setTimeout(tick, POLL_INTERVAL_MS);
        });
    };

    tick();
  }

  private applySnapshot(snapshot: JobSnapshot): void {
    if (this.terminal || !this.jobId || snapshot.job_id !== this.jobId) {
      return;
    }

    const rank = STATE_ORDER[snapshot.state];
    if (rank < this.lastAppliedRank) return;
    this.lastAppliedRank = rank;

    this.renderMilestones(
      milestoneStatuses(snapshot.state, this.lastActiveState),
    );
    if (snapshot.state !== "error") {
      this.lastActiveState = snapshot.state;
    }

    this.setQueueNote(snapshot.state === "queued");
    this.updateUploadBarForSnapshot(snapshot);
    this.renderLog(snapshot.log);
    this.renderInference(snapshot);

    if (snapshot.state === "done") {
      this.showCompletion(snapshot);
      return;
    }
    if (snapshot.state === "error") {
      this.showServerError(snapshot);
      return;
    }

    if (snapshot.state !== this.lastAnnouncedState) {
      this.announceServerState(snapshot.state);
    }
  }

  private announceServerState(state: JobState): void {
    this.lastAnnouncedState = state;
    const index = MILESTONES.findIndex(
      (milestone) => milestone.state === state,
    );
    if (index >= 0) {
      this.announce(
        `Processing step ${index + 1} of ${MILESTONES.length}: ${MILESTONES[index].title}.`,
      );
      return;
    }
    if (state === "queued") {
      this.announce("Waiting for a free slot.");
      return;
    }
    if (state === "uploading") {
      this.announce(
        "The server is uploading your scans to Google Drive.",
      );
      return;
    }
    if (state === "created") {
      this.announce("The evaluation server has received your job.");
    }
  }

  private renderMilestones(statuses: MilestoneStatus[]): void {
    const key = statuses.join("|");
    if (key === this.lastMilestoneKey) return;
    this.lastMilestoneKey = key;

    const items = MILESTONES.map((milestone, index) => {
      const status = statuses[index] ?? "pending";
      const item = document.createElement("li");
      item.className = `milestone-item is-${status}`;
      if (status === "active") item.setAttribute("aria-current", "step");

      const title = document.createElement("p");
      title.className = "milestone-title";

      const srStatus = document.createElement("span");
      srStatus.className = "visually-hidden";
      srStatus.textContent = `${statusLabel(status)}: `;
      title.append(srStatus, document.createTextNode(milestone.title));

      const content = document.createElement("div");
      content.className = "milestone-content";
      content.append(title);

      if (milestone.detail) {
        const detail = document.createElement("p");
        detail.className = "milestone-detail";
        detail.textContent = milestone.detail;
        content.append(detail);
      }

      item.append(markerFor(status), content);
      return item;
    });

    this.els.milestones.replaceChildren(...items);
  }

  private renderInference(snapshot: JobSnapshot): void {
    const inference = snapshot.inference;
    if (!inference || snapshot.state !== "inferring") {
      this.els.inference.hidden = true;
      return;
    }

    this.els.inference.hidden = false;
    const percent = clampPercent(inference.percent);
    this.els.inferencePercent.textContent = `${percent}%`;
    this.els.inferenceCountValue.textContent = inferenceCount(
      inference.done,
      inference.total,
    );
    this.els.inferenceBar.setAttribute("aria-valuenow", String(percent));
    this.els.inferenceBar.setAttribute(
      "aria-valuetext",
      `${percent}% ${inferenceCount(inference.done, inference.total)}`,
    );
    this.els.inferenceFill.style.width = `${percent}%`;

    const current = inference.current?.trim();
    if (current) {
      this.els.inferenceCurrent.textContent = `Current scan: ${current}`;
      this.els.inferenceCurrent.hidden = false;
    } else {
      this.els.inferenceCurrent.textContent = "";
      this.els.inferenceCurrent.hidden = true;
    }
  }

  private renderLog(entries: readonly JobLogEntry[]): void {
    const latest = entries.slice(-MAX_LOG_ENTRIES);
    const fingerprint = latest
      .map((entry) => `${entry.ts}\u0001${entry.level}\u0001${entry.message}`)
      .join("\u0002");
    if (fingerprint === this.lastLogKey && latest.length > 0) return;
    this.lastLogKey = fingerprint;

    if (latest.length === 0) {
      const empty = document.createElement("p");
      empty.className = "job-log-empty";
      empty.textContent = "Waiting for the evaluation server…";
      this.els.log.replaceChildren(empty);
      this.els.logCount.textContent = "0 entries";
      return;
    }

    const rows = latest.map((entry) => {
      const row = document.createElement("div");
      row.className = `log-entry log-${entry.level}`;

      const time = document.createElement("span");
      time.className = "log-time";
      time.textContent = formatLogTimestamp(entry.ts) || "—";

      const level = document.createElement("span");
      level.className = "visually-hidden";
      level.textContent = `${entry.level}: `;

      const message = document.createElement("span");
      message.className = "log-message";
      message.append(level, document.createTextNode(entry.message));

      row.append(time, message);
      return row;
    });

    this.els.log.replaceChildren(...rows);
    this.els.logCount.textContent = `${latest.length} ${
      latest.length === 1 ? "entry" : "entries"
    }`;
    this.els.log.scrollTop = this.els.log.scrollHeight;
  }

  private showCompletion(snapshot: JobSnapshot): void {
    this.terminal = true;
    this.active = false;
    this.closeEventStream();
    this.clearPollTimer();
    this.els.uploadProgress.hidden = true;
    this.setQueueNote(false);
    this.els.inference.hidden = true;
    this.els.jobError.hidden = true;
    this.els.complete.hidden = false;

    const result = snapshot.result;
    if (result) {
      const name = result.zip_name.trim() || "atm26-results.zip";
      const size = result.size > 0 ? ` · ${formatBytes(result.size)}` : "";
      this.els.resultSummary.textContent = `${name}${size}`;
      this.els.resultSummary.hidden = false;
    } else {
      this.els.resultSummary.textContent = "Your results ZIP is ready.";
      this.els.resultSummary.hidden = false;
    }

    const fallbackDownload = this.jobId
      ? this.api.downloadUrl(this.jobId)
      : "";
    const downloadUrl =
      safeHttpUrl(result?.download_url, fallbackDownload || undefined) ??
      safeHttpUrl(fallbackDownload);
    if (downloadUrl) {
      this.els.download.href = downloadUrl;
      this.els.download.hidden = false;
    } else {
      this.els.download.removeAttribute("href");
      this.els.download.hidden = true;
    }

    this.syncControls();
    this.renderSelectedFiles();
    this.announce(
      "Analysis complete. Your results ZIP is ready to download.",
    );
  }

  private showServerError(snapshot: JobSnapshot): void {
    this.els.errorHeading.textContent = "Analysis failed";
    const message =
      snapshot.error?.trim() ||
      "The evaluation server reported an error while processing this job.";
    this.failJob(message, true);
  }

  private failJob(message: string, keepTimeline: boolean): void {
    this.terminal = true;
    this.active = false;
    this.closeEventStream();
    this.clearPollTimer();
    this.els.uploadProgress.hidden = true;
    this.setQueueNote(false);
    this.els.inference.hidden = true;
    this.els.complete.hidden = true;
    if (!keepTimeline) this.els.jobStatus.hidden = true;
    this.els.errorMessage.textContent = message;
    this.els.jobError.hidden = false;
    this.lastAnnouncedState = "error";
    this.syncControls();
    this.renderSelectedFiles();
    this.announce(`Analysis failed: ${message}`);
  }

  private handleMonitorTimeout(): void {
    if (this.terminal) return;
    this.renderMilestones(
      milestoneStatuses("error", this.lastActiveState),
    );
    this.failJob(
      "The analysis is taking longer than 30 minutes, so live tracking has stopped. Please try again.",
      true,
    );
  }

  private setConnection(message: string | null): void {
    if (message) {
      this.els.connection.textContent = message;
      this.els.connection.hidden = false;
    } else {
      this.els.connection.textContent = "";
      this.els.connection.hidden = true;
    }
  }

  private clearPollTimer(): void {
    if (this.pollTimer !== null) {
      clearTimeout(this.pollTimer);
      this.pollTimer = null;
    }
    this.polling = false;
  }

  private stopTransport(): void {
    this.closeEventStream();
    this.clearPollTimer();
  }

  private resetForNewJob(focusUpload: boolean): void {
    this.stopTransport();
    this.terminal = true;
    this.active = false;
    this.files = [];
    this.restoredFiles = [];
    this.jobId = null;
    clearJob(this.track.id);
    this.lastActiveState = "uploading";
    this.lastAppliedRank = -1;
    this.lastMilestoneKey = "";
    this.lastLogKey = "";
    this.lastAnnouncedState = null;
    this.monitorDeadline = 0;
    this.els.input.value = "";

    this.els.selected.hidden = true;
    this.els.fileCount.textContent = "";
    this.els.fileList.replaceChildren();
    this.els.fileError.textContent = "";
    this.els.fileError.hidden = true;
    this.els.clear.disabled = true;

    this.els.uploadProgress.hidden = true;
    this.setUploadProgress(0);

    this.els.jobStatus.hidden = true;
    this.els.milestones.replaceChildren();
    this.els.queueNote.hidden = true;
    this.els.inference.hidden = true;
    this.els.inferencePercent.textContent = "0%";
    this.els.inferenceCountValue.textContent = "(0/0)";
    this.els.inferenceFill.style.width = "0%";
    this.els.inferenceBar.setAttribute("aria-valuenow", "0");
    this.els.inferenceCurrent.textContent = "";
    this.els.inferenceCurrent.hidden = true;
    this.els.log.replaceChildren();
    this.els.logCount.textContent = "0 entries";
    this.els.connection.textContent = "";
    this.els.connection.hidden = true;

    this.els.jobError.hidden = true;
    this.els.errorHeading.textContent = "Analysis failed";
    this.els.errorMessage.textContent = "";
    this.els.complete.hidden = true;
    this.els.resultSummary.hidden = true;
    this.els.resultSummary.textContent = "";
    this.els.download.removeAttribute("href");
    this.els.download.hidden = true;

    this.announce("Ready for a new CT upload.");
    this.syncControls();
    if (focusUpload) this.els.upload.focus();
  }

  /** Re-attach to the last job of this track after a page reload. */
  private restoreStoredJob(): void {
    if (!this.apiAvailable) return;
    const stored = loadJob(this.track.id);
    if (!stored) return;

    void this.api
      .fetchSnapshot(stored.jobId)
      .then((snapshot) => {
        if (this.active || this.jobId) return;

        if (snapshot.state === "created" || snapshot.state === "uploading") {
          // The browser upload was interrupted by the reload; that server-side
          // job can never start, so forget it and ask for the files again.
          clearJob(this.track.id);
          this.showInterruptedUpload();
          return;
        }

        this.jobId = snapshot.job_id;
        this.restoredFiles = snapshot.files.map((file) => ({
          name: file.name,
          size: file.size,
        }));
        this.renderSelectedFiles();

        if (snapshot.state === "done") {
          this.terminal = true;
          this.active = false;
          this.showCompletion(snapshot);
          this.syncControls();
          this.announce("Your finished analysis was restored.");
          return;
        }
        if (snapshot.state === "error") {
          this.terminal = true;
          this.active = false;
          this.showServerError(snapshot);
          this.syncControls();
          return;
        }

        this.active = true;
        this.terminal = false;
        this.lastAppliedRank = -1;
        this.lastActiveState = "uploading";
        this.lastAnnouncedState = null;
        this.monitorDeadline = Date.now() + MONITOR_LIMIT_MS;
        this.els.jobStatus.hidden = false;
        this.els.uploadProgress.hidden = true;
        this.els.connection.hidden = true;
        this.els.jobError.hidden = true;
        this.els.complete.hidden = true;
        this.setQueueNote(snapshot.state === "queued");
        this.applySnapshot(snapshot);
        this.openEventStream(snapshot.job_id);
        this.syncControls();
        this.announce("Your running analysis was restored.");
      })
      .catch((error: unknown) => {
        if (error instanceof ApiError && error.status === 404) {
          clearJob(this.track.id);
        }
      });
  }

  private showInterruptedUpload(): void {
    this.terminal = true;
    this.active = false;
    this.jobId = null;
    this.els.jobError.hidden = false;
    this.els.errorHeading.textContent = "Upload interrupted";
    this.els.errorMessage.textContent =
      "Your previous upload was interrupted when the page was reloaded. Please select the files again.";
    this.syncControls();
    this.announce(
      "The previous upload was interrupted. Please select the files again.",
    );
  }

  private handleClear = (): void => {
    if (this.active) return;
    this.files = [];
    this.restoredFiles = [];
    this.renderSelectedFiles();
    this.els.fileError.textContent = "";
    this.els.fileError.hidden = true;
    this.announce("Selected scans cleared.");
    this.els.upload.focus();
  };

  private handleRetry = (): void => {
    this.resetForNewJob(true);
  };

  private selectionCount(): number {
    return this.files.length + this.restoredFiles.length;
  }

  private renderSelectedFiles(): void {
    const entries =
      this.files.length > 0
        ? this.files.map((file) => ({ name: file.name, size: file.size, file }))
        : this.restoredFiles.map((file) => ({
            name: file.name,
            size: file.size,
            file: null,
          }));
    const count = entries.length;
    this.els.selected.hidden = count === 0;
    this.els.fileCount.textContent = count > 0 ? `(${count})` : "";
    this.els.clear.disabled = this.active || count === 0;

    const items = entries.map((entry, index) => {
      const item = document.createElement("li");
      item.className = "selected-file-item";

      const details = document.createElement("span");
      details.className = "selected-file-details";

      const name = document.createElement("span");
      name.className = "selected-file-name";
      name.textContent = entry.name;
      name.title = entry.name;

      const size = document.createElement("span");
      size.className = "selected-file-size";
      size.textContent = formatBytes(entry.size);

      details.append(name, size);
      item.append(details);

      if (entry.file) {
        const remove = document.createElement("button");
        remove.type = "button";
        remove.className = "file-remove";
        remove.textContent = "×";
        remove.setAttribute("aria-label", `Remove ${entry.name}`);
        remove.disabled = this.active;
        remove.addEventListener("click", () => {
          if (this.active) return;
          this.files = this.files.filter(
            (_, fileIndex) => fileIndex !== index,
          );
          this.renderSelectedFiles();
          this.announce(`Removed ${entry.name}.`);
        });
        item.append(remove);
      }

      return item;
    });

    this.els.fileList.replaceChildren(...items);
    this.syncControls();
  }

  private syncControls(): void {
    const unavailable = !this.apiAvailable;
    this.els.upload.disabled = unavailable || this.active;
    this.els.input.disabled = unavailable || this.active;

    if (unavailable) {
      this.els.upload.setAttribute(
        "aria-describedby",
        "service-config-notice",
      );
      this.els.upload.title = "The service endpoint is not configured yet.";
    } else {
      this.els.upload.removeAttribute("aria-describedby");
      this.els.upload.title = this.active
        ? "An analysis is already running on this track."
        : "";
    }

    this.els.clear.disabled = this.active || this.selectionCount() === 0;
    this.els.fileList
      .querySelectorAll<HTMLButtonElement>("button.file-remove")
      .forEach((button) => {
        button.disabled = this.active;
      });
  }

  private announce(message: string): void {
    this.els.live.textContent = message;
  }
}
