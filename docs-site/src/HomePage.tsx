import {
  BookOpen,
  CalendarDays,
  ChevronRight,
  Languages,
  Layers3,
  LibraryBig,
  Presentation,
  Repeat2,
  Video,
} from "lucide-react";
import { LoginButton } from "./shared/LoginButton";
import { StudyPlanLink } from "./shared/StudyPlanLink";

interface SiteRoute {
  path: string;
  name: string;
  description: string;
  icon: typeof BookOpen;
}

const routes: SiteRoute[] = [
  {
    path: "docs-simple-grammar/?doc=dev-meeting-english%2FREADME.zh.md",
    name: "软件开发会议英语（最新）",
    description: "16 周学习计划、24 课语法和 7 个会议场景，先看懂字幕，再练开口汇报。",
    icon: BookOpen,
  },
  {
    path: "docs-simple-grammar/?doc=dev-meeting-english%2Fvocabulary%2FREADME.zh.md",
    name: "人教版教材索引与词汇复习",
    description: "按年级查阅三年级到初三的教材资源，复习常用词义和会议用法。",
    icon: LibraryBig,
  },
  {
    path: "demo-platform/",
    name: "Platform 演示稿",
    description: "产品介绍原始讲解稿与零基础语法解析。",
    icon: Presentation,
  },
  {
    path: "meeting-complete-vocabulary/",
    name: "会议完整词汇",
    description: "完整会议词汇、词性、出现次数、中文释义与双语例句。",
    icon: LibraryBig,
  },
  {
    path: "meeting-english-phrases/",
    name: "会议高频英文表达",
    description: "会议常用短语、表达次数、实用句型与汇报练习。",
    icon: Languages,
  },
  {
    path: "meeting-frequent-words/",
    name: "会议高频词汇",
    description: "软件项目与 Ticket 讲解中的常用词汇、含义与场景例句。",
    icon: BookOpen,
  },
  {
    path: "docs-simple-grammar/",
    name: "英语学习文档",
    description: "浏览语法、发音、日常沟通和软件职场英语课程。",
    icon: LibraryBig,
  },
  {
    path: "preposition/",
    name: "软件职场英语介词",
    description: "通过会议、Demo、Bug 和代码评审场景掌握常用介词。",
    icon: Languages,
  },
  {
    path: "number/",
    name: "数字、日期与时间",
    description: "练习数字、年份、月份、日期和工作中的时间表达。",
    icon: CalendarDays,
  },
  {
    path: "words/",
    name: "我的单词本",
    description: "记录单词、读音、释义和例句，并进行发音练习。",
    icon: BookOpen,
  },
  {
    path: "sentences/",
    name: "我的句子本",
    description: "手动记录常用句型、英文例句和中文意思，积累自己的表达方式。",
    icon: Languages,
  },
  {
    path: "practice/",
    name: "句子练习",
    description: "看中文写英文，拆解主谓宾定状补，按遗忘曲线安排复习。",
    icon: Repeat2,
  },
  {
    path: "videos/",
    name: "语法讲解视频",
    description: "6 节时态讲解视频，支持章节跳转和配合对应文档复习。",
    icon: Video,
  },
  {
    path: "anki/",
    name: "Anki 句子训练",
    description: "使用卡片、听力和跟读训练软件工作场景中的完整表达。",
    icon: Layers3,
  },
];

/**
 * Displays every public learning route from the site root.
 *
 * @returns A navigable list of learning tools and courses.
 */
export function HomePage() {
  const siteBasePath = import.meta.env.VITE_SITE_BASE_PATH ?? "/";

  return (
    <div className="home-shell">
      <header className="home-header">
        <div className="home-brand"><BookOpen size={19} /> 英语学习</div>
        <div className="home-header-actions"><StudyPlanLink /><LoginButton /></div>
      </header>
      <main className="home-main">
        <div className="home-intro">
          <h1>选择学习内容</h1>
          <p>课程、练习和个人学习工具都在这里。</p>
        </div>
        <nav className="home-route-list" aria-label="学习页面">
          {routes.map((route, index) => {
            const Icon = route.icon;
            return (
              <a href={`${siteBasePath}${route.path}`} key={route.path}>
                <span className="home-route-number">{String(index + 1).padStart(2, "0")}</span>
                <span className="home-route-icon"><Icon size={21} /></span>
                <span className="home-route-copy">
                  <span className="home-route-name">{route.name}</span>
                  <span className="home-route-description">{route.description}</span>
                </span>
                <ChevronRight className="home-route-arrow" size={20} />
              </a>
            );
          })}
        </nav>
      </main>
    </div>
  );
}