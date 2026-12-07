// Visitor-facing copy for the AI呼吸专家 single-page service.

export const SITE = {
  title: "AI呼吸专家",
  subtitle: "基于胸部 CT 的气道树自动分析。",
} as const;

export interface ServiceTrack {
  id: 1 | 2;
  title: string;
  description: string;
  /** What the output is good for, in one sentence. */
  clinical: string;
  /** Input figure: the three-axis CT cube (transparent background). */
  inputFigure: string;
  inputFigureAlt: string;
  /** Output figure: the airway render (transparent background). */
  figure: string;
  figureAlt: string;
  inputTag: string;
  outputTag: string;
}

export const SERVICE_TRACKS: ServiceTrack[] = [
  {
    id: 1,
    title: "二值气道建模",
    description:
      "将气管至远端支气管的完整气道树分割为单一的二值掩膜，一次重建即可得到整棵树的三维形态。",
    clinical:
      "可直接统计气道容积、分支数量与各段支气管的管径分布，用于慢阻肺、支气管扩张等疾病的随访对比、肺功能评估与气道狭窄定位。",
    inputFigure: "img/tasks/ct-volume-thumb.webp",
    inputFigureAlt:
      "胸部 CT 的轴位、冠状位与矢状位切片合成体数据的三轴视图",
    figure: "img/tasks/airway-binary.webp",
    figureAlt: "二值气道分割结果的三维渲染：整棵气道树的单一掩膜",
    inputTag: "输入 .nii · .nii.gz · .mha",
    outputTag: "输出 .mha · 二值掩膜",
  },
  {
    id: 2,
    title: "多类气道建模",
    description:
      "将气道树按分支划分为多个解剖类别并逐体素赋标签，输出带解剖命名的多类气道模型。",
    clinical:
      "明确各级支气管所属的肺叶与肺段，为肺叶／肺段切除的手术路径规划、支气管镜导航与病灶定位提供解剖参照，并支持按分区评估通气功能。",
    inputFigure: "img/tasks/ct-volume-thumb.webp",
    inputFigureAlt:
      "胸部 CT 的轴位、冠状位与矢状位切片合成体数据的三轴视图",
    figure: "img/tasks/airway-multiclass.webp",
    figureAlt: "多类气道建模结果的三维渲染：每个解剖类别以一种颜色标注",
    inputTag: "输入 .nii · .nii.gz · .mha",
    outputTag: "输出 .mha · 多类标签",
  },
];

/** Intro card: title plus the paragraphs rendered in the 简介 panel. */
export const INTRO = {
  title: "AI呼吸专家",
  lead: "打造「AI呼吸专家」，为重大呼吸疾病防控构建「数字底座」。",
  paragraphs: [
    "呼吸系统疾病是我国发病率与死亡率居首位的重大公共卫生挑战之一：慢阻肺患者已接近 1 亿，重症肺炎、支气管扩张等疾病的早期识别与长期管理仍高度依赖影像。传统胸部 CT 以二维黑白切片呈现，医生只能凭经验逐层阅片，难以对气道树给出可复现的量化描述。",
    "肺部数字呼吸图谱技术，把二维 CT 升级为毫米级、全解剖结构的三维高精度数字肺模型，并进一步融入生理与病理演化机制，是呼吸医学从「肉眼经验看片」迈向「精准量化与动态推演」的核心基础设施。",
    "「AI呼吸专家」面向这一目标构建：上传一次胸部 CT，即可自动完成气道树的三维重建与多类解剖建模，输出可直接用于测量、随访对比与术前规划的结构化结果，为重大呼吸疾病的防控提供可持续演进的数字底座。",
  ],
  highlights: [
    {
      title: "毫米级重建",
      text: "从二维切片重建毫米级、全解剖结构的三维数字肺模型。",
    },
    {
      title: "分支级解析",
      text: "沿气道树逐级分割，并为每一级分支赋予解剖标签。",
    },
    {
      title: "可量化随访",
      text: "容积、分支与管径以结构化数据输出，可直接对比随访。",
    },
  ],
} as const;

/** Lead-in above the collaborator strip, followed by the logo marquee. */
export const NETWORK = {
  lead:
    "AI 呼吸专家已经被广泛地使用在各个国际顶尖高校、三甲医院、科研机构与产业伙伴的临床与科研工作中，累计超过 1,500 位合作者共同参与建设与推进。合作机构如下。",
  marqueeLabel: "合作机构",
} as const;

/**
 * Entry panels for the next capabilities. They are placeholders: no artwork,
 * no destination links yet, just the name and what the feature will cover.
 */
export interface UpcomingFeature {
  title: string;
  description: string;
  status: string;
}

export const UPCOMING: readonly UpcomingFeature[] = [
  {
    title: "数字肺数据平台",
    description:
      "统一管理数字肺模型、影像与标注数据，支持按病种与队列检索、批量导出与版本追溯。",
    status: "即将上线",
  },
  {
    title: "重症肺炎演化",
    description:
      "对齐同一患者的多期 CT，追踪肺部病变随时间的演化轨迹，为重症肺炎的病程评估提供结构化视图。",
    status: "即将上线",
  },
];
