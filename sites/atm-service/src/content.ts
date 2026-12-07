// Participant-facing copy for the single-page ATM26 service site.

export const SITE = {
  title: "AI呼吸专家",
  headerLink: "挑战赛主页",
  kicker: "ATM26 评测服务",
  subtitle: "基于胸部 CT 的气道树自动分析。",
  fullTitle: "ATM26 — AI呼吸专家 2026",
} as const;

export interface ServiceTrack {
  id: 1 | 2;
  number: string;
  kicker: string;
  title: string;
  description: string;
  /** Input figure: the three-axis CT cube (transparent background). */
  inputFigure: string;
  inputFigureAlt: string;
  /** Output figure: the airway render (transparent background). */
  figure: string;
  figureAlt: string;
}

export const SERVICE_TRACKS: ServiceTrack[] = [
  {
    id: 1,
    number: "1",
    kicker: "赛道 1 · CT",
    title: "二值气道建模",
    description:
      "将气管至远端支气管的完整气道树分割为单一的二值掩膜。",
    inputFigure: "img/tasks/ct-volume-thumb.webp",
    inputFigureAlt:
      "胸部 CT 的轴位、冠状位与矢状位切片合成体数据的三轴视图",
    figure: "img/tasks/airway-binary.webp",
    figureAlt: "二值气道分割结果的三维渲染：整棵气道树的单一掩膜",
  },
  {
    id: 2,
    number: "2",
    kicker: "赛道 2 · CT",
    title: "分支级气道解剖命名",
    description:
      "按分支为气道树分配解剖标签，覆盖该赛道的分支级命名体系。",
    inputFigure: "img/tasks/ct-volume-thumb.webp",
    inputFigureAlt:
      "胸部 CT 的轴位、冠状位与矢状位切片合成体数据的三轴视图",
    figure: "img/tasks/airway-multiclass.webp",
    figureAlt: "分支级解剖命名的三维渲染：每个分支以不同颜色标注",
  },
];

export const INPUT_TAG = "输入 .nii · .nii.gz · .mha";
export const OUTPUT_TAG = "输出 .mha";
