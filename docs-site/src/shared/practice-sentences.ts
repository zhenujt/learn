import { practiceLibrary } from "./practice-library.ts";
import { PracticeLibraryParser } from "./practice-library-parser.ts";

/** Grammatical role of one sentence chunk, shown with a colour and a Chinese label. */
export type GrammarRole =
  | "subject"
  | "predicate"
  | "object"
  | "attributive"
  | "adverbial"
  | "complement"
  | "predicative"
  | "connector";

/** One meaningful chunk of a practice sentence. */
export interface SentenceChunk {
  /** English text exactly as it appears in the sentence, including attached punctuation. */
  text: string;
  role: GrammarRole;
  /** Chinese meaning of the chunk. */
  zh: string;
  /** Overrides the default role name, for example "条件状语从句". */
  label?: string;
}

/** A word worth learning from the sentence. */
export interface PracticeWord {
  word: string;
  pos: string;
  zh: string;
}

/** A related example sentence that reuses the same pattern. */
export interface PracticeExample {
  en: string;
  zh: string;
}

/** A Chinese-to-English practice sentence with its grammar analysis. */
export interface PracticeSentence {
  id: string;
  zh: string;
  en: string;
  scene: string;
  /** Broad group used to filter the list. */
  topic: string;
  pattern: string;
  chunks: SentenceChunk[];
  grammar: string[];
  words: PracticeWord[];
  examples: PracticeExample[];
}

/** Chinese names of the grammatical roles. */
export const grammarRoleNames: Record<GrammarRole, string> = {
  subject: "主语",
  predicate: "谓语",
  object: "宾语",
  attributive: "定语",
  adverbial: "状语",
  complement: "补语",
  predicative: "表语",
  connector: "连接词",
};

/** Reading references for the practice list, relative to the site base path. */
export const practiceSources = [
  { name: "软件开发会议英语", path: "docs-simple-grammar/?doc=dev-meeting-english%2FREADME.zh.md" },
  { name: "会议高频英文表达", path: "meeting-english-phrases/" },
  { name: "工作日常英语口语", path: "workplace-speaking/" },
];

/** Topics of the hand-written sentences below, keyed by scene. */
const sceneTopics: Record<string, string> = {
  打开话题: "时间安排", 预约时间: "时间安排", 调整时间: "时间安排", 会后跟进: "时间安排",
  会议开场: "会议开场与收尾", 结束汇报: "会议开场与收尾",
  线上会议: "线上会议与共享屏幕", 共享屏幕: "线上会议与共享屏幕",
  进度汇报: "进度汇报", 说明阻塞: "进度汇报", 说明下一步: "进度汇报", 同步进展: "进度汇报", 安排计划: "进度汇报", 说明情况: "进度汇报",
  提问确认: "提问与澄清", 确认范围: "提问与澄清", 确认理解: "提问与澄清", 解释含义: "提问与澄清", 没听清: "提问与澄清",
  没听懂: "提问与澄清", 请求举例: "提问与澄清", 插话提问: "提问与澄清",
  征求意见: "意见与建议", 征求看法: "意见与建议", 提出建议: "意见与建议", 做出选择: "意见与建议", 委婉反对: "意见与建议",
  表达顾虑: "意见与建议", 有条件认可: "意见与建议", 征求团队意见: "意见与建议", 临时方案: "意见与建议", 最低要求: "意见与建议",
  安排跟进: "请求与协作", 请求查看: "请求与协作", 稍后回复: "请求与协作", 请教同事: "请求与协作", 请求评审: "请求与协作",
  确认要求: "需求与方案", 说明前提: "需求与方案", 说明现状: "需求与方案", 说明目的: "需求与方案", 明确需求: "需求与方案",
  条件计划: "需求与方案", 技术要求: "需求与方案", 说明依据: "需求与方案", 说明方案: "需求与方案", 确认审批: "需求与方案", 明确目标: "需求与方案",
};

/** Topics in display order. */
export const practiceTopics = practiceLibrary.map((group) => group.topic);

