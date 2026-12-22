/** One clickable chapter inside a grammar lesson video. */
export interface GrammarVideoChapter {
  title: string;
  /** Offset from the start of the video, in seconds. */
  seconds: number;
}

/** One grammar lesson video hosted under `docs-site/public/videos/`. */
export interface GrammarVideo {
  id: string;
  title: string;
  subtitle: string;
  /** Corresponding lesson document path relative to the repository root. */
  docPath: string;
  /** Short lesson label shown next to the title. */
  lessonLabel: string;
  sizeLabel: string;
  chapters: GrammarVideoChapter[];
}

/** Helpers for looking up and formatting grammar video metadata. */
export class GrammarVideoCatalog {
  /** All grammar videos published inside the site. */
  public static readonly items: GrammarVideo[] = [
    {
      id: "present-simple",
      title: "一般现在时：说事实、流程和习惯",
      subtitle: "它是一份“说明书”，不是现场直播",
      docPath: "dev-meeting-english/grammar/07-present-simple-and-continuous.zh.md",
      lessonLabel: "G07",
      sizeLabel: "29 MB",
      chapters: [
        { seconds: 0, title: "01 “我们周四发版”，英语怎么说？" },
        { seconds: 31, title: "02 核心：一般现在时是说明书" },
        { seconds: 82, title: "03 结构：原形、加 -s、do / does" },
        { seconds: 154, title: "04 五种用法（上）：事实 · 流程" },
        { seconds: 210, title: "05 五种用法（下）：观点 · 演示 · 时间表" },
        { seconds: 263, title: "06 三单 -s 的拼写与频率词的位置" },
        { seconds: 322, title: "07 和现在进行时怎么选" },
        { seconds: 371, title: "08 中国同事最常见的错误" },
        { seconds: 423, title: "09 站会练习：听问题，开口答" },
        { seconds: 497, title: "10 总结" },
      ],
    },
    {
      id: "present-continuous",
      title: "现在进行时：说正在做和这段时间在做",
      subtitle: "开着会，为什么还说 I'm working on it？",
      docPath: "dev-meeting-english/grammar/07-present-simple-and-continuous.zh.md",
      lessonLabel: "G07",
      sizeLabel: "28 MB",
      chapters: [
        { seconds: 0, title: "01 站会第一问：你在做什么？" },
        { seconds: 31, title: "02 核心：已经开始，还没结束" },
        { seconds: 85, title: "03 结构：am / is / are + 动词-ing" },
        { seconds: 138, title: "04 会议里的四种用法" },
        { seconds: 215, title: "05 -ing 怎么拼" },
        { seconds: 262, title: "06 站会高频短语" },
        { seconds: 298, title: "07 和一般现在时怎么选" },
        { seconds: 368, title: "08 中国学生最常见的错误" },
        { seconds: 412, title: "09 站会练习：听问题，开口答" },
        { seconds: 479, title: "10 总结" },
      ],
    },
    {
      id: "past-simple",
      title: "一般过去时：说过去发生的事",
      subtitle: "站会第一句：昨天你做了什么？",
      docPath: "dev-meeting-english/grammar/08-past-simple-and-present-perfect.zh.md",
      lessonLabel: "G08",
      sizeLabel: "28 MB",
      chapters: [
        { seconds: 0, title: "01 站会第一问：昨天做了什么？" },
        { seconds: 40, title: "02 核心：一张过去的照片" },
        { seconds: 98, title: "03 结构：肯定 · 否定 · 疑问" },
        { seconds: 162, title: "04 会议里的三种用法" },
        { seconds: 212, title: "05 过去式怎么变：规则与不规则" },
        { seconds: 288, title: "06 讲经过：first · then · after that" },
        { seconds: 331, title: "07 和现在完成时怎么选" },
        { seconds: 381, title: "08 中国学生最常见的错误" },
        { seconds: 423, title: "09 站会练习：听问题，开口答" },
        { seconds: 493, title: "10 总结" },
      ],
    },
    {
      id: "past-continuous",
      title: "过去进行时：那时正在做",
      subtitle: "复盘会上，说清“那一刻你在干嘛”",
      docPath: "dev-meeting-english/grammar/10-other-tenses.zh.md",
      lessonLabel: "G10",
      sizeLabel: "28 MB",
      chapters: [
        { seconds: 0, title: "01 告警响的时候，你在干嘛？" },
        { seconds: 37, title: "02 核心：按下暂停的录像" },
        { seconds: 96, title: "03 结构：was / were + 动词-ing" },
        { seconds: 162, title: "04 用法一：过去某个时刻正在做" },
        { seconds: 211, title: "05 用法二：背景 + 突发事件" },
        { seconds: 290, title: "06 用法三：委婉、礼貌" },
        { seconds: 374, title: "07 中国学生最常见的错误" },
        { seconds: 422, title: "08 复盘练习：听问题，开口答" },
        { seconds: 493, title: "09 总结" },
      ],
    },
    {
      id: "present-perfect",
      title: "现在完成时",
      subtitle: "说的其实是“现在”",
      docPath: "dev-meeting-english/grammar/08-past-simple-and-present-perfect.zh.md",
      lessonLabel: "G08",
      sizeLabel: "27 MB",
      chapters: [
        { seconds: 0, title: "01 两句“我做完了”，差在哪？" },
        { seconds: 32, title: "02 核心：站在现在，回头看" },
        { seconds: 82, title: "03 结构：have / has + 过去分词" },
        { seconds: 152, title: "04 三种用法：结果 · 经历 · 持续" },
        { seconds: 211, title: "05 信号词：already · yet · just" },
        { seconds: 253, title: "06 和一般过去时怎么选" },
        { seconds: 326, title: "07 疑问句、否定句与简短回答" },
        { seconds: 363, title: "08 中国学生最常见的错误" },
        { seconds: 412, title: "09 站会练习：听问题，开口答" },
        { seconds: 452, title: "10 总结" },
      ],
    },
    {
      id: "future-will-going-to",
      title: "将来表达：will 和 be going to",
      subtitle: "关键不是“将来”，而是“什么时候决定的”",
      docPath: "dev-meeting-english/grammar/09-future-will-going-to.zh.md",
      lessonLabel: "G09",
      sizeLabel: "29 MB",
      chapters: [
        { seconds: 0, title: "01 “谁来接这个 ticket？”" },
        { seconds: 29, title: "02 核心：这个将来是怎么定下来的" },
        { seconds: 89, title: "03 will：认领 · 承诺 · 预测 · 流程" },
        { seconds: 190, title: "04 be going to：早就打算好的事" },
        { seconds: 265, title: "05 will 还是 going to？" },
        { seconds: 316, title: "06 现在进行时：已经约好的事" },
        { seconds: 349, title: "07 主将从现：once / when / if" },
        { seconds: 410, title: "08 中国学生最常见的错误" },
        { seconds: 451, title: "09 站会练习：听问题，开口答" },
        { seconds: 508, title: "10 总结" },
      ],
    },
  ];

  /**
   * Formats a timestamp in seconds as `m:ss`.
   * @param seconds Non-negative seconds offset.
   * @returns Formatted chapter timestamp.
   */
  public static formatTime(seconds: number): string {
    const safe = Math.max(0, Math.floor(seconds));
    const minutes = Math.floor(safe / 60);
    const remain = safe % 60;
    return `${minutes}:${String(remain).padStart(2, "0")}`;
  }

  /**
   * Finds the video matching the given id, falling back to the first video.
   * @param id Optional video id from the URL query string.
   * @returns The selected grammar video.
   */
  public static find(id: string | null): GrammarVideo {
    return this.items.find((item) => item.id === id) ?? this.items[0];
  }

  /**
   * Builds the public MP4 URL relative to the Vite app base path.
   * @param id Video id.
   * @param baseUrl `import.meta.env.BASE_URL`.
   * @returns URL pointing to the video file.
   */
  public static videoUrl(id: string, baseUrl: string): string {
    const normalized = baseUrl.endsWith("/") ? baseUrl : `${baseUrl}/`;
    return `${normalized}videos/${id}.mp4`;
  }
}
