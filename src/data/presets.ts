import { PresetSample, Sentence } from "../types";

export const PRESET_SAMPLES: PresetSample[] = [
  {
    title: "四级听力必考：临时职位晋升",
    tag: "CET-4 (连读+吐音失去爆破)",
    text: "He won the overall temporary assignment last year."
  },
  {
    title: "六级真题陷阱：面试中的抱怨",
    tag: "CET-6 (否定缩写弱读+闪音)",
    text: "He shouldn't hit the ceiling whenever we explain the budget cuts."
  },
  {
    title: "职场常考情景：不小心发错邮件",
    tag: "CET-4 (重音移位与音变现象)",
    text: "Could you send me an advanced copy of the global report immediately?"
  },
  {
    title: "生活探讨情景：旅行计划变化",
    tag: "CET-6 (辅音联结与爆破吞音)",
    text: "They must be looking for a brilliant guide to navigate the old town."
  }
];

// Offline pre-compiled outputs for the above specific preset samples to provide seamless immediate testing and as solid fallback if user does not have a key.
export const PRELOADED_DIAGNOSTICS: Record<string, Sentence[]> = {
  "He won the overall temporary assignment last year.": [
    {
      id: 1,
      sentence: "He won the overall temporary assignment last year.",
      mimicry: "唏-弯-呢-欧微肉-腾泼瑞里-阿腮闷-拉死特-伊尔",
      phenomena: [
        { type: "连读", detail: "won the overall 连读为 /wʌn-ðə-ˌoʊvərˈɔːl/，听起来像‘弯呢欧微肉’，极易听错成 want" },
        { type: "失去爆破", detail: "assignment 中的 /t/ 和 last 中的 /t/ 均遭遇失去爆破，不发音" }
      ],
      pitfalls: "注意 assignment 后的 t 吞音，不要漏掉单词；won local/overall 极易在选项中设置原词替换陷阱。"
    }
  ],
  "He shouldn't hit the ceiling whenever we explain the budget cuts.": [
    {
      id: 1,
      sentence: "He shouldn't hit the ceiling whenever we explain the budget cuts.",
      mimicry: "唏-书得恩-黑-呢-西灵-温耐瓦-威-衣克斯泼连-呢-巴极特-卡词",
      phenomena: [
        { type: "否定吞音", detail: "shouldn't 的尾音 /t/ 在 hit 之前完全被吞音弱化，只剩鼻腔音 /n/，极易将否定否定听错成肯定句" },
        { type: "闪音/弱化", detail: "hit the 连读弱化时，/t/ 指向极轻微的 /d/ 音，念成类似于‘黑呢’" },
        { type: "联结吞音", detail: "explain the 结尾鼻音与 the 粘连，变成‘衣克斯泼连-呢’" }
      ],
      pitfalls: "shouldn't 否定吞音是最大考试陷阱，一旦听错成 should，整个题意截然相反。ceiling（天花板）常与 heavy rain 组合设陷阱。"
    }
  ],
  "Could you send me an advanced copy of the global report immediately?": [
    {
      id: 1,
      sentence: "Could you send me an advanced copy of the global report immediately?",
      mimicry: "库-局-森-米-恩-阿德凡死特-卡皮-阿-呢-格楼波-瑞跑特-伊密迪特理",
      phenomena: [
        { type: "同化现象", detail: "Could you 两个词辅音相连，/d/ 遇到了 /j/ 被同化为 /dʒ/，听起来像‘库-局’" },
        { type: "弱读", detail: "an 弱读为 /ən/，并且与前面 send 字母 d 的吞音顺延‘森-米-恩’" },
        { type: "失去爆破", detail: "advanced 中的 d /t/ 在 c 之前彻底失去爆破，仅作口型不发音" }
      ],
      pitfalls: "Could you 极其高频。advanced copy 是‘先行本/内测版’，学生极易因为 d 吞音把 advanced 听成 advance，或者在辨析选项中选错形容词时态。"
    }
  ],
  "They must be looking for a brilliant guide to navigate the old town.": [
    {
      id: 1,
      sentence: "They must be looking for a brilliant guide to navigate the old town.",
      mimicry: "贼-嘛斯-逼-路किंग-佛-厄-布里里言特-该德-特-那微给特-贼-欧德-唐",
      phenomena: [
        { type: "失去爆破", detail: "must 跟随 be，/t/ 音完全失爆，音似‘嘛斯-逼’；brilliant 的词尾 /t/ 也在 g 音前失爆" },
        { type: "弱读", detail: "navigate to the 发音粘连，to 弱化为短音 /tə/" }
      ],
      pitfalls: "must be 听错为 must not 或 mass。navigate 属中高难度听力生词，极易在选项中提供同音或近音词替换诱导选错。"
    }
  ]
};
