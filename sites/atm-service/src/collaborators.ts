// Collaborator strip shown under the intro card. The marks are the same
// open set used across the project; each row is rendered twice so a -50%
// translation loops seamlessly, and the duplicate copy is hidden from
// assistive technology.

import { resolveAsset } from "./basePath";

export interface CollaboratorLogo {
  name: string;
  src: string;
  /** Intrinsic size of the WebP, in pixels. */
  width: number;
  height: number;
}

/** Alphabetical by name. */
export const COLLABORATOR_LOGOS: CollaboratorLogo[] = [
  { name: "Alibaba DAMO Academy", src: "img/collaborators/alibaba-damo-academy.webp", width: 399, height: 120 },
  { name: "Ant Group", src: "img/collaborators/ant-group.webp", width: 280, height: 120 },
  { name: "Beijing Institute of Technology", src: "img/collaborators/beijing-institute-of-technology.webp", width: 120, height: 120 },
  { name: "Busan Medical Center", src: "img/collaborators/busan-medical-center.webp", width: 598, height: 95 },
  { name: "Columbia University", src: "img/collaborators/columbia-university.webp", width: 175, height: 120 },
  { name: "DIANGI", src: "img/collaborators/diangi.webp", width: 144, height: 120 },
  { name: "DKFZ", src: "img/collaborators/dkfz.webp", width: 604, height: 70 },
  { name: "ENSTA Bretagne", src: "img/collaborators/ensta-bretagne.webp", width: 375, height: 120 },
  { name: "Fraunhofer MEVIS", src: "img/collaborators/fraunhofer-mevis.webp", width: 438, height: 120 },
  { name: "Fudan University", src: "img/collaborators/fudan-university.webp", width: 120, height: 120 },
  { name: "Fuzhou University", src: "img/collaborators/fuzhou-university.webp", width: 124, height: 120 },
  { name: "Hangzhou Dianzi University", src: "img/collaborators/hangzhou-dianzi-university.webp", width: 120, height: 120 },
  { name: "Harvard Medical School", src: "img/collaborators/harvard-medical-school.webp", width: 478, height: 120 },
  { name: "IIT Madras", src: "img/collaborators/iit-madras.webp", width: 120, height: 120 },
  { name: "Imperial College London", src: "img/collaborators/imperial-college-london.webp", width: 456, height: 120 },
  { name: "InferVision", src: "img/collaborators/infervision.webp", width: 389, height: 120 },
  { name: "Institute of Medical Robotics, SJTU", src: "img/collaborators/institute-of-medical-robotics-sjtu.webp", width: 121, height: 120 },
  { name: "King's College London", src: "img/collaborators/kings-college-london.webp", width: 158, height: 120 },
  { name: "Macau University of Science and Technology", src: "img/collaborators/macau-university-of-science-and-technology.webp", width: 120, height: 120 },
  { name: "MBZUAI", src: "img/collaborators/mbzuai.webp", width: 486, height: 120 },
  { name: "Median Technologies", src: "img/collaborators/median-technologies.webp", width: 286, height: 120 },
  { name: "Medical Image Insights", src: "img/collaborators/medical-image-insights.webp", width: 488, height: 120 },
  { name: "MicroPort MedBot", src: "img/collaborators/microport-medbot.webp", width: 596, height: 120 },
  { name: "MIT", src: "img/collaborators/mit.webp", width: 227, height: 120 },
  { name: "National Institute of Technology Karnataka", src: "img/collaborators/national-institute-of-technology-karnataka.webp", width: 127, height: 120 },
  { name: "NMED", src: "img/collaborators/nmed.webp", width: 600, height: 117 },
  { name: "Peking University", src: "img/collaborators/peking-university.webp", width: 120, height: 120 },
  { name: "Philips", src: "img/collaborators/philips.webp", width: 599, height: 110 },
  { name: "Politecnico di Milano", src: "img/collaborators/politecnico-di-milano.webp", width: 120, height: 120 },
  { name: "Pompeu Fabra University", src: "img/collaborators/pompeu-fabra-university.webp", width: 347, height: 120 },
  { name: "Pusan National University", src: "img/collaborators/pusan-national-university.webp", width: 486, height: 120 },
  { name: "Radboudumc", src: "img/collaborators/radboudumc.webp", width: 599, height: 74 },
  { name: "SANMED Biotech", src: "img/collaborators/sanmed-biotech.webp", width: 286, height: 120 },
  { name: "SENSAR", src: "img/collaborators/sensar.webp", width: 148, height: 120 },
  { name: "Shanghai AI Laboratory", src: "img/collaborators/shanghai-ai-laboratory.webp", width: 209, height: 120 },
  { name: "Shanghai Chest Hospital", src: "img/collaborators/shanghai-chest-hospital.webp", width: 120, height: 120 },
  { name: "Shanghai Jiao Tong University", src: "img/collaborators/shanghai-jiao-tong-university.webp", width: 120, height: 120 },
  { name: "Siemens Healthineers", src: "img/collaborators/siemens-healthineers.webp", width: 511, height: 120 },
  { name: "Stanford University", src: "img/collaborators/stanford-university.webp", width: 572, height: 120 },
  { name: "St. Luke's Hospital, SJTU", src: "img/collaborators/st-lukes-hospital-sjtu.webp", width: 121, height: 120 },
  { name: "Tsinghua University", src: "img/collaborators/tsinghua-university.webp", width: 120, height: 120 },
  { name: "TUM", src: "img/collaborators/tum.webp", width: 231, height: 120 },
  { name: "UCL", src: "img/collaborators/ucl.webp", width: 101, height: 120 },
  { name: "UNICAMP", src: "img/collaborators/unicamp.webp", width: 107, height: 120 },
  { name: "United Imaging Intelligence", src: "img/collaborators/united-imaging-intelligence.webp", width: 580, height: 120 },
  { name: "Universidad de Alicante", src: "img/collaborators/universidad-de-alicante.webp", width: 101, height: 100 },
  { name: "Universiti Kebangsaan Malaysia", src: "img/collaborators/universiti-kebangsaan-malaysia.webp", width: 253, height: 120 },
  { name: "University of Science and Technology of China", src: "img/collaborators/university-of-science-and-technology-of-china.webp", width: 120, height: 120 },
  { name: "University of Shanghai for Science and Technology", src: "img/collaborators/university-of-shanghai-for-science-and-technology.webp", width: 120, height: 120 },
  { name: "West China Hospital, Sichuan University", src: "img/collaborators/west-china-hospital-sichuan-university.webp", width: 143, height: 120 },
];

