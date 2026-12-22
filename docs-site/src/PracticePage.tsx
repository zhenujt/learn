import { useCallback, useEffect, useMemo, useRef, useState, type KeyboardEvent } from "react";
import {
  ArrowLeft,
  BookOpen,
  Check,
  ChevronDown,
  Cloud,
  Eye,
  EyeOff,
  Lightbulb,
  LogIn,
  Play,
  RotateCcw,
  Search,
  Sparkles,
  Volume2,
  X,
} from "lucide-react";
import { AuthDialog } from "../../shared/auth/AuthDialog";
import { auth } from "../../shared/auth/auth-client";
import { pronunciation } from "./shared/pronunciation";
import {
  AnswerChecker,
  PracticeProgressStore,
  ReviewScheduler,
  type AnswerComparison,
  type ReviewRating,
  type ReviewRecord,
  type ReviewStatus,
} from "./shared/practice-review";
import {
  grammarRoleNames,
  practiceSentences,
  practiceSources,
  practiceTopics,
  type GrammarRole,
  type PracticeSentence,
} from "./shared/practice-sentences";
import { PracticeSyncClient } from "./shared/practice-sync";

const progressStore = new PracticeProgressStore();
const practiceSync = new PracticeSyncClient();
const newPerSession = 10;
const siteBasePath = import.meta.env.VITE_SITE_BASE_PATH ?? "/";
const sentencesById = new Map(practiceSentences.map((sentence) => [sentence.id, sentence]));

const speechErrorEvent = "practice-speech-error";

type ListFilter = "all" | ReviewStatus;

const statusNames: Record<ReviewStatus, string> = {
  new: "新句",
  due: "待复习",
  learning: "学习中",
  mastered: "已掌握",
};

const ratingOptions: { rating: ReviewRating; name: string }[] = [
  { rating: "again", name: "忘了" },
  { rating: "hard", name: "模糊" },
  { rating: "good", name: "记得" },
  { rating: "easy", name: "简单" },
];

const roleOrder: GrammarRole[] = ["subject", "predicate", "object", "attributive", "adverbial", "complement", "predicative", "connector"];

/** Draws the forgetting curve that the review schedule follows. */
class ForgettingCurve {
  /**
   * @param width Chart width.
   * @param height Chart height.
   * @returns An SVG path where memory decays and resets to full at each review.
   */
  public static path(width: number, height: number): { line: string; reviews: { x: number; label: string }[] } {
    const intervals = ReviewScheduler.intervals.slice(0, 6);
    const segment = width / (intervals.length + 1);
    const top = 6;
    const bottom = height - 4;
    const parts: string[] = [`M 0 ${top}`];
    const reviews: { x: number; label: string }[] = [];
    for (let index = 0; index <= intervals.length; index += 1) {
      const start = index * segment;
      // Each successful review flattens the next decay, as on the Ebbinghaus curve.
      const floor = top + (bottom - top) * (0.75 / (index + 1));
      parts.push(`C ${start + segment * 0.25} ${floor}, ${start + segment * 0.6} ${floor}, ${start + segment} ${floor}`);
      if (index < intervals.length) {
        parts.push(`L ${start + segment} ${top}`);
        reviews.push({ x: start + segment, label: ReviewScheduler.formatInterval(intervals[index]) });
      }
    }
    return { line: parts.join(" "), reviews };
  }
}

/** Plays a sentence or vocabulary item using the shared player. */
function speak(text: string, language: "en-US" | "zh-CN" = "en-US") {
  void pronunciation.play(text, { language }).catch((error: unknown) => {
    const message = error instanceof Error ? error.message : "无法播放语音";
    window.dispatchEvent(new CustomEvent<string>(speechErrorEvent, { detail: message }));
  });
}

/** Shows a short, non-blocking message when audio cannot be played. */
function SpeechNotice() {
  const [message, setMessage] = useState("");
  useEffect(() => {
    let timer: number | undefined;
    const show = (event: Event) => {
      setMessage((event as CustomEvent<string>).detail);
      window.clearTimeout(timer);
      timer = window.setTimeout(() => setMessage(""), 4000);
    };
    window.addEventListener(speechErrorEvent, show);
    return () => {
      window.removeEventListener(speechErrorEvent, show);
      window.clearTimeout(timer);
    };
  }, []);
  return message ? <p className="practice-notice" role="status">{message}</p> : null;
}

