// The backend job snapshot contract and the mapping from server state to the
// five milestone rows shown in the service card.

export type JobState =
  | "created"
  | "uploading"
  | "queued"
  | "fetching"
  | "preparing"
  | "inferring"
  | "packing"
  | "uploading_results"
  | "done"
  | "error";

export type JobFileStatus = "pending" | "received" | "ready" | "done" | "failed";
export type JobLogLevel = "info" | "success" | "warning" | "error";

export interface JobFile {
  name: string;
  size: number;
  status: JobFileStatus;
}

export interface JobLogEntry {
  ts: string;
  level: JobLogLevel;
  message: string;
}

export interface JobProgress {
  received_bytes: number;
  total_bytes: number;
  percent: number;
}

export interface JobInferenceProgress {
  done: number;
  total: number;
  percent: number;
  current: string | null;
  eta_seconds: number | null;
}

export interface JobResult {
  zip_name: string;
  size: number;
  download_url: string;
  drive_url: string;
  folder_url?: string;
}

export interface JobSnapshot {
  job_id: string;
  track: 1 | 2;
  state: JobState;
  created_at: string;
  files: JobFile[];
  upload: JobProgress;
  drive_upload: JobProgress | null;
  storage: StorageMode;
  inference: JobInferenceProgress | null;
  log: JobLogEntry[];
  result: JobResult | null;
  error: string | null;
}

export type StorageMode = "drive" | "server";

export type MilestoneState =
  | "fetching"
  | "preparing"
  | "inferring"
  | "packing"
  | "uploading_results";

export interface Milestone {
  state: MilestoneState;
  title: string;
  detail: string;
}

export const MILESTONES: readonly Milestone[] = [
  {
    state: "fetching",
    title: "Fetching images",
    detail: "The server is downloading your scans from Google Drive.",
  },
  {
    state: "preparing",
    title: "Preparing environment",
    detail: "Loading the top-1 model and starting the container.",
  },
  {
    state: "inferring",
    title: "Starting inference",
    detail: "",
  },
  {
    state: "packing",
    title: "Packing results",
    detail: "",
  },
  {
    state: "uploading_results",
    title: "Uploading results",
    detail: "Packing predictions into a ZIP and uploading it to Google Drive.",
  },
] as const;

/** Milestone copy for the backend's storage mode (Drive vs host mirror). */
export function milestonesFor(storage: StorageMode): readonly Milestone[] {
  if (storage === "drive") return MILESTONES;
  return MILESTONES.map((milestone) => {
    if (milestone.state === "fetching") {
      return {
        ...milestone,
        detail: "The server is reading your scans from its storage.",
      };
    }
    if (milestone.state === "uploading_results") {
      return {
        ...milestone,
        detail: "Packing predictions into a ZIP and storing it for download.",
      };
    }
    return milestone;
  });
}

export type MilestoneStatus = "pending" | "active" | "done" | "error";

/** The active milestone index for a server state: -1 = not started, 5 = done. */
export function milestoneIndexForState(state: JobState): number {
  switch (state) {
    case "fetching":
      return 0;
    case "preparing":
      return 1;
    case "inferring":
      return 2;
    case "packing":
      return 3;
    case "uploading_results":
      return 4;
    case "done":
      return MILESTONES.length;
    default:
      return -1;
  }
}

/**
 * Resolve the five milestone rows. Earlier milestones are done, the current
 * one is active, and remaining ones are pending. `done` completes every row.
 *
 * On `error`, `lastActiveState` preserves where the job failed: the milestone
 * that was active is marked as an error rather than resetting to pending.
 */
export function milestoneStatuses(
  state: JobState,
  lastActiveState: JobState = "uploading",
): MilestoneStatus[] {
  if (state === "done") {
    return MILESTONES.map(() => "done");
  }

  const failedIndex =
    state === "error" ? milestoneIndexForState(lastActiveState) : -1;
  const activeIndex = state === "error" ? failedIndex : milestoneIndexForState(state);

  return MILESTONES.map((_, index) => {
    if (index < activeIndex) return "done";
    if (index === activeIndex) {
      return state === "error" && activeIndex >= 0 ? "error" : "active";
    }
    return "pending";
  });
}