/** Hand-written sentences from meeting-english-phrases and workplace-spoken-english. */
const curatedSentences: Omit<PracticeSentence, "topic">[] = [
  {
    id: "need-to-confirm-criteria",
    zh: "我们需要确认验收标准。",
    en: "We need to confirm the acceptance criteria.",
    scene: "确认要求",
    pattern: "We need to + 动词原形",
    chunks: [
      { text: "We", role: "subject", zh: "我们" },
      { text: "need to confirm", role: "predicate", zh: "需要确认" },
      { text: "the acceptance criteria.", role: "object", zh: "验收标准" },
    ],
    grammar: [
      "need to + 动词原形表示“需要做某事”，to 后面必须用动词原形 confirm。",
      "criteria 是 criterion 的复数；acceptance criteria 固定指“验收标准”。",
      "主谓宾是最基本的句型：谁（We）+ 做什么（need to confirm）+ 对象（the acceptance criteria）。",
    ],
    words: [
      { word: "confirm", pos: "v.", zh: "确认" },
      { word: "acceptance", pos: "n.", zh: "验收；接受" },
      { word: "criteria", pos: "n. 复数", zh: "标准" },
    ],
    examples: [
      { en: "We need to update the documentation.", zh: "我们需要更新文档。" },
      { en: "We need to confirm the release date with the client.", zh: "我们需要和客户确认发布日期。" },
    ],
  },
  {
    id: "do-we-need-to-update-assignee",
    zh: "我们需要更新负责人吗？",
    en: "Do we need to update the assignee?",
    scene: "提问确认",
    pattern: "Do we need to + 动词原形？",
    chunks: [
      { text: "Do", role: "predicate", zh: "（助动词）", label: "助动词" },
      { text: "we", role: "subject", zh: "我们" },
      { text: "need to update", role: "predicate", zh: "需要更新" },
      { text: "the assignee?", role: "object", zh: "负责人" },
    ],
    grammar: [
      "一般疑问句：助动词 Do 提到主语前面，实义动词 need 保持原形。",
      "Do 和 need to update 共同构成谓语，Do 只负责构成疑问。",
      "assignee 指 Jira 工单的“负责人”，-ee 表示“被……的人”。",
    ],
    words: [
      { word: "update", pos: "v.", zh: "更新" },
      { word: "assignee", pos: "n.", zh: "负责人；被指派者" },
    ],
    examples: [
      { en: "Do we need to create a new ticket?", zh: "我们需要新建一个工单吗？" },
      { en: "Do we need to inform the QA team?", zh: "我们需要通知 QA 团队吗？" },
    ],
  },
  {
    id: "if-you-have-any-concerns",
    zh: "如果有任何顾虑，请向团队提出。",
    en: "If you have any concerns, please share them with the team.",
    scene: "征求意见",
    pattern: "If you have any ..., please ...",
    chunks: [
      { text: "If you have any concerns,", role: "adverbial", zh: "如果你有任何顾虑", label: "条件状语从句" },
      { text: "please", role: "adverbial", zh: "请", label: "语气状语" },
      { text: "share", role: "predicate", zh: "分享；提出" },
      { text: "them", role: "object", zh: "它们" },
      { text: "with the team.", role: "adverbial", zh: "向团队" },
    ],
    grammar: [
      "If 引导条件状语从句，从句用一般现在时 have。",
      "主句是祈使句，省略了主语 you；please 放在句首让请求更礼貌。",
      "them 指代前面的 concerns，代词作宾语用宾格。share something with someone 表示“与某人分享某事”。",
    ],
    words: [
      { word: "concern", pos: "n.", zh: "顾虑；担忧" },
      { word: "share", pos: "v.", zh: "分享；提出" },
    ],
    examples: [
      { en: "If you have any questions, please let me know.", zh: "如果有任何问题，请告诉我。" },
      { en: "If you have any feedback, please add it to the ticket.", zh: "如果有任何反馈，请添加到工单里。" },
    ],
  },
  {
    id: "before-we-start-implementation",
    zh: "开始实现之前，我们需要验证流水线。",
    en: "Before we start implementation, we need to verify the pipeline.",
    scene: "说明前提",
    pattern: "Before we ..., we need to ...",
    chunks: [
      { text: "Before we start implementation,", role: "adverbial", zh: "在我们开始实现之前", label: "时间状语从句" },
      { text: "we", role: "subject", zh: "我们" },
      { text: "need to verify", role: "predicate", zh: "需要验证" },
      { text: "the pipeline.", role: "object", zh: "流水线" },
    ],
    grammar: [
      "Before 引导时间状语从句，从句里有自己的主语和谓语：we start。",
      "从句放在句首时用逗号与主句隔开；放在句尾时通常不用逗号。",
      "implementation 是名词，作 start 的宾语，表示“实现、落地”。",
    ],
    words: [
      { word: "implementation", pos: "n.", zh: "实现；实施" },
      { word: "verify", pos: "v.", zh: "验证；核实" },
      { word: "pipeline", pos: "n.", zh: "流水线（CI/CD）" },
    ],
    examples: [
      { en: "Before we merge the PR, we need to run the tests.", zh: "合并 PR 之前，我们需要运行测试。" },
      { en: "Before we start, let me share my screen.", zh: "开始之前，我先共享一下屏幕。" },
    ],
  },
  {
    id: "already-have-a-runner",
    zh: "我们已经有一个可以复用的 runner。",
    en: "We already have a runner we can reuse.",
    scene: "说明现状",
    pattern: "We already have + 名词 (+ 定语从句)",
    chunks: [
      { text: "We", role: "subject", zh: "我们" },
      { text: "already", role: "adverbial", zh: "已经" },
      { text: "have", role: "predicate", zh: "有" },
      { text: "a runner", role: "object", zh: "一个 runner" },
      { text: "we can reuse.", role: "attributive", zh: "我们可以复用的", label: "定语从句" },
    ],
    grammar: [
      "already 是时间副词，这里放在实义动词 have 前面。",
      "we can reuse 是省略了 that 的定语从句，修饰 a runner；关系代词在从句中作宾语时可以省略。",
      "英语定语从句放在名词后面，中文“可以复用的”放在名词前面，翻译时要调换顺序。",
    ],
    words: [
      { word: "already", pos: "adv.", zh: "已经" },
      { word: "reuse", pos: "v.", zh: "复用；重复使用" },
      { word: "runner", pos: "n.", zh: "（CI）执行器" },
    ],
    examples: [
      { en: "We already have a template we can use.", zh: "我们已经有一个可以用的模板。" },
      { en: "This is the script we wrote last week.", zh: "这是我们上周写的脚本。" },
    ],
  },
  {
    id: "just-want-to-confirm-scope",
    zh: "我只是想确认一下范围。",
    en: "I just want to confirm the scope.",
    scene: "确认范围",
    pattern: "I just want to + 动词原形",
    chunks: [
      { text: "I", role: "subject", zh: "我" },
      { text: "just", role: "adverbial", zh: "只是" },
      { text: "want", role: "predicate", zh: "想" },
      { text: "to confirm the scope.", role: "object", zh: "确认范围", label: "宾语（不定式）" },
    ],
    grammar: [
      "want 后面接不定式 to do 作宾语，表示“想做某事”。",
      "just 用来缓和语气，听起来不那么强硬。",
      "scope 在项目中指“范围”，即要做什么、不做什么。",
    ],
    words: [
      { word: "just", pos: "adv.", zh: "只是；仅仅" },
      { word: "scope", pos: "n.", zh: "范围" },
    ],
    examples: [
      { en: "I just want to clarify one point.", zh: "我只想澄清一点。" },
      { en: "I just want to make sure we are on the same page.", zh: "我只是想确认我们的理解一致。" },
    ],
  },
  {
    id: "link-stories-so-that",
    zh: "我们把这些故事关联起来，以便跟踪依赖关系。",
    en: "Let's link the stories so that we can track the dependency.",
    scene: "说明目的",
    pattern: "Let's + 动词原形 + so that ...",
    chunks: [
      { text: "Let's", role: "predicate", zh: "让我们", label: "谓语 + 宾语（let us）" },
      { text: "link the stories", role: "complement", zh: "把这些故事关联起来", label: "宾语补足语" },
      { text: "so that we can track the dependency.", role: "adverbial", zh: "以便我们跟踪依赖关系", label: "目的状语从句" },
    ],
    grammar: [
      "Let's = Let us。let 是谓语，us 是宾语，后面的动词原形 link 补充说明让 us 做什么，叫宾语补足语。",
      "so that 引导目的状语从句，从句里常用 can / could。",
      "so that 表示目的“以便”；单独的 so 通常表示结果“所以”。",
    ],
    words: [
      { word: "link", pos: "v.", zh: "关联；链接" },
      { word: "track", pos: "v.", zh: "跟踪" },
      { word: "dependency", pos: "n.", zh: "依赖关系" },
    ],
    examples: [
      { en: "Let's add a comment so that everyone knows the status.", zh: "我们加个备注，让大家都知道状态。" },
      { en: "I'll share the link so that you can review it later.", zh: "我会分享链接，方便你稍后查看。" },
    ],
  },
  {
    id: "do-you-think-input-design",
    zh: "你觉得我们需要设计团队的意见吗？",
    en: "Do you think we need input from the design team?",
    scene: "征求看法",
    pattern: "Do you think + 宾语从句？",
    chunks: [
      { text: "Do", role: "predicate", zh: "（助动词）", label: "助动词" },
      { text: "you", role: "subject", zh: "你" },
      { text: "think", role: "predicate", zh: "认为" },
      { text: "we need input from the design team?", role: "object", zh: "我们需要设计团队的意见", label: "宾语从句" },
    ],
    grammar: [
      "Do you think 后接宾语从句，从句保持陈述语序：we need ...，不要写成 do we need。",
      "宾语从句前省略了连接词 that。",
      "input 在这里是不可数名词，表示“意见、建议”，不加 s。",
    ],
    words: [
      { word: "input", pos: "n.", zh: "意见；投入" },
      { word: "design", pos: "n.", zh: "设计" },
    ],
    examples: [
      { en: "Do you think we can finish it this sprint?", zh: "你觉得我们这个迭代能完成吗？" },
      { en: "Do you think this approach makes sense?", zh: "你觉得这个方案合理吗？" },
    ],
  },
  {
    id: "split-story-into-tasks",
    zh: "我认为我们可以把这个故事拆成更小的任务。",
    en: "I think we can split this story into smaller tasks.",
    scene: "提出建议",
    pattern: "I think we can + 动词原形",
    chunks: [
      { text: "I", role: "subject", zh: "我" },
      { text: "think", role: "predicate", zh: "认为" },
      { text: "we can split this story into smaller tasks.", role: "object", zh: "我们可以把这个故事拆成更小的任务", label: "宾语从句" },
    ],
    grammar: [
      "I think 后面是省略 that 的宾语从句，用来缓和语气地提出建议。",
      "从句内部：we（主语）+ can split（谓语）+ this story（宾语）+ into smaller tasks（状语）。",
      "split A into B 表示“把 A 拆成 B”；smaller 是比较级，作 tasks 的定语。",
    ],
    words: [
      { word: "split", pos: "v.", zh: "拆分" },
      { word: "story", pos: "n.", zh: "用户故事（敏捷开发）" },
      { word: "task", pos: "n.", zh: "任务" },
    ],
    examples: [
      { en: "I think we can reuse the existing component.", zh: "我认为我们可以复用现有组件。" },
      { en: "We should split the work into two phases.", zh: "我们应该把工作分成两个阶段。" },
    ],
  },
  {
    id: "go-with-simpler-approach",
    zh: "我们选更简单的方案吧。",
    en: "Let's go with the simpler approach.",
    scene: "做出选择",
    pattern: "Let's go with + 选项",
    chunks: [
      { text: "Let's", role: "predicate", zh: "让我们", label: "谓语 + 宾语（let us）" },
      { text: "go with", role: "complement", zh: "选择", label: "宾语补足语" },
      { text: "the simpler", role: "attributive", zh: "更简单的" },
      { text: "approach.", role: "object", zh: "方案", label: "宾语（go with 的对象）" },
    ],
    grammar: [
      "go with 在会议中表示“选择、采用某个方案”。",
      "simpler 是 simple 的比较级，作定语修饰 approach；两个选项比较时用比较级。",
      "注意区分：go with（选择）、go through（仔细过一遍）、go back to（回到）。",
    ],
    words: [
      { word: "go with", pos: "phr.", zh: "选择；采用" },
      { word: "simpler", pos: "adj. 比较级", zh: "更简单的" },
      { word: "approach", pos: "n.", zh: "方法；方案" },
    ],
    examples: [
      { en: "Let's go with option B.", zh: "我们选方案 B 吧。" },
      { en: "I'd go with the existing library.", zh: "我会选现有的库。" },
    ],
  },
  {
    id: "not-familiar-with-approval",
    zh: "我还不熟悉审批流程。",
    en: "I'm not familiar with the approval process yet.",
    scene: "说明情况",
    pattern: "be familiar with + 名词",
    chunks: [
      { text: "I'm", role: "subject", zh: "我（是）", label: "主语 + 系动词 am" },
      { text: "not", role: "adverbial", zh: "不" },
      { text: "familiar with the approval process", role: "predicative", zh: "熟悉审批流程" },
      { text: "yet.", role: "adverbial", zh: "还；尚" },
    ],
    grammar: [
      "主系表结构：I（主语）+ am（系动词）+ familiar with ...（表语）。",
      "某人熟悉某事用 be familiar with；be familiar to 表示“某事为某人所熟悉”，方向相反。",
      "yet 用在否定句末尾，表示“还没有”。",
    ],
    words: [
      { word: "familiar", pos: "adj.", zh: "熟悉的" },
      { word: "approval", pos: "n.", zh: "审批；批准" },
      { word: "process", pos: "n.", zh: "流程" },
    ],
    examples: [
      { en: "I'm familiar with the workflow.", zh: "我熟悉这个工作流。" },
      { en: "We haven't received the approval yet.", zh: "我们还没有收到审批。" },
    ],
  },
  {
    id: "follow-up-with-designer",
    zh: "我会在 Teams 讨论串里与设计师跟进。",
    en: "I'll follow up with the designer in the Teams thread.",
    scene: "安排跟进",
    pattern: "I'll follow up with + 人",
    chunks: [
      { text: "I'll", role: "subject", zh: "我会", label: "主语 + will" },
      { text: "follow up", role: "predicate", zh: "跟进" },
      { text: "with the designer", role: "adverbial", zh: "和设计师", label: "对象状语" },
      { text: "in the Teams thread.", role: "adverbial", zh: "在 Teams 讨论串里", label: "地点状语" },
    ],
    grammar: [
      "I'll = I will，表示说话时临时决定要做的事。will 和 follow up 一起构成谓语。",
      "follow up with + 人：跟某人跟进；follow up on + 事：跟进某件事。",
      "两个介词短语都是状语，英语习惯“对象在前、地点在后”。",
    ],
    words: [
      { word: "follow up", pos: "phr.", zh: "跟进" },
      { word: "designer", pos: "n.", zh: "设计师" },
      { word: "thread", pos: "n.", zh: "讨论串" },
    ],
    examples: [
      { en: "I'll follow up on this issue tomorrow.", zh: "我明天会跟进这个问题。" },
      { en: "Can you follow up with the QA team?", zh: "你能跟 QA 团队跟进一下吗？" },
    ],
  },
  {
    id: "dont-think-separate-ticket",
    zh: "我觉得同一个功能不需要单独再建一个工单。",
    en: "I don't think we need a separate ticket for the same functionality.",
    scene: "委婉反对",
    pattern: "I don't think + 宾语从句",
    chunks: [
      { text: "I", role: "subject", zh: "我" },
      { text: "don't think", role: "predicate", zh: "不认为" },
      { text: "we need a separate ticket for the same functionality.", role: "object", zh: "同一个功能需要单独的工单", label: "宾语从句" },
    ],
    grammar: [
      "否定前移：英语习惯说 I don't think we need ...，而不是 I think we don't need ...。",
      "这种说法比直接否定更委婉，适合在会议中表达不同意见。",
      "for the same functionality 是从句里的状语，说明工单针对的对象。",
    ],
    words: [
      { word: "separate", pos: "adj.", zh: "单独的" },
      { word: "ticket", pos: "n.", zh: "工单" },
      { word: "functionality", pos: "n.", zh: "功能" },
    ],
    examples: [
      { en: "I don't think it's a blocker.", zh: "我觉得这不是阻塞问题。" },
      { en: "I don't think we should change the API now.", zh: "我觉得我们现在不该修改 API。" },
    ],
  },
  {
    id: "identify-which-pipeline",
    zh: "我们必须明确哪条流水线需要这个功能。",
    en: "We have to identify which pipeline needs this feature.",
    scene: "明确需求",
    pattern: "We have to + 动词原形 + which 从句",
    chunks: [
      { text: "We", role: "subject", zh: "我们" },
      { text: "have to identify", role: "predicate", zh: "必须明确" },
      { text: "which pipeline needs this feature.", role: "object", zh: "哪条流水线需要这个功能", label: "宾语从句" },
    ],
    grammar: [
      "have to 表示客观上“必须”，语气比 need to 更强。",
      "which pipeline 引导宾语从句，并且在从句中作主语，所以后面直接接谓语 needs。",
      "which pipeline 是单数，谓语用第三人称单数 needs。",
    ],
    words: [
      { word: "identify", pos: "v.", zh: "确定；识别" },
      { word: "feature", pos: "n.", zh: "功能；特性" },
    ],
    examples: [
      { en: "We have to decide which option to use.", zh: "我们必须决定用哪个方案。" },
      { en: "Let's check which version is deployed.", zh: "我们查一下部署的是哪个版本。" },
    ],
  },
  {
    id: "if-we-see-performance-issues",
    zh: "如果发现性能问题，我们可以重新考虑这个选项。",
    en: "If we see performance issues, we can revisit this option.",
    scene: "条件计划",
    pattern: "If + 一般现在时, we can + 动词原形",
    chunks: [
      { text: "If we see performance issues,", role: "adverbial", zh: "如果我们发现性能问题", label: "条件状语从句" },
      { text: "we", role: "subject", zh: "我们" },
      { text: "can revisit", role: "predicate", zh: "可以重新考虑" },
      { text: "this option.", role: "object", zh: "这个选项" },
    ],
    grammar: [
      "真实条件句：If 从句用一般现在时表示将来的可能情况，主句用 can / will。",
      "performance 作定语修饰 issues，名词修饰名词很常见。",
      "revisit 字面是“再访问”，会议中表示“重新讨论、重新考虑”。",
    ],
    words: [
      { word: "performance", pos: "n.", zh: "性能" },
      { word: "issue", pos: "n.", zh: "问题" },
      { word: "revisit", pos: "v.", zh: "重新考虑" },
    ],
    examples: [
      { en: "If the build fails, we can roll back the change.", zh: "如果构建失败，我们可以回滚这次改动。" },
      { en: "We can revisit this once the roles are finalized.", zh: "等角色确定后，我们可以再讨论这件事。" },
    ],
  },
  {
    id: "next-step-validate-contract",
    zh: "下一步是验证接口契约。",
    en: "The next step is to validate the interface contract.",
    scene: "说明下一步",
    pattern: "The next step is to + 动词原形",
    chunks: [
      { text: "The next", role: "attributive", zh: "下一个" },
      { text: "step", role: "subject", zh: "步骤" },
      { text: "is", role: "predicate", zh: "是", label: "系动词" },
      { text: "to validate the interface contract.", role: "predicative", zh: "验证接口契约", label: "表语（不定式）" },
    ],
    grammar: [
      "主系表结构：The next step（主语）+ is（系动词）+ to validate ...（表语）。",
      "不定式 to do 作表语，说明主语的具体内容。",
      "interface 作定语修饰 contract；interface contract 指接口双方约定的格式。",
    ],
    words: [
      { word: "validate", pos: "v.", zh: "验证" },
      { word: "interface", pos: "n.", zh: "接口" },
      { word: "contract", pos: "n.", zh: "契约；合同" },
    ],
    examples: [
      { en: "The next step is to deploy it to staging.", zh: "下一步是部署到预发布环境。" },
      { en: "Our goal is to reduce the build time.", zh: "我们的目标是缩短构建时间。" },
    ],
  },
  {
    id: "reach-out-to-team",
    zh: "我会联系负责 runner 的团队。",
    en: "I'll reach out to the team that owns the runner.",
    scene: "安排跟进",
    pattern: "I'll reach out to + 人/团队",
    chunks: [
      { text: "I'll", role: "subject", zh: "我会", label: "主语 + will" },
      { text: "reach out to", role: "predicate", zh: "联系" },
      { text: "the team", role: "object", zh: "团队" },
      { text: "that owns the runner.", role: "attributive", zh: "负责 runner 的", label: "定语从句" },
    ],
    grammar: [
      "reach out to someone 表示“主动联系某人”，比 contact 更口语。",
      "that owns the runner 是定语从句，that 在从句中作主语，不能省略。",
      "先行词 the team 被看作一个整体，谓语用单数 owns。",
    ],
    words: [
      { word: "reach out to", pos: "phr.", zh: "联系" },
      { word: "own", pos: "v.", zh: "负责；拥有" },
    ],
    examples: [
      { en: "Feel free to reach out to me if you need help.", zh: "需要帮助的话随时联系我。" },
      { en: "We need someone who knows the build system.", zh: "我们需要一个了解构建系统的人。" },
    ],
  },
  {
    id: "preserve-backward-compatibility",
    zh: "我们需要保持向后兼容。",
    en: "We need to preserve backward compatibility.",
    scene: "技术要求",
    pattern: "We need to preserve + 名词",
    chunks: [
      { text: "We", role: "subject", zh: "我们" },
      { text: "need to preserve", role: "predicate", zh: "需要保持" },
      { text: "backward", role: "attributive", zh: "向后的" },
      { text: "compatibility.", role: "object", zh: "兼容性" },
    ],
    grammar: [
      "backward 作定语修饰 compatibility，backward compatibility 是固定技术术语“向后兼容”。",
      "compatibility 是抽象名词，不加冠词。",
      "preserve 表示“保持、保留”，比 keep 更正式。",
    ],
    words: [
      { word: "preserve", pos: "v.", zh: "保持；保留" },
      { word: "backward", pos: "adj.", zh: "向后的" },
      { word: "compatibility", pos: "n.", zh: "兼容性" },
    ],
    examples: [
      { en: "This change breaks backward compatibility.", zh: "这个改动破坏了向后兼容。" },
      { en: "We need to preserve the existing behavior.", zh: "我们需要保留现有行为。" },
    ],
  },
  {
    id: "does-that-make-sense",
    zh: "这样说清楚吗，还是我需要再澄清一下范围？",
    en: "Does that make sense, or should I clarify the scope?",
    scene: "确认理解",
    pattern: "Does that make sense, or should I ...?",
    chunks: [
      { text: "Does", role: "predicate", zh: "（助动词）", label: "助动词" },
      { text: "that", role: "subject", zh: "这" },
      { text: "make", role: "predicate", zh: "讲得通（make）" },
      { text: "sense,", role: "object", zh: "道理" },
      { text: "or", role: "connector", zh: "还是" },
      { text: "should", role: "predicate", zh: "应该", label: "情态动词" },
      { text: "I", role: "subject", zh: "我" },
      { text: "clarify", role: "predicate", zh: "澄清" },
      { text: "the scope?", role: "object", zh: "范围" },
    ],
    grammar: [
      "两个一般疑问句由 or 连接，构成选择疑问。",
      "that 是第三人称单数，所以助动词用 Does，后面的 make 用原形。",
      "make sense 是固定搭配，表示“讲得通、能理解”。",
    ],
    words: [
      { word: "make sense", pos: "phr.", zh: "讲得通；合理" },
      { word: "clarify", pos: "v.", zh: "澄清" },
    ],
    examples: [
      { en: "Does that make sense to everyone?", zh: "大家都能理解吗？" },
      { en: "Should I share my screen?", zh: "需要我共享屏幕吗？" },
    ],
  },
  {
    id: "keep-you-posted",
    zh: "随着工作推进，我们会持续同步进展。",
    en: "We'll keep you posted as the work progresses.",
    scene: "同步进展",
    pattern: "keep + 人 + posted",
    chunks: [
      { text: "We'll", role: "subject", zh: "我们会", label: "主语 + will" },
      { text: "keep", role: "predicate", zh: "让……保持" },
      { text: "you", role: "object", zh: "你" },
      { text: "posted", role: "complement", zh: "知情", label: "宾语补足语" },
      { text: "as the work progresses.", role: "adverbial", zh: "随着工作推进", label: "时间状语从句" },
    ],
    grammar: [
      "keep + 宾语 + 宾补：keep you posted 字面是“让你保持被告知的状态”。",
      "posted 是过去分词作宾语补足语，补充说明 you 的状态。",
      "as 引导时间状语从句，表示“随着”；the work 是单数，所以用 progresses。",
    ],
    words: [
      { word: "keep sb. posted", pos: "phr.", zh: "随时告知某人" },
      { word: "progress", pos: "v.", zh: "推进；进展" },
    ],
    examples: [
      { en: "Please keep me posted on the release.", zh: "发布的情况请随时告诉我。" },
      { en: "Let's keep the ticket updated.", zh: "我们保持工单信息最新。" },
    ],
  },
  {
    id: "skip-this-stage",
    zh: "如果生成的产物未变化，我们可以跳过这个阶段。",
    en: "If the generated output is unchanged, we can skip this stage.",
    scene: "条件计划",
    pattern: "If ... is unchanged, we can skip ...",
    chunks: [
      { text: "If the generated output is unchanged,", role: "adverbial", zh: "如果生成的产物未变化", label: "条件状语从句" },
      { text: "we", role: "subject", zh: "我们" },
      { text: "can skip", role: "predicate", zh: "可以跳过" },
      { text: "this stage.", role: "object", zh: "这个阶段" },
    ],
    grammar: [
      "从句内部是主系表：the generated output（主语）+ is（系动词）+ unchanged（表语）。",
      "generated 是过去分词作前置定语，表示“被生成的”。",
      "unchanged 是形容词，表示“未改变的”。",
    ],
    words: [
      { word: "generate", pos: "v.", zh: "生成" },
      { word: "output", pos: "n.", zh: "产物；输出" },
      { word: "skip", pos: "v.", zh: "跳过" },
    ],
    examples: [
      { en: "If nothing changes, we can skip the deployment.", zh: "如果没有改动，我们可以跳过部署。" },
      { en: "The generated files are stored in the dist folder.", zh: "生成的文件存放在 dist 文件夹中。" },
    ],
  },
  {
    id: "format-depends-on",
    zh: "包格式取决于使用方如何安装它。",
    en: "The package format depends on how the consumer installs it.",
    scene: "说明依据",
    pattern: "... depends on + 名词/从句",
    chunks: [
      { text: "The package", role: "attributive", zh: "包的" },
      { text: "format", role: "subject", zh: "格式" },
      { text: "depends on", role: "predicate", zh: "取决于" },
      { text: "how the consumer installs it.", role: "object", zh: "使用方如何安装它", label: "宾语从句（介词宾语）" },
    ],
    grammar: [
      "depends on 后面既可以接名词，也可以接 how / whether / what 等引导的从句。",
      "how 引导的从句用陈述语序：how the consumer installs it，不是 how does the consumer install it。",
      "package 作定语修饰 format；主语 format 是单数，所以用 depends。",
    ],
    words: [
      { word: "depend on", pos: "phr.", zh: "取决于" },
      { word: "consumer", pos: "n.", zh: "使用方；消费方" },
      { word: "install", pos: "v.", zh: "安装" },
    ],
    examples: [
      { en: "It depends on the deadline.", zh: "这取决于截止日期。" },
      { en: "The estimate depends on how complex the API is.", zh: "估算取决于 API 有多复杂。" },
    ],
  },
  {
    id: "at-the-very-least",
    zh: "至少我们应该把这个限制记录下来。",
    en: "At the very least, we should document the limitation.",
    scene: "最低要求",
    pattern: "At the very least, we should ...",
    chunks: [
      { text: "At the very least,", role: "adverbial", zh: "至少" },
      { text: "we", role: "subject", zh: "我们" },
      { text: "should document", role: "predicate", zh: "应该记录" },
      { text: "the limitation.", role: "object", zh: "这个限制" },
    ],
    grammar: [
      "At the very least 是状语，very 用来加强语气，强调“最低限度”。",
      "should + 动词原形表示建议。",
      "document 在这里是动词，表示“记录成文档”。",
    ],
    words: [
      { word: "at the very least", pos: "phr.", zh: "至少" },
      { word: "document", pos: "v.", zh: "记录；写成文档" },
      { word: "limitation", pos: "n.", zh: "限制" },
    ],
    examples: [
      { en: "At the very least, we should add a test.", zh: "至少我们应该加一个测试。" },
      { en: "Please document the known issues.", zh: "请把已知问题记录下来。" },
    ],
  },
  {
    id: "still-working-on-embedding",
    zh: "我还在将模拟器嵌入页面。",
    en: "I'm still working on embedding the simulator in the page.",
    scene: "进度汇报",
    pattern: "I'm still working on + 名词/动名词",
    chunks: [
      { text: "I'm", role: "subject", zh: "我（正在）", label: "主语 + 助动词 am" },
      { text: "still", role: "adverbial", zh: "还" },
      { text: "working on", role: "predicate", zh: "处理；在做" },
      { text: "embedding the simulator in the page.", role: "object", zh: "把模拟器嵌入页面", label: "宾语（动名词短语）" },
    ],
    grammar: [
      "现在进行时 am working 表示正在进行的工作；still 放在 be 动词之后、实义动词之前。",
      "介词 on 后面接名词或动名词，所以用 embedding，不用 to embed。",
      "embed A in B 表示“把 A 嵌入 B”。",
    ],
    words: [
      { word: "embed", pos: "v.", zh: "嵌入" },
      { word: "simulator", pos: "n.", zh: "模拟器" },
    ],
    examples: [
      { en: "I'm still working on the pipeline setup.", zh: "我还在配置流水线。" },
      { en: "She is working on fixing the bug.", zh: "她正在修复这个 bug。" },
    ],
  },
  {
    id: "check-whether-approved",
    zh: "我们需要确认该软件是否已获批准。",
    en: "We need to check whether the software is approved.",
    scene: "确认审批",
    pattern: "check whether + 陈述语序",
    chunks: [
      { text: "We", role: "subject", zh: "我们" },
      { text: "need to check", role: "predicate", zh: "需要确认" },
      { text: "whether the software is approved.", role: "object", zh: "该软件是否已获批准", label: "宾语从句" },
    ],
    grammar: [
      "whether 引导宾语从句，表示“是否”，从句用陈述语序：the software is approved。",
      "is approved 是一般现在时的被动语态，表示软件当前的审批状态。",
      "whether 和 if 都可以表示“是否”，但正式书面中 whether 更稳妥。",
    ],
    words: [
      { word: "whether", pos: "conj.", zh: "是否" },
      { word: "approve", pos: "v.", zh: "批准" },
    ],
    examples: [
      { en: "I'm not sure whether the fix is deployed.", zh: "我不确定修复是否已部署。" },
      { en: "Let's check whether the tests pass.", zh: "我们确认一下测试是否通过。" },
    ],
  },
  {
    id: "once-account-approved",
    zh: "账号获批后，我们会测试集成。",
    en: "Once the account is approved, we will test the integration.",
    scene: "说明前提",
    pattern: "Once + 一般现在时, we will ...",
    chunks: [
      { text: "Once the account is approved,", role: "adverbial", zh: "一旦账号获批", label: "时间状语从句" },
      { text: "we", role: "subject", zh: "我们" },
      { text: "will test", role: "predicate", zh: "会测试" },
      { text: "the integration.", role: "object", zh: "集成" },
    ],
    grammar: [
      "主将从现：时间状语从句用一般现在时 is approved 表示将来，主句用 will。",
      "Once 表示“一旦……就……”，强调条件满足后马上行动。",
      "is approved 是被动语态：账号是“被批准”的。",
    ],
    words: [
      { word: "once", pos: "conj.", zh: "一旦" },
      { word: "account", pos: "n.", zh: "账号" },
      { word: "integration", pos: "n.", zh: "集成" },
    ],
    examples: [
      { en: "Once we have the approval, we can move forward.", zh: "获批后，我们就可以继续推进。" },
      { en: "I'll let you know once it's ready.", zh: "准备好后我会通知你。" },
    ],
  },
  {
    id: "files-can-be-published",
    zh: "这些文件可以作为独立的包发布。",
    en: "The files can be published as separate packages.",
    scene: "说明方案",
    pattern: "can be + 过去分词",
    chunks: [
      { text: "The files", role: "subject", zh: "这些文件" },
      { text: "can be published", role: "predicate", zh: "可以被发布", label: "谓语（被动）" },
      { text: "as separate packages.", role: "adverbial", zh: "作为独立的包", label: "方式状语" },
    ],
    grammar: [
      "情态动词的被动语态：can + be + 过去分词。",
      "主语 files 是动作的承受者，所以用被动；中文常省略“被”字。",
      "as + 名词表示“作为”，separate 作定语修饰 packages。",
    ],
    words: [
      { word: "publish", pos: "v.", zh: "发布" },
      { word: "separate", pos: "adj.", zh: "独立的；单独的" },
      { word: "package", pos: "n.", zh: "包" },
    ],
    examples: [
      { en: "The report can be downloaded as a PDF.", zh: "报告可以以 PDF 形式下载。" },
      { en: "This step can be skipped.", zh: "这一步可以跳过。" },
    ],
  },
  {
    id: "simulator-embedded-in-page",
    zh: "嵌入页面的模拟器使用原生渲染。",
    en: "The simulator embedded in the page uses native rendering.",
    scene: "说明方案",
    pattern: "名词 + 过去分词短语（后置定语）",
    chunks: [
      { text: "The simulator", role: "subject", zh: "模拟器" },
      { text: "embedded in the page", role: "attributive", zh: "嵌入页面的", label: "后置定语（过去分词）" },
      { text: "uses", role: "predicate", zh: "使用" },
      { text: "native", role: "attributive", zh: "原生的" },
      { text: "rendering.", role: "object", zh: "渲染" },
    ],
    grammar: [
      "过去分词短语 embedded in the page 放在名词后作定语，相当于 which is embedded in the page。",
      "真正的谓语是 uses，主语 The simulator 是单数，所以加 s。",
      "先去掉修饰语 embedded in the page，就能看清主干：The simulator uses native rendering.",
    ],
    words: [
      { word: "embedded", pos: "adj./p.p.", zh: "嵌入的" },
      { word: "native", pos: "adj.", zh: "原生的" },
      { word: "rendering", pos: "n.", zh: "渲染" },
    ],
    examples: [
      { en: "The data stored in the cache expires after one hour.", zh: "缓存中的数据一小时后过期。" },
      { en: "The issues reported by QA are fixed.", zh: "QA 报告的问题已修复。" },
    ],
  },
  {
    id: "let-me-share-screen",
    zh: "我共享一下屏幕。",
    en: "Let me share my screen.",
    scene: "共享屏幕",
    pattern: "Let me + 动词原形",
    chunks: [
      { text: "Let", role: "predicate", zh: "让" },
      { text: "me", role: "object", zh: "我" },
      { text: "share my screen.", role: "complement", zh: "共享我的屏幕", label: "宾语补足语" },
    ],
    grammar: [
      "祈使句省略主语 you：Let（谓语）+ me（宾语）+ share ...（宾补）。",
      "let 后面的宾补用不带 to 的动词原形：let me share，不说 let me to share。",
      "Let me ... 是会议中引出下一步动作最常用的开头。",
    ],
    words: [
      { word: "share", pos: "v.", zh: "共享" },
      { word: "screen", pos: "n.", zh: "屏幕" },
    ],
    examples: [
      { en: "Let me walk you through the workflow.", zh: "让我带大家看一下整个流程。" },
      { en: "Let me check the current status.", zh: "我先查看一下当前状态。" },
    ],
  },
  {
    id: "take-a-look-at-proposal",
    zh: "能帮忙看看这个提案吗？",
    en: "Could you take a look at the proposal?",
    scene: "请求查看",
    pattern: "Could you + 动词原形？",
    chunks: [
      { text: "Could", role: "predicate", zh: "能", label: "情态动词" },
      { text: "you", role: "subject", zh: "你" },
      { text: "take a look at", role: "predicate", zh: "看一看" },
      { text: "the proposal?", role: "object", zh: "提案" },
    ],
    grammar: [
      "Could you ...? 是礼貌请求，比 Can you ...? 更客气。",
      "情态动词 could 提到主语前构成疑问，后面的动词用原形。",
      "take a look at 等于 look at，但语气更轻松自然。",
    ],
    words: [
      { word: "take a look at", pos: "phr.", zh: "看一看" },
      { word: "proposal", pos: "n.", zh: "提案；方案" },
    ],
    examples: [
      { en: "Could you review my PR when you have time?", zh: "你有空时能审一下我的 PR 吗？" },
      { en: "Could you share the link in the chat?", zh: "你能把链接发到聊天里吗？" },
    ],
  },
  {
    id: "task-blocked-by-approval",
    zh: "这个任务卡在审批流程上。",
    en: "This task is blocked by the approval process.",
    scene: "说明阻塞",
    pattern: "be blocked by + 名词",
    chunks: [
      { text: "This", role: "attributive", zh: "这个" },
      { text: "task", role: "subject", zh: "任务" },
      { text: "is blocked", role: "predicate", zh: "被阻塞", label: "谓语（被动）" },
      { text: "by the approval process.", role: "adverbial", zh: "被审批流程", label: "施动者状语" },
    ],
    grammar: [
      "被动语态 be + 过去分词：is blocked 表示任务“被卡住”。",
      "by 引出造成阻塞的原因或施动者。",
      "This 作定语（指示限定词）修饰 task。",
    ],
    words: [
      { word: "block", pos: "v.", zh: "阻塞；阻挡" },
      { word: "approval", pos: "n.", zh: "审批" },
    ],
    examples: [
      { en: "We are blocked by a missing permission.", zh: "我们因为缺少权限而被卡住。" },
      { en: "The release is blocked by two critical bugs.", zh: "发布被两个严重 bug 阻塞。" },
    ],
  },
  {
    id: "wonder-if-reuse-runner",
    zh: "我在想，我们能不能复用现有的 runner。",
    en: "I wonder if we can reuse the existing runner.",
    scene: "提出建议",
    pattern: "I wonder if + 陈述语序",
    chunks: [
      { text: "I", role: "subject", zh: "我" },
      { text: "wonder", role: "predicate", zh: "想知道" },
      { text: "if we can reuse the existing runner.", role: "object", zh: "我们能否复用现有的 runner", label: "宾语从句" },
    ],
    grammar: [
      "I wonder if ... 是委婉提建议的常用说法，比 Can we ...? 更柔和。",
      "if 在这里表示“是否”，引导宾语从句，从句用陈述语序 we can reuse。",
      "existing 是现在分词作定语，表示“现有的”。",
    ],
    words: [
      { word: "wonder", pos: "v.", zh: "想知道" },
      { word: "existing", pos: "adj.", zh: "现有的" },
    ],
    examples: [
      { en: "I wonder if we should delay the release.", zh: "我在想我们是否应该推迟发布。" },
      { en: "I wonder if you could help me with this.", zh: "不知道你能不能帮我看下这个。" },
    ],
  },
  {
    id: "check-with-team-get-back",
    zh: "我会找团队确认，再回复你。",
    en: "I'll check with the team and get back to you.",
    scene: "稍后回复",
    pattern: "I'll check with ... and get back to you.",
    chunks: [
      { text: "I'll", role: "subject", zh: "我会", label: "主语 + will" },
      { text: "check", role: "predicate", zh: "确认" },
      { text: "with the team", role: "adverbial", zh: "和团队" },
      { text: "and", role: "connector", zh: "然后" },
      { text: "get back to", role: "predicate", zh: "回复" },
      { text: "you.", role: "object", zh: "你" },
    ],
    grammar: [
      "and 连接两个并列谓语 check 和 get back to，共用主语 I 和助动词 will。",
      "check with + 人：向某人确认；get back to + 人：稍后回复某人。",
      "get back to someone（回复某人）与 go back to something（回到话题）不同。",
    ],
    words: [
      { word: "check with", pos: "phr.", zh: "向……确认" },
      { word: "get back to", pos: "phr.", zh: "回复（某人）" },
    ],
    examples: [
      { en: "Let me check and get back to you.", zh: "我确认一下再回复你。" },
      { en: "I'll get back to you by Friday.", zh: "我周五前回复你。" },
    ],
  },
  {
    id: "main-concern-is-how",
    zh: "我主要担心的是，这个改动会如何影响现有使用方。",
    en: "My main concern is how this change will affect existing consumers.",
    scene: "表达顾虑",
    pattern: "My main concern is + 表语从句",
    chunks: [
      { text: "My main", role: "attributive", zh: "我主要的" },
      { text: "concern", role: "subject", zh: "担心" },
      { text: "is", role: "predicate", zh: "是", label: "系动词" },
      { text: "how this change will affect existing consumers.", role: "predicative", zh: "这个改动会如何影响现有使用方", label: "表语从句" },
    ],
    grammar: [
      "主系表结构，表语是 how 引导的从句，叫表语从句。",
      "从句用陈述语序：how this change will affect ...。",
      "affect 是动词“影响”，effect 通常是名词“效果”。",
    ],
    words: [
      { word: "concern", pos: "n.", zh: "担心；顾虑" },
      { word: "affect", pos: "v.", zh: "影响" },
      { word: "consumer", pos: "n.", zh: "使用方" },
    ],
    examples: [
      { en: "My concern is that we don't have enough time.", zh: "我担心的是我们时间不够。" },
      { en: "The question is whether we can deliver it this week.", zh: "问题是我们这周能否交付。" },
    ],
  },
  {
    id: "as-long-as-guidelines",
    zh: "只要遵循现有指南，我认为这个方案就没问题。",
    en: "As long as we follow the existing guidelines, the proposal looks good to me.",
    scene: "有条件认可",
    pattern: "As long as ..., ... looks good to me.",
    chunks: [
      { text: "As long as we follow the existing guidelines,", role: "adverbial", zh: "只要我们遵循现有指南", label: "条件状语从句" },
      { text: "the proposal", role: "subject", zh: "这个方案" },
      { text: "looks", role: "predicate", zh: "看起来", label: "系动词" },
      { text: "good", role: "predicative", zh: "不错" },
      { text: "to me.", role: "adverbial", zh: "对我来说" },
    ],
    grammar: [
      "As long as 引导条件状语从句，表示“只要”。",
      "look 是系动词，后接形容词 good 作表语，不能用副词 well。",
      "to me 表示“在我看来”，让评价更主观、更礼貌。",
    ],
    words: [
      { word: "as long as", pos: "conj.", zh: "只要" },
      { word: "guideline", pos: "n.", zh: "指南；准则" },
      { word: "proposal", pos: "n.", zh: "方案；提案" },
    ],
    examples: [
      { en: "The rest looks good to me.", zh: "其他部分我看没问题。" },
      { en: "As long as the tests pass, we can merge it.", zh: "只要测试通过，我们就可以合并。" },
    ],
  },
  {
    id: "get-input-before-decision",
    zh: "我们先听听 Web 团队的意见，再做决定。",
    en: "Let's get input from the web team before making a decision.",
    scene: "征求团队意见",
    pattern: "Let's ... before + 动名词",
    chunks: [
      { text: "Let's", role: "predicate", zh: "让我们", label: "谓语 + 宾语（let us）" },
      { text: "get input", role: "complement", zh: "获取意见", label: "宾语补足语" },
      { text: "from the web team", role: "adverbial", zh: "从 Web 团队" },
      { text: "before making a decision.", role: "adverbial", zh: "在做决定之前", label: "时间状语" },
    ],
    grammar: [
      "before 在这里是介词，后面接动名词 making，不用 to make。",
      "主句和 before 短语的主语相同（we），所以可以省略成 before making。",
      "make a decision 是固定搭配，不说 do a decision。",
    ],
    words: [
      { word: "input", pos: "n.", zh: "意见" },
      { word: "make a decision", pos: "phr.", zh: "做决定" },
    ],
    examples: [
      { en: "Please read the doc before joining the meeting.", zh: "参会前请先看文档。" },
      { en: "Let's get feedback from QA first.", zh: "我们先听听 QA 的反馈。" },
    ],
  },
  {
    id: "thats-all-from-my-side",
    zh: "我这边就这些。",
    en: "That's all from my side.",
    scene: "结束汇报",
    pattern: "That's all from my side.",
    chunks: [
      { text: "That's", role: "subject", zh: "这（就是）", label: "主语 + 系动词 is" },
      { text: "all", role: "predicative", zh: "全部" },
      { text: "from my side.", role: "adverbial", zh: "我这边" },
    ],
    grammar: [
      "That's = That is，主系表结构：That（主语）+ is（系动词）+ all（表语）。",
      "from my side 是状语，表示“从我这方面来说”。",
      "也可以说 That's it from me. / That's all for today.",
    ],
    words: [
      { word: "side", pos: "n.", zh: "方面；一方" },
    ],
    examples: [
      { en: "That's all for today.", zh: "今天就到这里。" },
      { en: "Nothing else from my side.", zh: "我这边没有别的了。" },
    ],
  },
  {
    id: "consider-reusing-resources",
    zh: "我们可以考虑复用现有资源，作为短期解决方案。",
    en: "We can consider reusing the existing resources as a short-term solution.",
    scene: "临时方案",
    pattern: "consider + 动名词",
    chunks: [
      { text: "We", role: "subject", zh: "我们" },
      { text: "can consider", role: "predicate", zh: "可以考虑" },
      { text: "reusing the existing resources", role: "object", zh: "复用现有资源", label: "宾语（动名词短语）" },
      { text: "as a short-term solution.", role: "adverbial", zh: "作为短期解决方案" },
    ],
    grammar: [
      "consider 后接动名词：consider reusing，不说 consider to reuse。",
      "short-term 是连字符复合形容词，作定语修饰 solution。",
      "as + 名词表示“作为”，在句中作状语。",
    ],
    words: [
      { word: "consider", pos: "v.", zh: "考虑" },
      { word: "resource", pos: "n.", zh: "资源" },
      { word: "short-term", pos: "adj.", zh: "短期的" },
    ],
    examples: [
      { en: "We should consider adding more tests.", zh: "我们应该考虑增加更多测试。" },
      { en: "This is only a temporary workaround.", zh: "这只是一个临时的绕行方案。" },
    ],
  },
  {
    id: "it-means-that-ready",
    zh: "这意味着该故事已准备好进入测试。",
    en: "It means that the story is ready for testing.",
    scene: "解释含义",
    pattern: "It means that + 完整从句",
    chunks: [
      { text: "It", role: "subject", zh: "这" },
      { text: "means", role: "predicate", zh: "意味着" },
      { text: "that the story is ready for testing.", role: "object", zh: "该故事已准备好进入测试", label: "宾语从句" },
    ],
    grammar: [
      "that 引导宾语从句，后面接完整的句子：the story is ready ...。",
      "It 是第三人称单数，所以谓语用 means。",
      "be ready for + 名词/动名词：为……做好准备。",
    ],
    words: [
      { word: "mean", pos: "v.", zh: "意味着" },
      { word: "ready", pos: "adj.", zh: "准备好的" },
    ],
    examples: [
      { en: "Does that mean we need another review?", zh: "这是否意味着我们需要再评审一次？" },
      { en: "The build is ready for release.", zh: "构建已经可以发布了。" },
    ],
  },
  {
    id: "continue-reviewing-tickets",
    zh: "我们明天会继续评审剩余工单。",
    en: "We will continue reviewing the remaining tickets tomorrow.",
    scene: "安排计划",
    pattern: "continue + 动名词",
    chunks: [
      { text: "We", role: "subject", zh: "我们" },
      { text: "will continue", role: "predicate", zh: "会继续" },
      { text: "reviewing the remaining tickets", role: "object", zh: "评审剩余工单", label: "宾语（动名词短语）" },
      { text: "tomorrow.", role: "adverbial", zh: "明天", label: "时间状语" },
    ],
    grammar: [
      "continue 后既可接动名词也可接不定式：continue reviewing / continue to review。",
      "remaining 是现在分词作定语，表示“剩余的”。",
      "时间状语 tomorrow 通常放在句末。",
    ],
    words: [
      { word: "continue", pos: "v.", zh: "继续" },
      { word: "review", pos: "v.", zh: "评审；审查" },
      { word: "remaining", pos: "adj.", zh: "剩余的" },
    ],
    examples: [
      { en: "Let's continue the discussion tomorrow.", zh: "我们明天继续讨论。" },
      { en: "I'll finish the remaining work this afternoon.", zh: "我今天下午完成剩下的工作。" },
    ],
  },
  {
    id: "good-time-now",
    zh: "现在方便吗？",
    en: "Is now a good time?",
    scene: "打开话题",
    pattern: "Is now a good time to ...?",
    chunks: [
      { text: "Is", role: "predicate", zh: "是吗", label: "系动词" },
      { text: "now", role: "subject", zh: "现在" },
      { text: "a good time?", role: "predicative", zh: "合适的时间" },
    ],
    grammar: ["还原成陈述句是 Now is a good time. 提问时把 is 放到 now 前面。", "想说明要做什么，在 time 后加 to 和动词原形。"],
    words: [{ word: "a good time", pos: "n. phr.", zh: "合适的时机" }],
    examples: [
      { en: "Is now a good time to talk?", zh: "现在方便聊聊吗？" },
      { en: "When would be a good time to call?", zh: "什么时候打电话方便？" },
    ],
  },
  {
    id: "shall-we-start",
    zh: "我们开始吧，好吗？",
    en: "Shall we get started?",
    scene: "会议开场",
    pattern: "Shall we + 动词原形？",
    chunks: [
      { text: "Shall", role: "predicate", zh: "要不要", label: "情态动词" },
      { text: "we", role: "subject", zh: "我们" },
      { text: "get started?", role: "predicate", zh: "开始" },
    ],
    grammar: ["Shall we ...? 邀请大家一起行动，不是在问将来会发生什么。", "把 get started 当作一个整体来记，意思是“开始行动”。"],
    words: [{ word: "get started", pos: "phr.", zh: "开始动手" }],
    examples: [
      { en: "Shall we begin with the demo?", zh: "我们先从演示开始好吗？" },
      { en: "Let's get started.", zh: "我们开始吧。" },
    ],
  },
  {
    id: "hear-me-clearly",
    zh: "你能听清我说话吗？",
    en: "Can you hear me clearly?",
    scene: "线上会议",
    pattern: "Can you hear + 宾语 + clearly?",
    chunks: [
      { text: "Can", role: "predicate", zh: "能", label: "情态动词" },
      { text: "you", role: "subject", zh: "你" },
      { text: "hear", role: "predicate", zh: "听到" },
      { text: "me", role: "object", zh: "我" },
      { text: "clearly?", role: "adverbial", zh: "清楚地" },
    ],
    grammar: ["hear 表示听到，listen to 强调主动去听。检查音频时用 hear。", "clearly 修饰 hear，放在宾语 me 后面。"],
    words: [{ word: "hear", pos: "v.", zh: "听见" }, { word: "clearly", pos: "adv.", zh: "清楚地" }],
    examples: [
      { en: "Can everyone hear me?", zh: "大家都能听见我吗？" },
      { en: "I can hear you clearly now.", zh: "我现在能听清你说话了。" },
    ],
  },
  {
    id: "think-on-mute",
    zh: "我觉得你的麦克风静音了。",
    en: "I think you're on mute.",
    scene: "线上会议",
    pattern: "I think + 主语 + be on mute",
    chunks: [
      { text: "I", role: "subject", zh: "我" },
      { text: "think", role: "predicate", zh: "觉得" },
      { text: "you're on mute.", role: "object", zh: "你静音了", label: "宾语从句" },
    ],
    grammar: ["think 后省略了 that。加上 I think 比直接指出对方静音更委婉。", "you're 是 you are 的缩写，on mute 作表语，描述麦克风的状态。"],
    words: [{ word: "on mute", pos: "phr.", zh: "处于静音状态" }],
    examples: [
      { en: "Am I on mute?", zh: "我静音了吗？" },
      { en: "Sorry, I was on mute.", zh: "抱歉，我刚才静音了。" },
    ],
  },
  {
    id: "audio-cutting-out",
    zh: "你的声音断断续续的。",
    en: "Your audio is cutting out.",
    scene: "线上会议",
    pattern: "主语 + be cutting out",
    chunks: [
      { text: "Your", role: "attributive", zh: "你的" },
      { text: "audio", role: "subject", zh: "声音" },
      { text: "is cutting out.", role: "predicate", zh: "正断断续续地中断" },
    ],
    grammar: ["cut out 在这里表示声音突然中断，不需要宾语。", "用现在进行时描述通话中正在反复出现的现象。cut 加 -ing 时双写 t。"],
    words: [{ word: "audio", pos: "n.", zh: "音频" }, { word: "cut out", pos: "phr. v.", zh: "突然中断" }],
    examples: [
      { en: "Your microphone keeps cutting out.", zh: "你的麦克风总是断音。" },
      { en: "The audio cut out for a second.", zh: "声音刚才断了一秒。" },
    ],
  },
  {
    id: "see-my-screen",
    zh: "能看到我的屏幕吗？",
    en: "Can you see my screen?",
    scene: "共享屏幕",
    pattern: "Can you see + 名词短语？",
    chunks: [
      { text: "Can", role: "predicate", zh: "能", label: "情态动词" },
      { text: "you", role: "subject", zh: "你" },
      { text: "see", role: "predicate", zh: "看到" },
      { text: "my screen?", role: "object", zh: "我的屏幕" },
    ],
    grammar: ["询问对方能否看到画面，用 see；请对方主动看某处，用 look at。", "my 限定 screen，不再加 the。"],
    words: [{ word: "screen", pos: "n.", zh: "屏幕" }],
    examples: [
      { en: "Can you see the slides?", zh: "你能看到幻灯片吗？" },
      { en: "I can only see your desktop.", zh: "我只能看到你的桌面。" },
    ],
  },
  {
    id: "repeat-last-part",
    zh: "能再说一遍最后那部分吗？",
    en: "Could you repeat the last part?",
    scene: "没听清",
    pattern: "Could you repeat + 内容？",
    chunks: [
      { text: "Could", role: "predicate", zh: "能否", label: "情态动词" },
      { text: "you", role: "subject", zh: "你" },
      { text: "repeat", role: "predicate", zh: "重复" },
      { text: "the last part?", role: "object", zh: "最后那部分" },
    ],
    grammar: ["Could you ...? 是礼貌的请求，不表示过去。", "repeat 本身就有“再说一遍”的意思，通常不用再加 again。"],
    words: [{ word: "repeat", pos: "v.", zh: "重复" }, { word: "last", pos: "adj.", zh: "最后的" }],
    examples: [
      { en: "Could you repeat the question?", zh: "能重复一下问题吗？" },
      { en: "I missed the last part.", zh: "最后那部分我没听到。" },
    ],
  },
  {
    id: "say-it-another-way",
    zh: "你能换个说法吗？",
    en: "Could you say it another way?",
    scene: "没听懂",
    pattern: "say something another way",
    chunks: [
      { text: "Could", role: "predicate", zh: "能否", label: "情态动词" },
      { text: "you", role: "subject", zh: "你" },
      { text: "say", role: "predicate", zh: "说" },
      { text: "it", role: "object", zh: "刚才的内容" },
      { text: "another way?", role: "adverbial", zh: "换一种方式" },
    ],
    grammar: ["another way 是方式状语，说明怎么说。another 后接单数名词 way。", "没听清可请对方 repeat；听见了但没理解，可以请对方换个说法。"],
    words: [{ word: "another", pos: "det.", zh: "另一种" }, { word: "way", pos: "n.", zh: "方式" }],
    examples: [
      { en: "Let me put it another way.", zh: "我换个说法。" },
      { en: "Could you explain it in simpler terms?", zh: "能用更简单的话解释吗？" },
    ],
  },
  {
    id: "give-me-example",
    zh: "能给我举个例子吗？",
    en: "Could you give me an example?",
    scene: "请求举例",
    pattern: "give + 人 + 物",
    chunks: [
      { text: "Could", role: "predicate", zh: "能否", label: "情态动词" },
      { text: "you", role: "subject", zh: "你" },
      { text: "give", role: "predicate", zh: "给" },
      { text: "me", role: "object", zh: "我", label: "间接宾语" },
      { text: "an example?", role: "object", zh: "一个例子", label: "直接宾语" },
    ],
    grammar: ["give 后接两个宾语：me 是接收者，an example 是给出的内容。", "example 以元音音素开头，所以用 an。"],
    words: [{ word: "example", pos: "n.", zh: "例子" }],
    examples: [
      { en: "Could you give us a quick overview?", zh: "能给我们简单介绍一下吗？" },
      { en: "Let me give you an example.", zh: "我给你举个例子。" },
    ],
  },
  {
    id: "put-in-chat",
    zh: "能把刚才说的发到聊天框里吗？",
    en: "Could you put that in the chat?",
    scene: "线上会议",
    pattern: "put + 内容 + in the chat",
    chunks: [
      { text: "Could", role: "predicate", zh: "能否", label: "情态动词" },
      { text: "you", role: "subject", zh: "你" },
      { text: "put", role: "predicate", zh: "放" },
      { text: "that", role: "object", zh: "刚才说的内容" },
      { text: "in the chat?", role: "adverbial", zh: "到聊天框里", label: "地点状语" },
    ],
    grammar: ["that 是指示代词，指刚才提到的链接、名字或其他信息。", "put 后要交代放什么、放到哪里。这里用 in the chat 指会议聊天区。"],
    words: [{ word: "chat", pos: "n.", zh: "聊天区" }],
    examples: [
      { en: "I'll put the link in the chat.", zh: "我把链接发到聊天框里。" },
      { en: "Could you paste the error message here?", zh: "能把报错信息贴到这里吗？" },
    ],
  },
  {
    id: "ask-quick-question",
    zh: "我能问个简短的问题吗？",
    en: "Can I ask a quick question?",
    scene: "插话提问",
    pattern: "Can I + 动词原形？",
    chunks: [
      { text: "Can", role: "predicate", zh: "可以吗", label: "情态动词" },
      { text: "I", role: "subject", zh: "我" },
      { text: "ask", role: "predicate", zh: "问" },
      { text: "a quick question?", role: "object", zh: "一个简短的问题" },
    ],
    grammar: ["Can I ...? 在这里用于征求许可。", "quick 修饰 question，暗示不会占用大家太多时间。"],
    words: [{ word: "quick", pos: "adj.", zh: "简短的" }, { word: "ask", pos: "v.", zh: "询问" }],
    examples: [
      { en: "Can I add one more thing?", zh: "我能再补充一点吗？" },
      { en: "I have a quick question about the deadline.", zh: "关于截止时间，我有个小问题。" },
    ],
  },
  {
    id: "trying-to-achieve",
    zh: "我们想达成什么目标？",
    en: "What are we trying to achieve?",
    scene: "明确目标",
    pattern: "What are we trying to + 动词原形？",
    chunks: [
      { text: "What", role: "object", zh: "什么目标", label: "前置宾语" },
      { text: "are", role: "predicate", zh: "正在", label: "助动词" },
      { text: "we", role: "subject", zh: "我们" },
      { text: "trying to achieve?", role: "predicate", zh: "努力达成" },
    ],
    grammar: ["从 We are trying to achieve something. 出发，把 something 换成 what 并移到句首，再把 are 移到 we 前。", "try to do 是努力做某事，try doing 则是试试某种做法。"],
    words: [{ word: "achieve", pos: "v.", zh: "实现；达成" }],
    examples: [
      { en: "What are we trying to fix?", zh: "我们想解决什么问题？" },
      { en: "We're trying to reduce the wait time.", zh: "我们在努力缩短等待时间。" },
    ],
  },
  {
    id: "current-scope",
    zh: "这属于当前的工作范围吗？",
    en: "Is this part of the current scope?",
    scene: "确认范围",
    pattern: "Is this part of ...?",
    chunks: [
      { text: "Is", role: "predicate", zh: "是吗", label: "系动词" },
      { text: "this", role: "subject", zh: "这" },
      { text: "part of the current scope?", role: "predicative", zh: "当前范围的一部分" },
    ],
    grammar: ["part of 表示“属于……的一部分”。这里的 this 单独作主语，不是修饰 part。", "current 是形容词，修饰 scope，限定为当前阶段。"],
    words: [{ word: "current", pos: "adj.", zh: "当前的" }, { word: "scope", pos: "n.", zh: "工作范围" }],
    examples: [
      { en: "Is testing part of this task?", zh: "这个任务包含测试吗？" },
      { en: "That's outside the current scope.", zh: "那超出了当前范围。" },
    ],
  },
  {
    id: "waiting-for-approval",
    zh: "我们正在等审批。",
    en: "We're waiting for approval.",
    scene: "进度汇报",
    pattern: "be waiting for + 人或事物",
    chunks: [
      { text: "We're", role: "subject", zh: "我们正在", label: "主语 + 助动词 are" },
      { text: "waiting for", role: "predicate", zh: "等候" },
      { text: "approval.", role: "object", zh: "审批", label: "介词宾语" },
    ],
    grammar: ["We're 是 We are 的缩写，are waiting 表示等待仍在持续。", "wait 后接等待的对象时要加 for，不说 wait approval。"],
    words: [{ word: "approval", pos: "n.", zh: "批准；审批" }],
    examples: [
      { en: "We're waiting for feedback.", zh: "我们在等反馈。" },
      { en: "I'm waiting for the tests to finish.", zh: "我在等测试跑完。" },
    ],
  },
  {
    id: "approve-this-request",
    zh: "谁能批准这个申请？",
    en: "Who can approve this request?",
    scene: "确认审批",
    pattern: "Who can + 动词原形 + 宾语？",
    chunks: [
      { text: "Who", role: "subject", zh: "谁" },
      { text: "can approve", role: "predicate", zh: "能批准" },
      { text: "this request?", role: "object", zh: "这个申请" },
    ],
    grammar: ["Who 本身就是主语，后面直接接 can approve，不需要再加一个主语。", "approve 是动词“批准”，对应的名词是 approval。"],
    words: [{ word: "approve", pos: "v.", zh: "批准" }, { word: "request", pos: "n.", zh: "申请；请求" }],
    examples: [
      { en: "Who can grant access?", zh: "谁能授权？" },
      { en: "Who approved the change?", zh: "谁批准了这项变更？" },
    ],
  },
  {
    id: "walk-through-steps",
    zh: "能带我一步步过一下操作流程吗？",
    en: "Could you walk me through the steps?",
    scene: "请教同事",
    pattern: "walk + 人 + through + 过程",
    chunks: [
      { text: "Could", role: "predicate", zh: "能否", label: "情态动词" },
      { text: "you", role: "subject", zh: "你" },
      { text: "walk", role: "predicate", zh: "带着讲解" },
      { text: "me", role: "object", zh: "我" },
      { text: "through the steps?", role: "adverbial", zh: "逐步走完整个流程" },
    ],
    grammar: ["walk someone through something 表示一步步给某人讲解，不是让对方真的走路。", "人放在 walk 和 through 之间，宾格用 me，不用 I。"],
    words: [{ word: "walk someone through", pos: "phr.", zh: "给某人逐步讲解" }, { word: "step", pos: "n.", zh: "步骤" }],
    examples: [
      { en: "I'll walk you through the setup.", zh: "我带你一步步完成配置。" },
      { en: "Could you walk us through the changes?", zh: "能给我们逐项讲讲这些改动吗？" },
    ],
  },
  {
    id: "review-by-thursday",
    zh: "你能最晚在周四审阅一下这个吗？",
    en: "Could you review this by Thursday?",
    scene: "请求评审",
    pattern: "Could you + 动词原形 + 宾语 + by 截止时间？",
    chunks: [
      { text: "Could", role: "predicate", zh: "能否", label: "情态动词" },
      { text: "you", role: "subject", zh: "你" },
      { text: "review", role: "predicate", zh: "审阅" },
      { text: "this", role: "object", zh: "这个" },
      { text: "by Thursday?", role: "adverbial", zh: "最晚在周四", label: "时间状语" },
    ],
    grammar: ["by Thursday 表示不晚于周四，包含周四；before Thursday 则要在周四之前。", "review 是及物动词，后面直接接要审阅的内容。"],
    words: [{ word: "review", pos: "v.", zh: "审阅" }, { word: "by", pos: "prep.", zh: "不晚于" }],
    examples: [
      { en: "Could you review my changes today?", zh: "你今天能审一下我的改动吗？" },
      { en: "I'll send it by noon.", zh: "我最晚中午发过去。" },
    ],
  },
  {
    id: "best-meeting-time",
    zh: "你什么时间最方便？",
    en: "What time works best for you?",
    scene: "预约时间",
    pattern: "What time works best for + 人？",
    chunks: [
      { text: "What time", role: "subject", zh: "什么时间" },
      { text: "works", role: "predicate", zh: "合适" },
      { text: "best", role: "adverbial", zh: "最" },
      { text: "for you?", role: "adverbial", zh: "对你来说" },
    ],
    grammar: ["What time 在这里作主语，按单数处理，所以用 works。", "work 在约时间时表示“合适、可行”。best 是副词 well 的最高级。"],
    words: [{ word: "work", pos: "v.", zh: "合适；行得通" }, { word: "best", pos: "adv.", zh: "最合适地" }],
    examples: [
      { en: "Does Friday work for you?", zh: "周五你方便吗？" },
      { en: "Mornings work best for me.", zh: "我上午最方便。" },
    ],
  },
  {
    id: "move-deadline-monday",
    zh: "我们能把截止日期改到周一吗？",
    en: "Could we move the deadline to Monday?",
    scene: "调整时间",
    pattern: "move + 事项 + to + 新时间",
    chunks: [
      { text: "Could", role: "predicate", zh: "能否", label: "情态动词" },
      { text: "we", role: "subject", zh: "我们" },
      { text: "move", role: "predicate", zh: "调整" },
      { text: "the deadline", role: "object", zh: "截止日期" },
      { text: "to Monday?", role: "adverbial", zh: "到周一" },
    ],
    grammar: ["move ... to ... 只说明改到哪一天，本身不表示提前还是推迟。", "要交代原时间，可以用 from 原时间 to 新时间。"],
    words: [{ word: "deadline", pos: "n.", zh: "截止日期" }, { word: "move", pos: "v.", zh: "改期" }],
    examples: [
      { en: "Could we move the meeting to Friday?", zh: "我们能把会议改到周五吗？" },
      { en: "We moved the demo from Monday to Tuesday.", zh: "我们把演示从周一改到了周二。" },
    ],
  },
  {
    id: "talk-after-meeting",
    zh: "我们会后能聊一下吗？",
    en: "Can we talk after the meeting?",
    scene: "会后跟进",
    pattern: "Can we + 动词原形 + after + 名词？",
    chunks: [
      { text: "Can", role: "predicate", zh: "可以吗", label: "情态动词" },
      { text: "we", role: "subject", zh: "我们" },
      { text: "talk", role: "predicate", zh: "聊聊" },
      { text: "after the meeting?", role: "adverbial", zh: "会后", label: "时间状语" },
    ],
    grammar: ["after 在这里是介词，后面接名词短语 the meeting。", "说明聊天的话题时用 talk about，说明和谁聊时用 talk to 或 talk with。"],
    words: [{ word: "after", pos: "prep.", zh: "在……之后" }, { word: "talk", pos: "v.", zh: "交谈" }],
    examples: [
      { en: "Can we talk about this later?", zh: "我们稍后再聊这件事好吗？" },
      { en: "I'll call you after lunch.", zh: "午饭后我给你打电话。" },
    ],
  },
];

/**
 * All practice sentences, selected from the course Markdown files.
 * They are practice sentences, not verbatim quotes or confirmed project decisions.
 */
export const practiceSentences: PracticeSentence[] = [
  ...curatedSentences.map((sentence) => ({ ...sentence, topic: sceneTopics[sentence.scene] })),
  ...practiceLibrary.flatMap((group) => group.entries.map((entry) => PracticeLibraryParser.parse(group.topic, entry))),
];