/** Shows the review schedule as a small forgetting-curve chart. */
function CurveChart() {
  const width = 560;
  const height = 70;
  const curve = useMemo(() => ForgettingCurve.path(width, height), []);
  return (
    <figure className="practice-curve" aria-label="艾宾浩斯复习节点">
      <svg viewBox={`0 0 ${width} ${height + 18}`} role="img" aria-hidden="true">
        <path d={curve.line} />
        {curve.reviews.map((review) => (
          <g key={review.x}>
            <circle cx={review.x} cy={6} r={3.5} />
            <text x={review.x} y={height + 14} textAnchor="middle">{review.label}</text>
          </g>
        ))}
      </svg>
      <figcaption>
        按遗忘曲线安排复习：10 分钟 → 1 → 2 → 4 → 7 → 15 → 30 → 60 天。记得就延长间隔，忘了就从头开始。
      </figcaption>
    </figure>
  );
}

/** Coloured chunk cards that label each part of the sentence. */
function ChunkCards({ sentence, hidden = false }: { sentence: PracticeSentence; hidden?: boolean }) {
  return (
    <div className="practice-chunks">
      {sentence.chunks.map((chunk, index) => (
        <div className={`practice-chunk role-${chunk.role}`} key={`${chunk.text}-${index}`}>
          <span className="practice-chunk-role">{chunk.label ?? grammarRoleNames[chunk.role]}</span>
          <strong>{hidden ? AnswerChecker.initials(chunk.text).replace(/[A-Za-z]/g, "_") : chunk.text}</strong>
          <span className="practice-chunk-zh">{chunk.zh}</span>
        </div>
      ))}
    </div>
  );
}

