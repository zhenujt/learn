import { StrictMode, type ReactElement } from "react";
import { createRoot } from "react-dom/client";
import "@toast-ui/editor/dist/toastui-editor.css";
import { App } from "./App";
import { HomePage } from "./HomePage";
import { NumberPage } from "./NumberPage";
import { PracticePage } from "./PracticePage";
import { VideosPage } from "./VideosPage";
import { SentencesPage } from "./SentencesPage";
import { WordsPage } from "./WordsPage";
import documents from "virtual:analysis-documents";
import "./styles.css";

const siteBasePath = import.meta.env.VITE_SITE_BASE_PATH ?? "/";
const prepositionDocumentPath = "zero-to-work-english/04-工作沟通B1/software-workplace-prepositions.zh.md";

function resolvePage(pathname: string): ReactElement {
  const requestedPath = new URL(window.location.href).searchParams.get("doc");
  if ((pathname === siteBasePath && requestedPath === null) || /\/list\/?$/.test(pathname)) return <HomePage />;
  if (/\/sentences\/?$/.test(pathname)) return <SentencesPage />;
  if (/\/practice\/?$/.test(pathname)) return <PracticePage />;
  if (/\/videos\/?$/.test(pathname)) return <VideosPage />;
  if (/\/words\/?$/.test(pathname)) return <WordsPage />;
  if (/\/number\/?$/.test(pathname)) return <NumberPage />;
  const defaults = new Map([
    ["adult-english", "adult-software-english-course/README.zh.md"],
    ["workplace-speaking", "workplace-spoken-english.zh.md"],
    // The 24-week plan page was retired; its bookmark opens the current study plan.
    ["plan", "dev-meeting-english/00-study-plan.zh.md"],
    ["demo-platform", "demo-platform.md"],
    ["meeting-complete-vocabulary", "meeting-complete-vocabulary.zh.md"],
    ["meeting-english-phrases", "meeting-english-phrases.zh.md"],
    ["meeting-frequent-words", "meeting-frequent-words.zh.md"],
    ["preposition", prepositionDocumentPath],
  ]);
  const defaultPath = defaults.get(pathname.split("/").filter(Boolean).pop() ?? "");
  const documentPath = requestedPath ?? defaultPath;
  if (documentPath !== undefined && !documents.some((document) => document.path === documentPath)) {
      return (
        <div className="home-shell">
          <main className="home-main">
            <h1>文档暂不可用</h1>
            <p role="status">当前站点未包含文档：{documentPath}</p>
            <a href={siteBasePath}>返回学习目录</a>
          </main>
        </div>
      );
  }
  return <App initialDocumentPath={defaultPath} />;
}

createRoot(document.getElementById("root")!).render(
  <StrictMode>{resolvePage(window.location.pathname)}</StrictMode>,
);