/** Display height of a mark, mirrored from `.logo-marquee-item img`. */
const LOGO_ROW_HEIGHT = 54;
/** Widest a single mark may render, mirrored from the same rule. */
const LOGO_MAX_WIDTH = 230;
/** Gap between marks in a row, mirrored from `.logo-marquee-row`. */
const LOGO_ROW_GAP = 30;

function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function logoDisplayWidth(logo: CollaboratorLogo): number {
  const ratio = logo.width / logo.height;
  return Math.min(LOGO_MAX_WIDTH, LOGO_ROW_HEIGHT * ratio);
}

/**
 * Split the alphabetical list into two balanced rows. Each row scrolls on its
 * own track, so a shorter row can no longer leave a hole at the seam;
 * balancing the widths still keeps both rows at the same speed and density.
 */
function splitRows(logos: CollaboratorLogo[]): [CollaboratorLogo[], CollaboratorLogo[]] {
  const widths = logos.map(logoDisplayWidth);
  let left = 0;
  let best = 1;
  let bestDelta = Infinity;
  for (let index = 1; index < logos.length; index += 1) {
    left += widths[index - 1] + (index > 1 ? LOGO_ROW_GAP : 0);
    const right =
      widths.slice(index).reduce((sum, width) => sum + width, 0) +
      LOGO_ROW_GAP * (logos.length - index - 1);
    const delta = Math.abs(left - right);
    if (delta < bestDelta) {
      bestDelta = delta;
      best = index;
    }
  }
  return [logos.slice(0, best), logos.slice(best)];
}

function renderLogo(logo: CollaboratorLogo): string {
  return `
              <div class="logo-marquee-item">
                <img
                  src="${escapeHtml(resolveAsset(logo.src))}"
                  alt="${escapeHtml(logo.name)}"
                  width="${logo.width}"
                  height="${logo.height}"
                  style="--logo-ratio: ${(logo.width / logo.height).toFixed(3)}"
                  loading="eager"
                  decoding="async"
                />
              </div>`;
}

/** One row rendered twice: translating the track by -50% lands on itself. */
function renderTrack(logos: CollaboratorLogo[]): string {
  const row = logos.map(renderLogo).join("");
  const loopWidth =
    logos.reduce((sum, logo) => sum + logoDisplayWidth(logo), 0) +
    LOGO_ROW_GAP * logos.length;
  // One loop travels one copy; keep the optical speed near 45 px/s.
  const duration = Math.max(30, Math.round(loopWidth / 45));
  return `
          <div class="logo-marquee-track" style="--marquee-duration: ${duration}s">
            <div class="logo-marquee-row">${row}
            </div>
            <div class="logo-marquee-row" aria-hidden="true">${row}
            </div>
          </div>`;
}

export function renderLogoMarquee(label: string): string {
  const tracks = splitRows(COLLABORATOR_LOGOS).map(renderTrack).join("");
  return `<div class="logo-marquee" role="group" aria-label="${escapeHtml(label)}">${tracks}
        </div>`;
}