/** Grammar notes, vocabulary and related examples of one sentence. */
function SentenceAnalysis({ sentence }: { sentence: PracticeSentence }) {
  const roles = roleOrder.filter((role) => sentence.chunks.some((chunk) => chunk.role === role));
  return (
    <div className="practice-analysis">
      <section>
        <h3>句子成分</h3>
        <ChunkCards sentence={sentence} />
        <div className="practice-legend">
          {roles.map((role) => <span className={`role-${role}`} key={role}>{grammarRoleNames[role]}</span>)}
        </div>
      </section>
      <section>
        <h3>句型</h3>
        <p className="practice-pattern">{sentence.pattern}</p>
        <h3>语法讲解</h3>
        <ul className="practice-grammar">
          {sentence.grammar.map((note) => <li key={note}>{note}</li>)}
        </ul>
      </section>
      <section>
        <h3>单词</h3>
        <ul className="practice-words">
          {sentence.words.map((word) => (
            <li key={word.word}>
              <button className="word-audio" onClick={() => speak(word.word)} aria-label={`朗读 ${word.word}`}><Volume2 size={15} /></button>
              <strong>{word.word}</strong>
              <span className="practice-pos">{word.pos}</span>
              <span>{word.zh}</span>
            </li>
          ))}
        </ul>
      </section>
      <section>
        <h3>常用例句</h3>
        <ul className="practice-examples">
          {sentence.examples.map((example) => (
            <li key={example.en}>
              <button className="word-audio" onClick={() => speak(example.en)} aria-label={`朗读 ${example.en}`}><Volume2 size={15} /></button>
              <div><p>{example.en}</p><span>{example.zh}</span></div>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}

/** Word-by-word feedback; correct words are green, wrong or missing ones red. */
function WordFeedback({ words }: { words: AnswerComparison["typed"] }) {
  return (
    <p className="practice-feedback">
      {words.map((word, index) => <span className={`is-${word.status}`} key={`${word.text}-${index}`}>{word.text}</span>)}
    </p>
  );
}

interface PracticeCardProps {
  sentence: PracticeSentence;
  record?: ReviewRecord;
  progress: string;
  onRate: (rating: ReviewRating) => void;
}

/** One Chinese-to-English exercise: type, check, reveal the analysis, then rate recall. */
function PracticeCard({ sentence, record, progress, onRate }: PracticeCardProps) {
  const [mode, setMode] = useState<"sentence" | "chunks">(record ? "sentence" : "chunks");
  const [answer, setAnswer] = useState("");
  const [chunkAnswers, setChunkAnswers] = useState(() => sentence.chunks.map(() => ""));
  const [chunkCorrect, setChunkCorrect] = useState<boolean[]>();
  const [comparison, setComparison] = useState<AnswerComparison>();
  const [attempts, setAttempts] = useState(0);
  const [hints, setHints] = useState(0);
  const [revealed, setRevealed] = useState(false);
  const [finished, setFinished] = useState(false);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  const suggested = ReviewScheduler.suggest({
    correct: Boolean(comparison?.correct),
    attempts,
    hintsUsed: hints + (mode === "chunks" ? 1 : 0),
    revealed,
  });

  useEffect(() => {
    if (mode === "sentence") inputRef.current?.focus();
  }, [mode]);

  const finish = (typed: string, byReveal: boolean) => {
    setComparison(AnswerChecker.compare(sentence.en, typed));
    setRevealed(byReveal);
    setFinished(true);
    speak(sentence.en);
  };

  const check = () => {
    if (finished) return;
    if (mode === "sentence") {
      if (!answer.trim()) return;
      setAttempts((value) => value + 1);
      const result = AnswerChecker.compare(sentence.en, answer);
      setComparison(result);
      if (result.correct) finish(answer, false);
      return;
    }
    if (chunkAnswers.every((value) => !value.trim())) return;
    setAttempts((value) => value + 1);
    const results = sentence.chunks.map((chunk, index) => AnswerChecker.compare(chunk.text, chunkAnswers[index]).correct);
    setChunkCorrect(results);
    if (results.every(Boolean)) finish(chunkAnswers.join(" "), false);
  };

  const onKeyDown = (event: KeyboardEvent<HTMLElement>) => {
    if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
      event.preventDefault();
      event.stopPropagation();
      if (event.repeat) return;
      check();
    }
  };

  useEffect(() => {
    if (!finished) return;
    const handler = (event: globalThis.KeyboardEvent) => {
      if (event.defaultPrevented || event.repeat || event.isComposing || event.target !== document.body) return;
      const index = Number(event.key) - 1;
      if (index >= 0 && index < ratingOptions.length) onRate(ratingOptions[index].rating);
      else if (event.key === "Enter") onRate(suggested);
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [finished, onRate, suggested]);

  const wrongCount = comparison && !comparison.correct
    ? Math.max(comparison.typed.filter((word) => word.status !== "correct").length,
      comparison.expected.filter((word) => word.status === "missing").length)
    : 0;

  return (
    <article className="practice-card">
      <div className="practice-card-meta">
        <span className="practice-progress">{progress}</span>
        <span className="practice-scene">{sentence.scene}</span>
        <span className={`practice-status status-${ReviewScheduler.status(record)}`}>{statusNames[ReviewScheduler.status(record)]}</span>
      </div>

      <div className="practice-prompt">
        <span className="words-kicker">看中文，写英文</span>
        <h2>{sentence.zh}</h2>
        <button className="word-audio" onClick={() => speak(sentence.zh, "zh-CN")} aria-label="朗读中文"><Volume2 size={17} /></button>
      </div>

      {!finished && (
        <>
          <div className="practice-steps" role="tablist" aria-label="练习方式">
            <button role="tab" aria-selected={mode === "chunks"} className={mode === "chunks" ? "is-active" : ""} onClick={() => setMode("chunks")}>
              <span>01</span> 逐块拼写
            </button>
            <button role="tab" aria-selected={mode === "sentence"} className={mode === "sentence" ? "is-active" : ""} onClick={() => setMode("sentence")}>
              <span>02</span> 整句输出
            </button>
          </div>

          {mode === "chunks" ? (
            <div className="practice-chunk-inputs">
              {sentence.chunks.map((chunk, index) => (
                <label className={`practice-chunk role-${chunk.role}${chunkCorrect ? (chunkCorrect[index] ? " is-correct" : " is-wrong") : ""}`} key={`${chunk.text}-${index}`}>
                  <span className="practice-chunk-role">{chunk.label ?? grammarRoleNames[chunk.role]}</span>
                  <input
                    maxLength={250}
                    value={chunkAnswers[index]}
                    autoFocus={index === 0}
                    onChange={(event) => setChunkAnswers((current) => current.map((value, item) => (item === index ? event.target.value : value)))}
                    onKeyDown={onKeyDown}
                    placeholder={hints > 0 ? AnswerChecker.initials(chunk.text) : chunk.text.split(/\s+/).map(() => "___").join(" ")}
                    aria-label={`${chunk.label ?? grammarRoleNames[chunk.role]}：${chunk.zh}`}
                    autoCapitalize="off"
                    autoComplete="off"
                    spellCheck={false}
                  />
                  <span className="practice-chunk-zh">{chunk.zh}</span>
                </label>
              ))}
            </div>
          ) : (
            <>
              {hints > 0 && <ChunkCards sentence={sentence} hidden />}
              {hints > 1 && <p className="practice-hint">{AnswerChecker.initials(sentence.en)}</p>}
              <textarea
                ref={inputRef}
                className="practice-input"
                aria-label="英文整句"
                maxLength={500}
                value={answer}
                onChange={(event) => setAnswer(event.target.value)}
                onKeyDown={onKeyDown}
                rows={2}
                placeholder="输入英文句子，按 Enter 检查"
                autoCapitalize="off"
                autoComplete="off"
                spellCheck={false}
              />
              {comparison && !comparison.correct && <WordFeedback words={comparison.typed} />}
            </>
          )}

          {attempts > 0 && !comparison?.correct && (mode === "sentence" ? comparison : chunkCorrect) && (
            <p className="practice-retry" role="status">
              {mode === "sentence" ? `还有 ${wrongCount} 处不对，改一改再试。` : "红色语块不对，改一改再试。"}
            </p>
          )}

          <div className="practice-actions">
            <button className="secondary-command" onClick={() => setHints((value) => Math.min(value + 1, mode === "chunks" ? 1 : 2))} disabled={hints >= (mode === "chunks" ? 1 : 2)}>
              <Lightbulb size={16} /> 提示
            </button>
            <button className="secondary-command" onClick={() => finish(mode === "sentence" ? answer : chunkAnswers.join(" "), true)}>
              <Eye size={16} /> 看答案
            </button>
            <button className="save-button" disabled={mode === "sentence" ? !answer.trim() : !chunkAnswers.some((value) => value.trim())} onClick={check}><Check size={16} /> 检查</button>
          </div>
        </>
      )}

      {finished && comparison && (
        <>
          <div className={`practice-result${comparison.correct && !revealed ? " is-correct" : ""}`}>
            <span className="words-kicker">{comparison.correct && !revealed ? "完全正确" : "正确答案"}</span>
            <div className="practice-answer-line">
              <p className="practice-feedback">
                {comparison.expected.map((word, index) => (
                  <span className={`is-${word.status}`} key={`${word.text}-${index}`}>{word.text}</span>
                ))}
              </p>
              <button className="word-audio" onClick={() => speak(sentence.en)} aria-label="朗读英文"><Volume2 size={17} /></button>
            </div>
            {!comparison.correct && (answer || chunkAnswers.some(Boolean)) && (
              <div className="practice-your-answer">
                <span>你的答案</span>
                <WordFeedback words={comparison.typed} />
              </div>
            )}
          </div>

          <SentenceAnalysis sentence={sentence} />

          <div className="practice-rating">
            <span>记得怎么样？</span>
            <div>
              {ratingOptions.map((option, index) => (
                <button
                  key={option.rating}
                  className={`rating-${option.rating}${option.rating === suggested ? " is-suggested" : ""}`}
                  onClick={() => onRate(option.rating)}
                >
                  <strong>{option.name}</strong>
                  <small>{ReviewScheduler.formatInterval(ReviewScheduler.intervals[ReviewScheduler.nextLevel(option.rating, record?.level)])}后 · {index + 1}</small>
                </button>
              ))}
            </div>
          </div>
        </>
      )}
    </article>
  );
}

interface PracticeSession {
  queue: string[];
  index: number;
  requeued: string[];
  results: ReviewRating[];
}

/** Sentence practice with spaced review, grammar analysis and shared sign-in sync. */
export function PracticePage() {
  const [records, setRecords] = useState<ReviewRecord[]>([]);
  const [storageError, setStorageError] = useState("");
  const [now, setNow] = useState(() => new Date());
  const [filter, setFilter] = useState<ListFilter>("all");
  const [topic, setTopic] = useState("all");
  const [query, setQuery] = useState("");
  const [hideEnglish, setHideEnglish] = useState(false);
  const [expandedId, setExpandedId] = useState<string>();
  const [session, setSession] = useState<PracticeSession>();
  const [account, setAccount] = useState<{ id: string; email?: string }>();
  const [authOpen, setAuthOpen] = useState(false);
  const [syncMessage, setSyncMessage] = useState(practiceSync.configured ? "" : "进度保存在此设备");
  const activeId = useRef<string | undefined>(undefined);
  const syncVersion = useRef(0);

  const progress = useMemo(() => new Map(records.map((record) => [record.sentenceId, record])), [records]);

  const sync = useCallback(async () => {
    if (!account || account.id !== activeId.current) return;
    const version = ++syncVersion.current;
    try {
      setSyncMessage("正在同步…");
      const cloud = await practiceSync.pull(account.id);
      if (version !== syncVersion.current) return;
      const merged = progressStore.mergeCloud(cloud);
      setRecords(merged);
      await practiceSync.push(account.id, merged);
      if (version === syncVersion.current) setSyncMessage("已同步");
    } catch (error) {
      if (version !== syncVersion.current) return;
      setSyncMessage(error instanceof Error ? error.message : "同步失败");
    }
  }, [account]);

  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 60 * 1000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    const load = (id?: string) => {
      try {
        setRecords(progressStore.setScope(id));
        setStorageError("");
      } catch (error) {
        setStorageError(error instanceof Error ? error.message : "读取练习记录失败");
      }
    };
    if (!practiceSync.configured) {
      load();
      return;
    }
    return auth.onChange((_event, session) => {
      const user = session?.user;
      if (_event === "INITIAL_SESSION" || user?.id !== activeId.current) {
        syncVersion.current++;
        activeId.current = user?.id;
        setSession(undefined);
        setAccount(user ? { id: user.id, email: user.email } : undefined);
        load(user?.id);
      }
      if (!user) setSyncMessage("进度保存在此设备");
    });
  }, []);

  useEffect(() => {
    if (!storageError) void sync();
  }, [sync, storageError]);

  useEffect(() => {
    const refresh = (event: StorageEvent) => {
      if (event.key === progressStore.storageKey) setRecords(progressStore.readAll());
    };
    window.addEventListener("storage", refresh);
    return () => window.removeEventListener("storage", refresh);
  }, []);

  useEffect(() => () => pronunciation.stop(), []);

  const topicSentences = useMemo(
    () => (topic === "all" ? practiceSentences : practiceSentences.filter((sentence) => sentence.topic === topic)),
    [topic],
  );

  const counts = useMemo(() => {
    const result: Record<ReviewStatus, number> = { new: 0, due: 0, learning: 0, mastered: 0 };
    for (const sentence of topicSentences) result[ReviewScheduler.status(progress.get(sentence.id), now)] += 1;
    return result;
  }, [topicSentences, progress, now]);

  const visible = useMemo(() => {
    const normalized = query.trim().toLowerCase();
    return topicSentences.filter((sentence) => {
      if (filter !== "all" && ReviewScheduler.status(progress.get(sentence.id), now) !== filter) return false;
      return !normalized || `${sentence.en} ${sentence.zh} ${sentence.scene} ${sentence.pattern}`.toLowerCase().includes(normalized);
    });
  }, [topicSentences, filter, query, progress, now]);

  const todayQueue = useMemo(
    () => ReviewScheduler.queue(topicSentences.map((sentence) => sentence.id), records, newPerSession, now),
    [topicSentences, records, now],
  );

  const start = (queue: string[]) => {
    if (queue.length === 0) return;
    setSession({ queue, index: 0, requeued: [], results: [] });
    window.scrollTo({ top: 0 });
  };

  const rate = useCallback((rating: ReviewRating) => {
    if (!session || session.index >= session.queue.length || account?.id !== activeId.current) return;
    const sentenceId = session.queue[session.index];
    try {
      const record = ReviewScheduler.review(sentenceId, rating, progressStore.readAll().find((item) => item.sentenceId === sentenceId));
      setRecords(progressStore.save(record));
    } catch (error) {
      setStorageError(error instanceof Error ? error.message : "保存练习记录失败");
      return;
    }
    if (account) void sync();
    // A forgotten sentence comes back once at the end of the session.
    const again = rating === "again" && !session.requeued.includes(sentenceId);
    setSession({
      queue: again ? [...session.queue, sentenceId] : session.queue,
      index: session.index + 1,
      requeued: again ? [...session.requeued, sentenceId] : session.requeued,
      results: [...session.results, rating],
    });
    pronunciation.stop();
    setNow(new Date());
    window.scrollTo({ top: 0 });
  }, [session, account, sync]);

  const activeSentence = session && session.index < session.queue.length ? sentencesById.get(session.queue[session.index]) : undefined;

  if (storageError) return <main className="words-main"><p role="alert">{storageError}</p><a href={siteBasePath}>返回目录</a></main>;

  return (
    <div className="words-shell practice-shell">
      <header className="topbar words-topbar">
        {session ? (
          <button className="icon-button" onClick={() => setSession(undefined)} aria-label="返回列表" title="返回列表"><ArrowLeft size={20} /></button>
        ) : (
          <a className="icon-button" href={siteBasePath} aria-label="返回目录" title="返回目录"><ArrowLeft size={20} /></a>
        )}
        <a className="brand" href={siteBasePath}>
          <span className="brand-mark"><BookOpen size={19} /></span>
          <span>Learn <strong>English</strong></span>
        </a>
        <div className="topbar-actions">
          <span className="words-sync-status" role="status">
            {syncMessage === "已同步" && <Check size={14} />}
            {syncMessage}
          </span>
          {account ? (
            <button className="secondary-command" onClick={() => void sync()}><Cloud size={16} /> 同步</button>
          ) : (
            <button className="secondary-command" onClick={() => setAuthOpen(true)}><LogIn size={16} /> 登录</button>
          )}
        </div>
      </header>

      <main className="words-main practice-main">
        {session ? (
          activeSentence ? (
            <PracticeCard
              key={`${activeSentence.id}-${session.index}`}
              sentence={activeSentence}
              record={progress.get(activeSentence.id)}
              progress={`${session.index + 1} / ${session.queue.length}`}
              onRate={rate}
            />
          ) : (
            <section className="practice-summary">
              <Sparkles size={32} />
              <h2>本轮完成</h2>
              <p>
                共练习 {session.results.length} 次：
                {ratingOptions.map((option) => `${option.name} ${session.results.filter((rating) => rating === option.rating).length}`).join(" · ")}
              </p>
              <p>忘了的句子 10 分钟后再来复习，其他句子会按遗忘曲线自动安排。</p>
              <button className="save-button" onClick={() => setSession(undefined)}>返回列表</button>
            </section>
          )
        ) : (
          <>
            <div className="words-heading">
              <div>
                <span className="words-kicker">SENTENCE PRACTICE</span>
                <h1>句子练习</h1>
                <div className="words-heading-meta">
                  <p>
                    {practiceSentences.length} 句常用表达，选自全部学习文档，主要来自
                    {practiceSources.map((source) => (
                      <a key={source.path} href={`${siteBasePath}${source.path}`}>《{source.name}》</a>
                    ))}
                  </p>
                </div>
              </div>
              <div className="practice-start">
                <button className="save-button" onClick={() => start(todayQueue)} disabled={todayQueue.length === 0}>
                  <Play size={16} /> {todayQueue.length === 0 ? "今日已完成" : `开始练习（${todayQueue.length} 句）`}
                </button>
                <small>复习 {counts.due} 句 + 新句最多 {newPerSession} 句</small>
              </div>
            </div>

            <div className="practice-stats">
              {(["due", "new", "learning", "mastered"] as ReviewStatus[]).map((status) => (
                <button key={status} className={`status-${status}${filter === status ? " is-active" : ""}`} onClick={() => setFilter(filter === status ? "all" : status)}>
                  <strong>{counts[status]}</strong>
                  <span>{statusNames[status]}</span>
                </button>
              ))}
            </div>

            <CurveChart />

            <div className="practice-toolbar">
              <select className="practice-topic" value={topic} onChange={(event) => setTopic(event.target.value)} aria-label="主题">
                <option value="all">全部主题（{practiceSentences.length}）</option>
                {practiceTopics.map((name) => (
                  <option key={name} value={name}>{name}（{practiceSentences.filter((sentence) => sentence.topic === name).length}）</option>
                ))}
              </select>
              <div className="practice-filters" role="tablist" aria-label="筛选">
                {(["all", "due", "new", "learning", "mastered"] as ListFilter[]).map((item) => (
                  <button key={item} role="tab" aria-selected={filter === item} className={filter === item ? "is-active" : ""} onClick={() => setFilter(item)}>
                    {item === "all" ? "全部" : statusNames[item]}
                  </button>
                ))}
              </div>
              <button className="secondary-command" onClick={() => setHideEnglish((value) => !value)}>
                {hideEnglish ? <Eye size={16} /> : <EyeOff size={16} />} {hideEnglish ? "显示英文" : "遮住英文"}
              </button>
              <button className="secondary-command" onClick={() => start(visible.map((sentence) => sentence.id))} disabled={visible.length === 0}>
                <RotateCcw size={16} /> 练习当前列表
              </button>
              <label className="words-search">
                <Search size={18} />
                <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="搜索中文、英文或场景" />
                {query && <button onClick={() => setQuery("")} aria-label="清除搜索"><X size={16} /></button>}
              </label>
            </div>

            {visible.length === 0 ? (
              <section className="words-empty"><h2>没有匹配的句子</h2><p>换一个筛选条件或关键词试试。</p></section>
            ) : (
              <ol className="practice-list">
                {visible.map((sentence) => {
                  const record = progress.get(sentence.id);
                  const status = ReviewScheduler.status(record, now);
                  const expanded = expandedId === sentence.id;
                  return (
                    <li key={sentence.id} className={expanded ? "is-expanded" : ""}>
                      <div className="practice-row">
                        <span className="practice-index">{String(practiceSentences.indexOf(sentence) + 1).padStart(2, "0")}</span>
                        <div className="practice-row-text">
                          <strong>{sentence.zh}</strong>
                          <span className={hideEnglish ? "is-hidden" : ""} tabIndex={hideEnglish ? 0 : undefined}>{sentence.en}</span>
                        </div>
                        <span className="practice-scene">{sentence.scene}</span>
                        <div className="practice-level" title={record ? `第 ${record.level + 1} 级，已复习 ${record.reps} 次` : "尚未学习"}>
                          <span className={`practice-status status-${status}`}>{statusNames[status]}</span>
                          <span className="practice-dots" aria-hidden="true">
                            {ReviewScheduler.intervals.map((_, level) => <i key={level} className={record && level <= record.level ? "is-filled" : ""} />)}
                          </span>
                          <small>{record ? `下次：${ReviewScheduler.formatDue(record.dueAt, now)}` : "未学习"}</small>
                        </div>
                        <div className="practice-row-actions">
                          <button className="word-audio" onClick={() => speak(sentence.en)} aria-label={`朗读 ${sentence.en}`} title="朗读"><Volume2 size={16} /></button>
                          <button className="secondary-command" onClick={() => start([sentence.id])}>练习</button>
                          <button className="word-audio" onClick={() => setExpandedId(expanded ? undefined : sentence.id)} aria-expanded={expanded} aria-label="语法讲解" title="语法讲解">
                            <ChevronDown size={18} />
                          </button>
                        </div>
                      </div>
                      {expanded && <SentenceAnalysis sentence={sentence} />}
                    </li>
                  );
                })}
              </ol>
            )}
          </>
        )}
      </main>

      <SpeechNotice />
      <AuthDialog
        open={authOpen}
        email={account?.email}
        onClose={() => setAuthOpen(false)}
        onSignedIn={() => setAuthOpen(false)}
      />
    </div>
  );
}
