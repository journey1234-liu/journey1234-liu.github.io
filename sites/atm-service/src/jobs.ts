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

/**
 * Waiting-queue status. `null` unless the job is actually waiting for a
 * compute slot (a job whose images are still being stored is not queued).
 */
export interface JobQueueStatus {
  waiting: boolean;
  /** 1-based position among waiting jobs; null when not waiting. */
  position: number | null;
  ahead: number;
  queued_total: number;
  busy: number;
  capacity: number;
  eta_seconds: number | null;
}

export interface JobSnapshot {
  job_id: string;
  track: 1 | 2;
  state: JobState;
  created_at: string;
  files: JobFile[];
  upload: JobProgress;
  drive_upload: JobProgress | null;
  inference: JobInferenceProgress | null;
  queue: JobQueueStatus | null;
  log: JobLogEntry[];
  result: JobResult | null;
  error: string | null;
}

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
    title: "获取影像",
    detail: "服务器正在准备您的影像。",
  },
  {
    state: "preparing",
    title: "准备环境",
    detail: "正在初始化处理环境。",
  },
  {
    state: "inferring",
    title: "开始推理",
    detail: "",
  },
  {
    state: "packing",
    title: "打包结果",
    detail: "",
  },
  {
    state: "uploading_results",
    title: "上传结果",
    detail: "正在将预测结果打包为 ZIP。",
  },
] as const;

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
