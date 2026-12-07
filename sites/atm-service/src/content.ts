// Participant-facing copy for the single-page ATM26 service site.

export const SITE = {
  title: "ATM26 Service",
  headerLink: "Challenge site",
  kicker: "ATM26 Evaluation Service",
  subtitle: "Run the ATM26 top-1 airway models on your own CT scans.",
  lede:
    "Track 1 predicts a binary airway mask, while Track 2 predicts branch-wise anatomical labels. Your scans are processed on the challenge's evaluation server using the winning teams' docker containers, and the results are delivered as a ZIP.",
  fullTitle: "ATM26 — Airway Tree Modeling 2026",
  organizer: "Institute of Medical Robotics, Shanghai Jiao Tong University",
  footerNote: "ATM26 Service — Airway Tree Modeling 2026",
  serviceKicker: "Service",
  serviceTitle: "Airway analysis service",
  serviceIntro:
    "Choose a track and upload one or more chest CT scans. Each scan is processed on the evaluation server and returned as a .mha prediction inside a ZIP.",
} as const;

export interface ServiceTrack {
  id: 1 | 2;
  number: string;
  kicker: string;
  title: string;
  description: string;
  /** Track figure (3D render, transparent background) shown on the card. */
  figure: string;
  figureAlt: string;
}

export const SERVICE_TRACKS: ServiceTrack[] = [
  {
    id: 1,
    number: "1",
    kicker: "Track 1 · CT",
    title: "Binary Airway Modeling",
    description:
      "Segment the complete airway tree from the trachea to the distal branches as a single binary mask.",
    figure: "img/tasks/airway-binary.webp",
    figureAlt:
      "3D rendering of the segmented airway tree as a single binary mask",
  },
  {
    id: 2,
    number: "2",
    kicker: "Track 2 · CT",
    title: "Branch-wise Airway Anatomical Labeling",
    description:
      "Assign anatomical labels to airway branches across the track's branch-wise label scheme.",
    figure: "img/tasks/airway-multiclass.webp",
    figureAlt:
      "3D rendering of the airway tree with each branch assigned an anatomical label",
  },
];

export const IO_LINE = "Input: .nii / .nii.gz / .mha CT — Output: .mha";
