import { useRef, useState } from "react";
import { ArrowLeft, BookOpen, PlayCircle } from "lucide-react";
import { LoginButton } from "./shared/LoginButton";
import { GrammarVideoCatalog, type GrammarVideo } from "./shared/grammar-videos";

const siteBasePath = import.meta.env.VITE_SITE_BASE_PATH ?? "/";
const appBaseUrl = import.meta.env.BASE_URL;

/**
 * Displays the grammar lesson videos with HTML5 `<video>` playback and chapter seeking.
 *
 * @returns The standalone `/videos/` page.
 */
export function VideosPage() {
  const initialId = new URLSearchParams(window.location.search).get("v");
  const [selectedId, setSelectedId] = useState<string>(() => GrammarVideoCatalog.find(initialId).id);
  const [activeChapter, setActiveChapter] = useState<number>(0);
  const videoRef = useRef<HTMLVideoElement | null>(null);

  const current: GrammarVideo = GrammarVideoCatalog.find(selectedId);
  const currentUrl = GrammarVideoCatalog.videoUrl(current.id, appBaseUrl);

  const selectVideo = (video: GrammarVideo) => {
    setSelectedId(video.id);
    setActiveChapter(0);
    const url = new URL(window.location.href);
    url.searchParams.set("v", video.id);
    window.history.replaceState({}, "", url.toString());
  };

  const seekTo = (seconds: number, index: number) => {
    setActiveChapter(index);
    const element = videoRef.current;
    if (!element) return;
    element.currentTime = seconds;
    void element.play().catch(() => undefined);
  };

  const onTimeUpdate = () => {
    const element = videoRef.current;
    if (!element) return;
    const currentSeconds = element.currentTime;
    let index = 0;
    for (let i = 0; i < current.chapters.length; i += 1) {
      if (currentSeconds >= current.chapters[i].seconds) index = i;
    }
    if (index !== activeChapter) setActiveChapter(index);
  };

  return (
    <div className="words-shell videos-shell">
      <header className="topbar words-topbar">
        <a className="icon-button" href={siteBasePath} aria-label="返回目录" title="返回目录">
          <ArrowLeft size={20} />
        </a>
        <a className="brand" href={siteBasePath}>
          <span className="brand-mark"><BookOpen size={19} /></span>
          <span>Learn <strong>English</strong></span>
        </a>
        <div className="topbar-actions">
          <LoginButton />
        </div>
      </header>

      <main className="words-main videos-main">
        <div className="words-heading">
          <div>
            <span className="words-kicker">GRAMMAR VIDEOS</span>
            <h1>语法讲解视频</h1>
            <div className="words-heading-meta">
              <p>共 {GrammarVideoCatalog.items.length} 节时态讲解视频，支持章节跳转和配合文档复习。</p>
            </div>
          </div>
          <a
            className="secondary-command"
            href={`${siteBasePath}docs-simple-grammar/?doc=${encodeURIComponent(current.docPath)}`}
          >
            <BookOpen size={16} /> 打开对应文档（{current.lessonLabel}）
          </a>
        </div>

        <div className="videos-layout">
          <section className="videos-player-panel">
            <video
              key={current.id}
              ref={videoRef}
              className="videos-player"
              controls
              playsInline
              preload="metadata"
              src={currentUrl}
              onTimeUpdate={onTimeUpdate}
            >
              你的浏览器不支持 video 标签播放，请
              <a href={currentUrl}>下载视频</a>。
            </video>
            <div className="videos-meta">
              <span className="practice-scene">{current.lessonLabel} · {current.sizeLabel}</span>
              <h2>{current.title}</h2>
              <p>{current.subtitle}</p>
            </div>

            <div className="videos-chapters" aria-label="章节">
              <h3>章节跳转</h3>
              <ol>
                {current.chapters.map((chapter, index) => (
                  <li key={chapter.title}>
                    <button
                      type="button"
                      className={index === activeChapter ? "is-active" : ""}
                      onClick={() => seekTo(chapter.seconds, index)}
                    >
                      <span className="videos-time">{GrammarVideoCatalog.formatTime(chapter.seconds)}</span>
                      <span>{chapter.title}</span>
                    </button>
                  </li>
                ))}
              </ol>
            </div>
          </section>

          <aside className="videos-sidebar" aria-label="视频列表">
            <h3>课程列表</h3>
            <ul>
              {GrammarVideoCatalog.items.map((video) => (
                <li key={video.id}>
                  <button
                    type="button"
                    className={video.id === current.id ? "is-active" : ""}
                    onClick={() => selectVideo(video)}
                  >
                    <PlayCircle size={18} />
                    <span>
                      <strong>{video.title}</strong>
                      <small>{video.lessonLabel} · {video.sizeLabel}</small>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </aside>
        </div>
      </main>
    </div>
  );
}
