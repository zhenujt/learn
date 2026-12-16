import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import {
  BookOpen,
  Check,
  ChevronDown,
  FileText,
  GraduationCap,
  Eye,
  Layers,
  LibraryBig,
  LogIn,
  Menu,
  Pencil,
  Play,
  Save,
  Search,
  Volume2,
  X,
} from "lucide-react";
import ReactMarkdown from "react-markdown";
import rehypeRaw from "rehype-raw";
import remarkGfm from "remark-gfm";
import { SpeechButton, SpokenText } from "./shared/spoken-text";
import { rehypePronunciation } from "./shared/rehype-pronunciation";
import { pronunciation } from "./shared/pronunciation";
import documents from "virtual:analysis-documents";
import { DocumentLinkResolver } from "./shared/document-link";
import { StudyPlanLink } from "./shared/StudyPlanLink";
import { GitHubDocumentClient, SaveError } from "./shared/github-client";
import { RichMarkdownEditor } from "./RichMarkdownEditor";
import { SaveReviewDialog, type DocumentDiff } from "./SaveReviewDialog";
import { StudyPanel } from "./StudyPanel";
import { TextAnnotations } from "./TextAnnotations";
import {
  AnnotationStore,
  type TextAnnotation,
} from "./shared/annotation-store";
import { StudySyncClient } from "./shared/study-sync";
import { SentenceStore, type SavedSentence, type SentenceSaveResult } from "./shared/sentence-store";
import { SentenceSyncClient } from "./shared/sentence-sync";
import { WordStore, type SavedWord } from "./shared/word-store";
import { WordSyncClient } from "./shared/word-sync";
import { AuthDialog } from "../../shared/auth/AuthDialog";
import { auth } from "../../shared/auth/auth-client";
import "../../shared/auth/auth-dialog.css";
import {
  DocumentWorkspaceStore,
  type DocumentStudyState,
  type StudySnapshot,
} from "./shared/workspace-store";

interface Heading {
  level: number;
  label: string;
  id: string;
}

interface Progress {
  stage: "committed" | "building" | "deployed" | "failed" | "unknown";
  runUrl?: string;
}

interface SaveResponse {
  valid?: boolean;
  errors?: string[];
  document?: {
    path: string;
    title: string;
    section: string;
    content: string;
    revision: string;
  };
}

interface BatchSaveResponse {
  valid?: boolean;
  errors?: string[];
  documents?: SaveResponse["document"][];
}

const defaultDocumentPath = "dev-meeting-english/README.zh.md";
const documentLinks = new DocumentLinkResolver(documents.map((document) => document.path));
const lastDocumentStorageKey = "docs-last-document";
const readingPositionsStorageKey = "docs-reading-positions";
const audioPositionsStorageKey = "docs-audio-positions";
const audioPlaylistProgressStorageKey = "docs-audio-playlist-progress";
const audioVoiceStorageKey = "docs-audio-voice";

interface AudioPlaylistManifest {
  version: 1;
  chineseVoice: { id: string; label: string };
  englishRepeatCount: number;
  voices: { id: string; label: string }[];
  examples: {
    chinese: string;
    english: string;
    chineseAudio: string;
    englishAudio: Record<string, string>;
  }[];
}

interface AudioPlaylistProgress {
  exampleIndex: number;
  phase: "chinese" | "english";
  englishPlayNumber: number;
  currentTime: number;
}

class ReadingProgressStore {
  public readLastDocument(): string | undefined {
    try {
      return localStorage.getItem(lastDocumentStorageKey) ?? undefined;
    } catch {
      return undefined;
    }
  }

  public saveLastDocument(path: string): void {
    try {
      localStorage.setItem(lastDocumentStorageKey, path);
    } catch {
      // Browsing still works when storage is unavailable.
    }
  }

  public readPosition(path: string): number {
    try {
      const positions = JSON.parse(
        localStorage.getItem(readingPositionsStorageKey) ?? "{}",
      ) as Record<string, unknown>;
      const position = positions[path];
      return typeof position === "number" && position >= 0 ? position : 0;
    } catch {
      return 0;
    }
  }

  public savePosition(path: string, position: number): void {
    try {
      const positions = JSON.parse(
        localStorage.getItem(readingPositionsStorageKey) ?? "{}",
      ) as Record<string, unknown>;
      positions[path] = Math.max(0, Math.round(position));
      localStorage.setItem(readingPositionsStorageKey, JSON.stringify(positions));
    } catch {
      // Browsing still works when storage is unavailable.
    }
  }
}

class AudioProgressStore {
  public readPosition(path: string): number {
    try {
      const positions = JSON.parse(
        localStorage.getItem(audioPositionsStorageKey) ?? "{}",
      ) as Record<string, unknown>;
      const position = positions[path];
      return typeof position === "number" && Number.isFinite(position) && position > 0
        ? position
        : 0;
    } catch {
      return 0;
    }
  }

  public savePosition(path: string, position: number): void {
    try {
      const positions = JSON.parse(
        localStorage.getItem(audioPositionsStorageKey) ?? "{}",
      ) as Record<string, unknown>;
      positions[path] = Math.max(0, position);
      localStorage.setItem(audioPositionsStorageKey, JSON.stringify(positions));
    } catch {
      // Audio playback still works when storage is unavailable.
    }
  }

  public clearPosition(path: string): void {
    try {
      const positions = JSON.parse(
        localStorage.getItem(audioPositionsStorageKey) ?? "{}",
      ) as Record<string, unknown>;
      delete positions[path];
      localStorage.setItem(audioPositionsStorageKey, JSON.stringify(positions));
    } catch {
      // Audio playback still works when storage is unavailable.
    }
  }
}

class AudioPlaylistSettingsStore {
  public readProgress(path: string): AudioPlaylistProgress | undefined {
    try {
      const progress = JSON.parse(
        localStorage.getItem(audioPlaylistProgressStorageKey) ?? "{}",
      ) as Record<string, AudioPlaylistProgress>;
      return progress[path];
    } catch {
      return undefined;
    }
  }

  public saveProgress(path: string, progress: AudioPlaylistProgress): void {
    try {
      const values = JSON.parse(
        localStorage.getItem(audioPlaylistProgressStorageKey) ?? "{}",
      ) as Record<string, AudioPlaylistProgress>;
      values[path] = progress;
      localStorage.setItem(audioPlaylistProgressStorageKey, JSON.stringify(values));
    } catch {
      // Playlist playback still works when storage is unavailable.
    }
  }

  public clearProgress(path: string): void {
    try {
      const values = JSON.parse(
        localStorage.getItem(audioPlaylistProgressStorageKey) ?? "{}",
      ) as Record<string, AudioPlaylistProgress>;
      delete values[path];
      localStorage.setItem(audioPlaylistProgressStorageKey, JSON.stringify(values));
    } catch {
      // Playlist playback still works when storage is unavailable.
    }
  }

  public readVoice(): string | undefined {
    try {
      return localStorage.getItem(audioVoiceStorageKey) ?? undefined;
    } catch {
      return undefined;
    }
  }

  public saveVoice(voiceId: string): void {
    try {
      localStorage.setItem(audioVoiceStorageKey, voiceId);
    } catch {
      // Voice selection still works for the current session.
    }
  }
}

const readingProgress = new ReadingProgressStore();
const audioProgress = new AudioProgressStore();
const audioPlaylistSettings = new AudioPlaylistSettingsStore();
const workspace = new DocumentWorkspaceStore();
const annotationStore = new AnnotationStore();
const studySync = new StudySyncClient();
const wordStore = new WordStore();
const wordSync = new WordSyncClient();
const sentenceStore = new SentenceStore();
const sentenceSync = new SentenceSyncClient();

const slugify = (value: string) =>
  value
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s-]/gu, "")
    .trim()
    .replace(/\s+/g, "-");

const readDocumentPath = (preferredPath?: string) =>
  new URL(window.location.href).searchParams.get("doc") ??
  preferredPath ??
  readingProgress.readLastDocument() ??
  defaultDocumentPath;

const canonicalAudioDocumentPath = (path: string) =>
  path.endsWith(".zh.md") ? `${path.slice(0, -6)}.md` : path;

const getHeadings = (content: string): Heading[] =>
  [...content.matchAll(/^(#{2,3})\s+(.+)$/gm)].map((match) => ({
    level: match[1].length,
    label: match[2],
    id: slugify(match[2]),
  }));

async function saveToLocalServer(
  path: string,
  content: string,
  expectedRevision: string,
): Promise<string> {
  const response = await fetch("/api/documents", {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ path, content, expectedRevision }),
  });
  const result = (await response.json()) as SaveResponse;
  if (!response.ok || !result.document) {
    throw new SaveError(result.errors ?? ["The document could not be saved."]);
  }
  return result.document.revision;
}

async function saveManyToLocalServer(
  changes: { path: string; content: string; expectedRevision: string }[],
): Promise<Record<string, string>> {
  const response = await fetch("/api/documents", {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ changes }),
  });
  const result = (await response.json()) as BatchSaveResponse;
  if (!response.ok || !result.documents) {
    throw new SaveError(result.errors ?? ["The documents could not be saved."]);
  }
  return Object.fromEntries(
    result.documents.map((document) => [document!.path, document!.revision]),
  );
}

class DocumentCatalog {
  private readonly paths = new Set(documents.map((document) => document.path));
  private readonly menuDocuments = documents.filter(
    (document) => !this.paths.has(document.path.replace(/\.md$/, ".zh.md")),
  );
  private readonly sectionNames: Record<string, string> = {
    Root: "综合资料",
    "dev-meeting-english": "软件开发会议英语",
    "01-foundations": "基础语法",
    "02-intermediate": "中级语法",
    "03-advanced": "高级语法",
    "adult-software-english-course": "成人软件英语",
    "english-grammar": "英语语法",
    "new-concept-adult-english": "成人英语精讲",
    "new-concept-adult-english-348": "成人英语学习路线",
    "zero-to-work-english": "零基础职场英语",
  };

  public sectionName(section: string) {
    return this.sectionNames[section] ?? section;
  }

  public readonly sections = Array.from(
    new Set(this.menuDocuments.map((document) => document.section)),
  );

  public find(path: string) {
    return documents.find((document) => document.path === path) ?? documents[0];
  }

  public filter(query: string) {
    const normalizedQuery = query.trim().toLowerCase();
    if (!normalizedQuery) return this.menuDocuments;
    return this.menuDocuments.filter((document) =>
      `${document.title} ${document.section} ${this.sectionName(document.section)} ${document.content}`
        .toLowerCase()
        .includes(normalizedQuery),
    );
  }
}

const catalog = new DocumentCatalog();
const github = new GitHubDocumentClient(
  import.meta.env.VITE_GITHUB_REPOSITORY?.trim() ?? "",
  import.meta.env.VITE_GITHUB_BRANCH?.trim() || "main",
);
const savesToGitHub = github.isConfigured;

interface AppProps {
  initialDocumentPath?: string;
}

/**
 * Renders the document workspace, optionally opening a fixed initial lesson.
 *
 * @param props Initial document selection for standalone lesson routes.
 * @returns The documentation workspace.
 */
export function App({ initialDocumentPath }: AppProps = {}) {
  const storedDrafts = useRef(workspace.readDrafts());
  const [activePath, setActivePath] = useState(() => readDocumentPath(initialDocumentPath));
  const [query, setQuery] = useState("");
  const [navigationOpen, setNavigationOpen] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [drafts, setDrafts] = useState<Record<string, string>>(() =>
    Object.fromEntries(
      Object.entries(storedDrafts.current).map(([path, entry]) => [path, entry.content]),
    ),
  );
  const [savedContent, setSavedContent] = useState<Record<string, string>>({});
  const [revisions, setRevisions] = useState<Record<string, string>>(() =>
    Object.fromEntries(
      Object.entries(storedDrafts.current).map(([path, entry]) => [path, entry.baseRevision]),
    ),
  );
  const [saveState, setSaveState] = useState<
    "idle" | "saving" | "saved" | "error"
  >("idle");
  const [saveErrors, setSaveErrors] = useState<string[]>([]);
  const [commitUrl, setCommitUrl] = useState<string>();
  const [progress, setProgress] = useState<Progress>();
  const [token, setToken] = useState(() => github.token);
  const [reviewDocuments, setReviewDocuments] = useState<DocumentDiff[]>([]);
  const [study, setStudy] = useState<StudySnapshot>(() =>
    workspace.dailyTasks(documents.map((document) => document.path)),
  );
  const [annotations, setAnnotations] = useState<TextAnnotation[]>(() =>
    annotationStore.readAll(),
  );
  const [studyOpen, setStudyOpen] = useState(false);
  const [activeHeading, setActiveHeading] = useState("");
  const [userEmail, setUserEmail] = useState<string>();
  const [syncMessage, setSyncMessage] = useState("");
  const [exerciseMode, setExerciseMode] = useState(false);
  const [wrongOnly, setWrongOnly] = useState(false);
  const [mobileEditorView, setMobileEditorView] = useState<"edit" | "preview">("edit");
  const [authOpen, setAuthOpen] = useState(false);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const documentTreeRef = useRef<HTMLElement>(null);
  const activeDocumentButtonRef = useRef<HTMLButtonElement>(null);
  const documentMainRef = useRef<HTMLElement>(null);
  const syncInFlightRef = useRef(false);
  const activeDocument = catalog.find(activePath);
  const draft = drafts[activePath] ?? activeDocument.content;
  const persistedContent = savedContent[activePath] ?? activeDocument.content;
  const isDirty = draft !== persistedContent;
  const filteredDocuments = catalog.filter(query);
  const displayContent = isEditing ? draft : persistedContent;
  const headings = getHeadings(displayContent);
  const dirtyPaths = documents
    .map((document) => document.path)
    .filter((path) => {
      const document = catalog.find(path);
      return drafts[path] !== undefined && drafts[path] !== (savedContent[path] ?? document.content);
    });
  const studyDocument = study.documents[activePath] ?? workspace.document(activePath);
  const dailyTasks = study.dailyPaths
    .filter((path) => documents.some((document) => document.path === path))
    .map((path) => ({ path, title: catalog.find(path).title }));
  const exerciseCount = (persistedContent.match(/<details(?:\s[^>]*)?>/gi) ?? []).length;
  const activeAnnotations = annotations.filter(
    (annotation) => annotation.documentPath === activePath && !annotation.deletedAt,
  );

  useEffect(() => {
    const url = new URL(window.location.href);
    if (url.searchParams.has("doc")) return;
    url.searchParams.set("doc", activePath);
    window.history.replaceState({}, "", url);
  }, []);

  useEffect(() => {
    const onPopState = () => {
      const nextPath = readDocumentPath(initialDocumentPath);
      if (nextPath === activePath) return;
      if (isDirty && !window.confirm("This document has a local draft. Leave it and continue?")) {
        const url = new URL(window.location.href);
        url.searchParams.set("doc", activePath);
        url.hash = "";
        window.history.pushState({}, "", url);
        return;
      }
      setActivePath(nextPath);
    };
    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, [activePath, isDirty, initialDocumentPath]);

  useEffect(() => {
    if (!dirtyPaths.length) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirtyPaths.length]);

  useEffect(() => {
    if (!studySync.configured) return;
    void studySync.user()
      .then((user) => {
        setUserEmail(user?.email);
        setAnnotations(annotationStore.setScope(user?.id));
        wordStore.setScope(user?.id);
        sentenceStore.setScope(user?.id);
      })
      .catch((error: unknown) => {
        setSyncMessage(error instanceof Error ? error.message : "Could not read the sync session");
      });
    // Picks up sign-in and sign-out performed in the trainer app or another tab.
    return auth.onChange((_event, session) => {
      setUserEmail(session?.user.email);
      setAnnotations(annotationStore.setScope(session?.user.id));
      wordStore.setScope(session?.user.id);
      sentenceStore.setScope(session?.user.id);
    });
  }, []);

  useEffect(() => {
    const refreshAnnotations = (event: StorageEvent) => {
      if (event.key === annotationStore.storageKey) {
        setAnnotations(annotationStore.readAll());
      }
    };
    window.addEventListener("storage", refreshAnnotations);
    return () => window.removeEventListener("storage", refreshAnnotations);
  }, [userEmail]);

  useEffect(() => {
    const answers = documentMainRef.current?.querySelectorAll<HTMLDetailsElement>(
      ".markdown-body details",
    );
    answers?.forEach((answer, index) => {
      answer.classList.toggle("exercise-answer", exerciseMode);
      answer.classList.toggle(
        "exercise-correct",
        wrongOnly && studyDocument.exerciseResults[String(index)] === true,
      );
      if (exerciseMode) answer.open = false;
    });
  }, [activePath, exerciseMode, isEditing, wrongOnly, studyDocument.exerciseResults]);

  useLayoutEffect(() => {
    setSaveState("idle");
    setSaveErrors([]);
    setIsEditing(false);
  }, [activePath]);

  useLayoutEffect(() => {
    if (isEditing || !documentMainRef.current) return;
    const anchor = document.getElementById(decodeURIComponent(window.location.hash.slice(1)));
    if (anchor && documentMainRef.current.contains(anchor)) {
      anchor.scrollIntoView({ block: "start" });
      return;
    }
    documentMainRef.current.scrollTo({
      top: readingProgress.readPosition(activePath),
      behavior: "auto",
    });
  }, [activePath, isEditing]);

  useLayoutEffect(() => {
    const tree = documentTreeRef.current;
    const button = activeDocumentButtonRef.current;
    if (!tree || !button) return;

    const section = button.closest("details");
    if (section) section.open = true;

    const treeCenter = tree.getBoundingClientRect().top + tree.clientTop + tree.clientHeight / 2;
    const { top, bottom } = button.getBoundingClientRect();
    // Scroll only the tree so the document keeps its own reading position.
    tree.scrollTop += (top + bottom) / 2 - treeCenter;
  }, [activeDocument.path, navigationOpen, query]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "/" && document.activeElement?.tagName !== "INPUT") {
        event.preventDefault();
        searchInputRef.current?.focus();
      }
      if (event.key === "Escape") {
        setNavigationOpen(false);
        setStudyOpen(false);
        setReviewDocuments([]);
      }
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "s") {
        event.preventDefault();
        if (isEditing) reviewSave([activePath]);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  });

  useEffect(() => {
    if (saveState !== "saved") return;
    const timer = setTimeout(() => setSaveState("idle"), 6000);
    return () => clearTimeout(timer);
  }, [saveState]);

  const selectDocument = (path: string, hash = "") => {
    if (isDirty && !window.confirm("This document has a local draft. Leave it and continue?")) return;
    if (documentMainRef.current) {
      readingProgress.savePosition(activePath, documentMainRef.current.scrollTop);
    }
    readingProgress.saveLastDocument(path);
    const url = new URL(window.location.href);
    url.searchParams.set("doc", path);
    url.hash = hash ? `#${hash}` : "";
    window.history.pushState({}, "", url);
    setActivePath(path);
    setNavigationOpen(false);
    setIsEditing(false);
  };

  const updateDraft = (content: string) => {
    setDrafts((current) => ({ ...current, [activePath]: content }));
    if (content === persistedContent) {
      workspace.removeDraft(activePath);
    } else {
      workspace.saveDraft(
        activePath,
        content,
        revisions[activePath] ?? activeDocument.revision,
      );
    }
    setSaveState("idle");
    setSaveErrors([]);
  };

  const startEditing = () => {
    setSaveState("idle");
    setSaveErrors([]);
    setProgress(undefined);
    setMobileEditorView("edit");
    setIsEditing(true);
  };
  const cancelEditing = () => {
    if (isDirty && !window.confirm("Discard the local draft for this document?")) return;
    workspace.removeDraft(activePath);
    setDrafts((current) => ({
      ...current,
      [activePath]: persistedContent,
    }));
    setSaveState("idle");
    setSaveErrors([]);
    setIsEditing(false);
  };

  const reviewSave = (paths: string[]) => {
    const changed = paths.filter((path) => dirtyPaths.includes(path));
    if (!changed.length || saveState === "saving") return;
    setReviewDocuments(changed.map((path) => {
      const document = catalog.find(path);
      return {
        path,
        before: savedContent[path] ?? document.content,
        after: drafts[path] ?? document.content,
      };
    }));
  };

  const trackDeployment = async (commitSha: string) => {
    const deadline = Date.now() + 15 * 60 * 1000;

    while (Date.now() < deadline) {
      await new Promise((resolve) => setTimeout(resolve, 5000));
      const run = await github.findWorkflowRun(commitSha);

      // No run yet, or the token cannot read Actions.
      if (!run) continue;

      if (run.status !== "completed") {
        setProgress({ stage: "building", runUrl: run.url });
        continue;
      }

      setProgress({
        stage: run.conclusion === "success" ? "deployed" : "failed",
        runUrl: run.url,
      });
      return;
    }

    setProgress((current) =>
      current?.stage === "deployed" ? current : { stage: "unknown" },
    );
  };

  const saveDocuments = async () => {
    if (!reviewDocuments.length || saveState === "saving") return;
    setSaveState("saving");
    setSaveErrors([]);

    try {
      const changes = reviewDocuments.map((document) => ({
        path: document.path,
        content: document.after,
        expectedRevision: revisions[document.path] ?? catalog.find(document.path).revision,
      }));
      const result = savesToGitHub
        ? await github.saveMany(changes)
        : {
            revisions: reviewDocuments.length === 1
              ? {
                  [changes[0].path]: await saveToLocalServer(
                    changes[0].path,
                    changes[0].content,
                    changes[0].expectedRevision,
                  ),
                }
              : await saveManyToLocalServer(changes),
          };

      setSavedContent((current) => ({
        ...current,
        ...Object.fromEntries(changes.map((change) => [change.path, change.content])),
      }));
      setRevisions((current) => ({ ...current, ...result.revisions }));
      changes.forEach((change) => workspace.removeDraft(change.path));
      setCommitUrl("commitUrl" in result ? result.commitUrl : undefined);
      setSaveState("saved");
      setIsEditing(false);
      setReviewDocuments([]);

      if ("commitSha" in result && result.commitSha) {
        setProgress({ stage: "committed" });
        void trackDeployment(result.commitSha);
      }
    } catch (error) {
      setSaveState("error");
      setSaveErrors(
        error instanceof SaveError
          ? error.errors
          : [
              error instanceof Error
                ? error.message
                : "The document could not be saved.",
            ],
      );
    }
  };

  const updateStudyDocument = (
    update: Partial<Omit<DocumentStudyState, "updatedAt">>,
  ) => setStudy(workspace.updateDocument(activePath, update));

  const syncStudy = async () => {
    if (syncInFlightRef.current) return;
    syncInFlightRef.current = true;
    try {
      setSyncMessage("Syncing…");
      const user = await studySync.user();
      if (!user) throw new Error("Sign in before syncing.");
      setAnnotations(annotationStore.setScope(user.id));
      const syncStorageKey = annotationStore.storageKey;
      const [cloud, cloudAnnotations] = await Promise.all([
        studySync.pull(),
        studySync.pullAnnotations(),
      ]);
      if (annotationStore.storageKey !== syncStorageKey) return;
      const merged = cloud ? workspace.mergeCloud(cloud) : workspace.readStudy();
      const mergedAnnotations = annotationStore.mergeCloud(cloudAnnotations);
      await Promise.all([
        studySync.push(merged),
        studySync.pushAnnotations(mergedAnnotations),
      ]);
      const canonicalAnnotations = await studySync.pullAnnotations();
      if (annotationStore.storageKey !== syncStorageKey) return;
      const finalAnnotations = annotationStore.mergeCloud(canonicalAnnotations);
      setStudy(merged);
      setAnnotations(finalAnnotations);
      const syncedPosition = merged.documents[activePath]?.scrollTop;
      if (typeof syncedPosition === "number") {
        documentMainRef.current?.scrollTo({ top: syncedPosition, behavior: "auto" });
        readingProgress.savePosition(activePath, syncedPosition);
      }
      setSyncMessage("Synced");
    } catch (error) {
      setSyncMessage(error instanceof Error ? error.message : "Sync failed");
    } finally {
      syncInFlightRef.current = false;
    }
  };

  const openSignIn = () => setAuthOpen(true);

  const refreshSignedInUser = () => {
    void auth
      .currentUser()
      .then((user) => {
        setUserEmail(user?.email);
        setAnnotations(annotationStore.setScope(user?.id));
        if (user) void syncStudy();
      })
      .catch(() => setSyncMessage("Could not read the sync session"));
  };

  const signOut = async () => {
    try {
      await studySync.signOut();
      setUserEmail(undefined);
      setAnnotations(annotationStore.setScope());
      wordStore.setScope();
      sentenceStore.setScope();
      setSyncMessage("Signed out");
    } catch (error) {
      setSyncMessage(error instanceof Error ? error.message : "Sign-out failed");
    }
  };

  const saveAnnotation = (annotation: TextAnnotation) => {
    setAnnotations(annotationStore.save(annotation));
  };

  const saveSelectedWord = async ({
    word,
    meaning,
    example,
  }: Pick<SavedWord, "word" | "meaning" | "example">) => {
    const normalizedWord = word.trim();
    if (!normalizedWord) throw new Error("Select a word first.");
    const now = new Date().toISOString();
    const existing = wordStore.readAll().find(
      (item) => !item.deletedAt && item.word.toLocaleLowerCase() === normalizedWord.toLocaleLowerCase(),
    );
    const existingHasCustomMeaning = existing?.meaning
      && !/^(?:句中意思|本身意思|中文释义|本句语境)：/.test(existing.meaning);
    const saved: SavedWord = {
      id: existing?.id ?? crypto.randomUUID(),
      word: normalizedWord,
      pronunciation: existing?.pronunciation ?? "",
      meaning: existingHasCustomMeaning ? existing.meaning : meaning || existing?.meaning || "",
      example: example || existing?.example || "",
      pronunciationNote: existing?.pronunciationNote ?? "",
      createdAt: existing?.createdAt ?? now,
      updatedAt: now,
    };
    const words = wordStore.save(saved);
    void wordSync.user()
      .then((user) => user ? wordSync.push(words) : undefined)
      .catch(() => undefined);
  };

  const saveSelectedSentence = ({
    pattern,
    meaning,
    examples,
  }: Pick<SavedSentence, "pattern" | "meaning" | "examples">): SentenceSaveResult => {
    const existing = sentenceStore.readAll().find(
      (item) => !item.deletedAt && item.pattern.trim().toLocaleLowerCase() === pattern.toLocaleLowerCase(),
    );
    // Keep the learner's own edits; only fill in fields that are still empty.
    const fillsMeaning = !existing?.meaning && Boolean(meaning);
    const fillsExamples = Boolean(existing) && !existing?.examples && Boolean(examples);
    if (!existing?.meaning && !meaning) return "needsMeaning";
    if (existing && !fillsMeaning && !fillsExamples) return "exists";
    const now = new Date().toISOString();
    const sentences = sentenceStore.save({
      id: existing?.id ?? crypto.randomUUID(),
      pattern: existing?.pattern ?? pattern,
      meaning: existing?.meaning || meaning,
      examples: existing?.examples || examples,
      createdAt: existing?.createdAt ?? now,
      updatedAt: now,
    });
    void sentenceSync.user()
      .then((user) => user ? sentenceSync.push(sentences) : undefined)
      .catch(() => undefined);
    if (!existing) return "added";
    return fillsMeaning ? "updated" : "exists";
  };

  const deleteAnnotation = (id: string) => {
    setAnnotations(annotationStore.remove(id));
  };

  const selectAnnotation = (id: string) => {
    setStudyOpen(false);
    window.requestAnimationFrame(() => {
      const mark = documentMainRef.current?.querySelector<HTMLElement>(
        `mark[data-annotation-id="${CSS.escape(id)}"]`,
      );
      mark?.scrollIntoView({ behavior: "smooth", block: "center" });
      mark?.click();
    });
  };

  const handleDocumentScroll = (element: HTMLElement) => {
    readingProgress.savePosition(activePath, element.scrollTop);
    const scrollRange = Math.max(1, element.scrollHeight - element.clientHeight);
    const progressValue = Math.min(100, (element.scrollTop / scrollRange) * 100);
    if (Math.round(progressValue) !== Math.round(studyDocument.progress)) {
      setStudy(workspace.updateDocument(activePath, {
        scrollTop: element.scrollTop,
        progress: progressValue,
        status: studyDocument.status === "not-started" ? "learning" : studyDocument.status,
      }));
    }
    const current = [...element.querySelectorAll<HTMLElement>(".markdown-body h2, .markdown-body h3")]
      .filter((heading) => heading.offsetTop <= element.scrollTop + 140)
      .at(-1);
    setActiveHeading(current?.textContent ?? "");
  };

  return (
    <div className={`app-shell reading-cool reading-medium ${isEditing ? "is-editing" : ""}`}>
      <header className="topbar">
        <button
          className="icon-button menu-button"
          onClick={() => setNavigationOpen(true)}
          aria-label="Open navigation"
        >
          <Menu size={20} />
        </button>
        <a
          className="brand"
          href={import.meta.env.VITE_SITE_BASE_PATH ?? "/"}
          aria-label="Learn English home"
        >
          <span className="brand-mark">
            <BookOpen size={19} />
          </span>
          <span>
            Learn <strong>English</strong>
          </span>
        </a>
        <StudyPlanLink />
        <div className="topbar-actions">
          {isEditing ? (
            <>
              <span className={`save-status ${saveState}`}>
                {saveState === "saving" && "Validating…"}
                {saveState === "saved" && (
                  <>
                    <Check size={14} />
                    {savesToGitHub ? "Committed to GitHub" : "Saved locally"}
                  </>
                )}
                {saveState === "error" && "Fix formatting errors"}
                {saveState === "idle" &&
                  (isDirty ? "Unsaved changes" : "No changes")}
              </span>
              <button className="cancel-button" onClick={cancelEditing}>
                Cancel
              </button>
              <button
                className="save-button"
                onClick={() => reviewSave([activePath])}
                disabled={!isDirty || saveState === "saving"}
              >
                <Save size={16} /> Save
              </button>
            </>
          ) : (
            <>
              {dirtyPaths.length > 0 && (
                <button className="batch-save-button" onClick={() => reviewSave(dirtyPaths)}>
                  <Layers size={16} /> Save all ({dirtyPaths.length})
                </button>
              )}
              {progress && (
                <span
                  className={`deploy-status ${progress.stage}`}
                  role="status"
                >
                  {progress.stage === "committed" &&
                    "Committed · queuing build…"}
                  {progress.stage === "building" && "Building & deploying…"}
                  {progress.stage === "deployed" && (
                    <>
                      <Check size={14} /> Live on the site
                    </>
                  )}
                  {progress.stage === "failed" && "Build failed"}
                  {progress.stage === "unknown" &&
                    "Committed · build status unavailable"}
                  {progress.runUrl && (
                    <a href={progress.runUrl} target="_blank" rel="noreferrer">
                      View run
                    </a>
                  )}
                </span>
              )}
              {saveState === "saved" && !progress && (
                <span className="save-status saved" role="status">
                  <Check size={14} />
                  {savesToGitHub ? "Committed to GitHub" : "Saved locally"}
                  {commitUrl && (
                    <a href={commitUrl} target="_blank" rel="noreferrer">
                      View commit
                    </a>
                  )}
                </span>
              )}
              <button className="edit-button" onClick={startEditing}>
                <Pencil size={16} /> Edit
              </button>
            </>
          )}
          {!isEditing && !userEmail && (
            <button className="secondary-command sign-in-button" onClick={openSignIn}>
              <LogIn size={16} /> Sign in
            </button>
          )}
          <button className="icon-button study-button" onClick={() => setStudyOpen(true)} aria-label="Open study tools">
            <GraduationCap size={19} />
          </button>
          <a className="icon-button words-button" href={`${import.meta.env.VITE_SITE_BASE_PATH ?? import.meta.env.BASE_URL}words/`} aria-label="Open my words" title="My words">
            <LibraryBig size={19} />
          </a>
        </div>
      </header>

      <aside className={`navigation ${navigationOpen ? "is-open" : ""}`}>
        <div className="navigation-header">
          <span className="navigation-label">课程目录</span>
          <button
            className="icon-button close-button"
            onClick={() => setNavigationOpen(false)}
            aria-label="关闭目录"
          >
            <X size={19} />
          </button>
        </div>
        <label className="search-box">
          <Search size={17} />
          <input
            ref={searchInputRef}
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="搜索课程"
          />
          <kbd>/</kbd>
        </label>
        <nav ref={documentTreeRef} className="document-tree" aria-label="课程目录">
          {catalog.sections.map((section) => {
            const sectionDocuments = filteredDocuments.filter(
              (document) => document.section === section,
            );
            if (!sectionDocuments.length) return null;
            return (
              <details key={section} open>
                <summary>
                  <ChevronDown size={15} />
                  <span>
                    {catalog.sectionName(section)}
                  </span>
                </summary>
                {sectionDocuments.map((document) => (
                  <button
                    key={document.path}
                    ref={document.path === activeDocument.path ? activeDocumentButtonRef : undefined}
                    aria-current={document.path === activeDocument.path ? "page" : undefined}
                    className={
                      document.path === activeDocument.path ? "active" : ""
                    }
                    onClick={() => selectDocument(document.path)}
                  >
                    <FileText size={14} />
                    <span>{document.title}</span>
                  </button>
                ))}
              </details>
            );
          })}
          {!filteredDocuments.length && (
            <p className="empty-state">未找到与“{query}”匹配的课程。</p>
          )}
        </nav>
      </aside>

      {navigationOpen && (
        <button
          className="scrim"
          onClick={() => setNavigationOpen(false)}
          aria-label="Dismiss navigation"
        />
      )}

      {isEditing ? (
        <main className={`editor-workspace mobile-view-${mobileEditorView}`}>
          <div className="mobile-editor-view-control" aria-label="Mobile editor view">
            <button
              className={mobileEditorView === "edit" ? "active" : ""}
              type="button"
              aria-pressed={mobileEditorView === "edit"}
              onClick={() => setMobileEditorView("edit")}
            >
              <Pencil size={15} /> Editor
            </button>
            <button
              className={mobileEditorView === "preview" ? "active" : ""}
              type="button"
              aria-pressed={mobileEditorView === "preview"}
              onClick={() => setMobileEditorView("preview")}
            >
              <Eye size={15} /> Preview
            </button>
          </div>
          <section className="editor-pane">
            <div className="pane-header">
              <div>
                <span className="pane-label">Markdown</span>
                <code>{activeDocument.path}</code>
              </div>
              <span>{draft.split("\n").length} lines</span>
            </div>
            {saveErrors.length > 0 && (
              <div className="validation-errors" role="alert">
                <strong>Save blocked</strong>
                {saveErrors.map((error) => (
                  <span key={error}>{error}</span>
                ))}
              </div>
            )}
            {savesToGitHub && (
              <label className="token-field">
                <span>GitHub token</span>
                <input
                  type="password"
                  value={token}
                  placeholder="Fine-grained token with Contents: Read and write"
                  autoComplete="off"
                  onChange={(event) => {
                    github.token = event.target.value;
                    setToken(event.target.value);
                  }}
                />
                <small>Saved in this browser until you clear the field.</small>
              </label>
            )}
            <RichMarkdownEditor
              key={activePath}
              markdown={draft}
              onChange={updateDraft}
            />
          </section>

          <section className="preview-pane">
            <div className="pane-header preview-header">
              <div>
                <span className="pane-label">Live preview</span>
                <span>{activeDocument.section.replace(/^\d+\.\s*/, "")}</span>
              </div>
              <span>{headings.length} sections</span>
            </div>
            <MarkdownContent
              content={draft}
              documentPath={activeDocument.path}
              documentTitle={activeDocument.title}
              audioPath={activeDocument.audioPath}
              audioPlaylistPath={activeDocument.audioPlaylistPath}
              onSelectDocument={selectDocument}
            />
          </section>
        </main>
      ) : (
        <>
          <main
            className="document-main"
            ref={documentMainRef}
            onScroll={(event) => handleDocumentScroll(event.currentTarget)}
          >
            <div className="document-kicker">
              {activeDocument.section.replace(/^\d+\.\s*/, "")}
            </div>
            <MarkdownContent
              content={persistedContent}
              documentPath={activeDocument.path}
              documentTitle={activeDocument.title}
              audioPath={activeDocument.audioPath}
              audioPlaylistPath={activeDocument.audioPlaylistPath}
              annotations={activeAnnotations}
              onSaveAnnotation={saveAnnotation}
              onDeleteAnnotation={deleteAnnotation}
              onAddWord={saveSelectedWord}
              onAddSentence={saveSelectedSentence}
              onSelectDocument={selectDocument}
            />
          </main>
          <aside className="page-outline">
            <div className="outline-label">On this page</div>
            <nav>
              {headings.map((heading) => (
                <a
                  key={`${heading.id}-${heading.label}`}
                  className={`${heading.level === 3 ? "nested" : ""} ${heading.label === activeHeading ? "active" : ""}`}
                  href={`#${heading.id}`}
                >
                  {heading.label}
                </a>
              ))}
            </nav>
            <div className="source-note">
              Source
              <br />
              <code>{activeDocument.path}</code>
            </div>
          </aside>
        </>
      )}
      <StudyPanel
        open={studyOpen}
        path={activePath}
        activeHeading={activeHeading}
        state={studyDocument}
        exerciseCount={exerciseCount}
        dailyTasks={dailyTasks}
        syncConfigured={studySync.configured}
        userEmail={userEmail}
        syncMessage={syncMessage}
        exerciseMode={exerciseMode}
        wrongOnly={wrongOnly}
        annotations={activeAnnotations}
        onClose={() => setStudyOpen(false)}
        onSelectDocument={selectDocument}
        onUpdate={updateStudyDocument}
        onOpenSignIn={openSignIn}
        onSignOut={signOut}
        onSync={syncStudy}
        onExerciseMode={setExerciseMode}
        onWrongOnly={setWrongOnly}
        onSelectAnnotation={selectAnnotation}
        onDeleteAnnotation={deleteAnnotation}
      />
      {studyOpen && <button className="study-scrim" aria-label="Close study tools" onClick={() => setStudyOpen(false)} />}
      {reviewDocuments.length > 0 && (
        <SaveReviewDialog
          documents={reviewDocuments}
          saving={saveState === "saving"}
          errors={saveErrors}
          onCancel={() => setReviewDocuments([])}
          onConfirm={() => void saveDocuments()}
        />
      )}
      <AuthDialog
        open={authOpen}
        email={userEmail}
        onClose={() => setAuthOpen(false)}
        onSignedIn={refreshSignedInUser}
        onSignedOut={() => {
          setUserEmail(undefined);
          setAnnotations(annotationStore.setScope());
          wordStore.setScope();
          sentenceStore.setScope();
          setSyncMessage("Signed out");
        }}
      />
    </div>
  );
}

function MarkdownContent({
  content,
  documentPath,
  documentTitle,
  audioPath,
  audioPlaylistPath,
  annotations,
  onSaveAnnotation,
  onDeleteAnnotation,
  onAddWord,
  onAddSentence,
  onSelectDocument,
}: {
  content: string;
  documentPath: string;
  documentTitle: string;
  audioPath?: string;
  audioPlaylistPath?: string;
  annotations?: TextAnnotation[];
  onSaveAnnotation?: (annotation: TextAnnotation) => void;
  onDeleteAnnotation?: (id: string) => void;
  onAddWord?: (word: Pick<SavedWord, "word" | "meaning" | "example">) => Promise<void>;
  onAddSentence?: (sentence: Pick<SavedSentence, "pattern" | "meaning" | "examples">) => SentenceSaveResult;
  onSelectDocument?: (path: string, hash?: string) => void;
}) {
  const articleRef = useRef<HTMLElement>(null);
  const [audioPlaylist, setAudioPlaylist] = useState<AudioPlaylistManifest>();
  const annotationKey = annotations
    ?.map((annotation) => `${annotation.id}:${annotation.updatedAt}`)
    .join("|");

  useEffect(() => {
    pronunciation.stop();
    setAudioPlaylist(undefined);
    if (!audioPlaylistPath) return;

    const controller = new AbortController();
    void fetch(`${import.meta.env.BASE_URL}${audioPlaylistPath}`, { signal: controller.signal })
      .then((response) => {
        if (!response.ok) throw new Error("Could not load sentence audio.");
        return response.json() as Promise<AudioPlaylistManifest>;
      })
      .then(setAudioPlaylist)
      .catch((error: unknown) => {
        if (!(error instanceof DOMException && error.name === "AbortError")) {
          console.error(error);
        }
      });
    return () => controller.abort();
  }, [audioPlaylistPath]);

  useEffect(() => () => pronunciation.stop(), [documentPath]);

  const showDocumentAudio = !content.includes("<!-- listening-audio:start -->");
  // The player normally sits under the title; documents without one show it first.
  const hasTitle = /^#\s/m.test(content);

  const selectDocumentRef = useRef(onSelectDocument);
  selectDocumentRef.current = onSelectDocument;
  // Memoized so re-renders (for example while scrolling) keep the same heading and link
  // elements; remounting them briefly shortens the page and Safari clamps the scroll position.
  const markdown = useMemo(() => (
          <ReactMarkdown
            rehypePlugins={[rehypeRaw, rehypePronunciation]}
            remarkPlugins={[remarkGfm]}
            components={{
              button: ({ node, children, ...props }) => {
                const text = node?.properties["data-pronunciation"] ?? node?.properties.dataPronunciation;
                if (typeof text !== "string") return <button {...props}>{children}</button>;
                const recording = audioPlaylist?.examples.find((example) => example.english.trim() === text)?.englishAudio["jenny-us"];
                return <SpeechButton text={text} recording={recording ? `${import.meta.env.BASE_URL}${recording}` : undefined} />;
              },
              h1: ({ children }) => (
                <>
                  <h1 id={slugify(String(children))}>{children}</h1>
                  {showDocumentAudio && (
                    <DocumentAudioPlayer
                      title={documentTitle}
                      documentPath={documentPath}
                      audioPath={audioPath}
                      audioPlaylistPath={audioPlaylistPath}
                    />
                  )}
                </>
              ),
              h2: ({ children }) => (
                <h2 id={slugify(String(children))}>{children}</h2>
              ),
              h3: ({ children }) => (
                <h3 id={slugify(String(children))}>{children}</h3>
              ),
              audio: ({ node: _node, src, ...props }) => (
                <audio
                  {...props}
                  src={src?.startsWith("audio/listening/") ? `${import.meta.env.BASE_URL}${src}` : src}
                  onPlay={(event) => {
                    pronunciation.stop();
                    const playingAudio = event.currentTarget;
                    articleRef.current?.querySelectorAll("audio").forEach((audio) => {
                      if (audio !== playingAudio) audio.pause();
                    });
                  }}
                />
              ),
              a: ({ href, children }) => {
                const target = documentLinks.resolve(href, documentPath);
                if (target) {
                  const documentBase = window.location.pathname;
                  const documentUrl = `${documentBase}?doc=${encodeURIComponent(target.path)}${target.hash ? `#${target.hash}` : ""}`;
                  return (
                    <a
                      href={documentUrl}
                      onClick={(event) => {
                        if (!selectDocumentRef.current || event.metaKey || event.ctrlKey || event.shiftKey) return;
                        event.preventDefault();
                        selectDocumentRef.current(target.path, target.hash);
                      }}
                    >
                      {children}
                    </a>
                  );
                }
                return (
                  <a
                    href={href}
                    target={href?.startsWith("http") ? "_blank" : undefined}
                    rel="noreferrer"
                    onClick={(event) => {
                      if (!href?.startsWith("#") || event.metaKey || event.ctrlKey || event.shiftKey) return;
                      // Safari misplaces native anchor jumps inside the scrolling document pane.
                      const heading = document.getElementById(decodeURIComponent(href.slice(1)));
                      if (!heading) return;
                      event.preventDefault();
                      heading.scrollIntoView({ block: "start" });
                      window.history.replaceState(window.history.state, "", href);
                    }}
                  >
                    {children}
                  </a>
                );
              },
              code: ({ className, children, ...props }) => {
                const value = String(children).replace(/\n$/, "");
                const inlineExample = !className
                  ? audioPlaylist?.examples.find((example) => example.english === value)
                  : undefined;
                if (inlineExample) {
                  return (
                    <span className="inline-audio-example">
                      <code {...props}>{children}</code>
                      <SpeechButton text={inlineExample.english} recording={`${import.meta.env.BASE_URL}${inlineExample.englishAudio["jenny-us"]}`} />
                    </span>
                  );
                }
                const lines = value.split("\n").map((line) => line.trim()).filter(Boolean);
                const examples = className === "language-text" && audioPlaylist && lines.length % 2 === 0
                  ? lines.reduce<AudioPlaylistManifest["examples"]>((matches, english, index) => {
                      if (index % 2 !== 0) return matches;
                      const chinese = lines[index + 1];
                      const example = audioPlaylist.examples.find(
                        (candidate) => candidate.english === english && candidate.chinese === chinese,
                      );
                      return example ? [...matches, example] : matches;
                    }, [])
                  : [];
                if (examples.length * 2 !== lines.length) {
                  const recording = (english: string) => {
                    const example = audioPlaylist?.examples.find((candidate) => candidate.english === english);
                    return example && `${import.meta.env.BASE_URL}${example.englishAudio["jenny-us"]}`;
                  };
                  return <code className={className} {...props}>{!className || className === "language-text" ? <SpokenText text={value} recording={recording} /> : children}</code>;
                }
                return (
                  <span className="bilingual-example-list">
                    {examples.map((example) => (
                      <span className="bilingual-example" key={`${example.english}:${example.chinese}`}>
                        <span className="bilingual-example-copy">
                          <strong>{example.english}</strong>
                          <span>{example.chinese}</span>
                        </span>
                        <SpeechButton text={example.english} recording={`${import.meta.env.BASE_URL}${example.englishAudio["jenny-us"]}`} />
                      </span>
                    ))}
                  </span>
                );
              },
            }}
          >
            {content}
          </ReactMarkdown>
  ), [content, documentPath, documentTitle, audioPath, audioPlaylistPath, audioPlaylist, showDocumentAudio]);

  return (
    <>
      <article className="markdown-body" ref={articleRef} key={`${documentPath}:${annotationKey}`}>
        {showDocumentAudio && !hasTitle && (
          <DocumentAudioPlayer
            title={documentTitle}
            documentPath={documentPath}
            audioPath={audioPath}
            audioPlaylistPath={audioPlaylistPath}
          />
        )}
        {markdown}
      </article>
      {annotations && onSaveAnnotation && onDeleteAnnotation && (
        <TextAnnotations
          containerRef={articleRef}
          documentPath={documentPath}
          annotations={annotations}
          onSave={onSaveAnnotation}
          onDelete={onDeleteAnnotation}
          onAddWord={onAddWord}
          onAddSentence={onAddSentence}
        />
      )}
    </>
  );
}

function DocumentAudioPlayer({
  title,
  documentPath,
  audioPath,
  audioPlaylistPath,
}: {
  title: string;
  documentPath: string;
  audioPath?: string;
  audioPlaylistPath?: string;
}) {
  // Documents without bilingual examples never get audio, so no player is shown.
  if (!audioPath && !audioPlaylistPath) return null;
  if (!audioPath && audioPlaylistPath) {
    return (
      <DocumentAudioPlaylistPlayer
        title={title}
        documentPath={documentPath}
        playlistPath={audioPlaylistPath}
      />
    );
  }
  return (
    <LegacyDocumentAudioPlayer
      title={title}
      documentPath={documentPath}
      audioPath={audioPath!}
      voiceLabel={audioPlaylistPath ? "Jenny 慢速英文" : "Michelle 慢速英文"}
    />
  );
}

function LegacyDocumentAudioPlayer({
  title,
  documentPath,
  audioPath,
  voiceLabel,
}: {
  title: string;
  documentPath: string;
  audioPath: string;
  voiceLabel: string;
}) {
  const audioRef = useRef<HTMLAudioElement>(null);
  const savedPositionRef = useRef(0);
  const lastSavedAtRef = useRef(0);
  const progressKey = canonicalAudioDocumentPath(documentPath);

  const saveCurrentPosition = () => {
    const audio = audioRef.current;
    if (!audio || !Number.isFinite(audio.currentTime) || audio.currentTime <= 0) return;
    audioProgress.savePosition(progressKey, audio.currentTime);
    lastSavedAtRef.current = Date.now();
  };

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio || !audioPath) return;

    const savedPosition = audioProgress.readPosition(progressKey);
    savedPositionRef.current = savedPosition;
    const restorePosition = () => {
      if (
        savedPositionRef.current > 0 &&
        Number.isFinite(audio.duration) &&
        audio.duration > 1
      ) {
        audio.currentTime = Math.min(savedPositionRef.current, audio.duration - 1);
      }
    };
    if (audio.readyState >= 1) restorePosition();
    else audio.addEventListener("loadedmetadata", restorePosition);

    const saveWhenHidden = () => {
      if (document.visibilityState === "hidden") saveCurrentPosition();
    };
    document.addEventListener("visibilitychange", saveWhenHidden);
    return () => {
      saveCurrentPosition();
      audio.removeEventListener("loadedmetadata", restorePosition);
      document.removeEventListener("visibilitychange", saveWhenHidden);
    };
  }, [audioPath, progressKey]);

  return (
    <section className="document-audio is-ready" aria-label="Document audio">
      <div className="document-audio-heading">
        <Volume2 size={18} />
        <div>
          <strong>例句跟读</strong>
          <span>中文 1 遍 · {voiceLabel} 3 遍</span>
        </div>
      </div>
      <audio
        ref={audioRef}
        controls
        preload="metadata"
        src={`${import.meta.env.BASE_URL}${audioPath}`}
        aria-label={`${title} 例句音频`}
        onPlay={() => pronunciation.stop()}
        onTimeUpdate={() => {
          if (Date.now() - lastSavedAtRef.current >= 1000) saveCurrentPosition();
        }}
        onPause={saveCurrentPosition}
        onEnded={() => audioProgress.clearPosition(progressKey)}
      />
    </section>
  );
}

function DocumentAudioPlaylistPlayer({
  title,
  documentPath,
  playlistPath,
}: {
  title: string;
  documentPath: string;
  playlistPath: string;
}) {
  const audioRef = useRef<HTMLAudioElement>(null);
  const shouldContinueRef = useRef(false);
  const restoreTimeRef = useRef(0);
  const lastSavedAtRef = useRef(0);
  const progressKey = canonicalAudioDocumentPath(documentPath);
  const [manifest, setManifest] = useState<AudioPlaylistManifest>();
  const [voiceId, setVoiceId] = useState("");
  const [exampleIndex, setExampleIndex] = useState(0);
  const [phase, setPhase] = useState<"chinese" | "english">("chinese");
  const [englishPlayNumber, setEnglishPlayNumber] = useState(1);

  useEffect(() => {
    const controller = new AbortController();
    void fetch(`${import.meta.env.BASE_URL}${playlistPath}`, { signal: controller.signal })
      .then((response) => {
        if (!response.ok) throw new Error("Could not load the audio playlist.");
        return response.json() as Promise<AudioPlaylistManifest>;
      })
      .then((value) => {
        if (!value.examples.length || !value.voices.length) {
          throw new Error("The audio playlist is empty.");
        }
        const savedVoice = audioPlaylistSettings.readVoice();
        setVoiceId(value.voices.some((voice) => voice.id === savedVoice)
          ? savedVoice!
          : value.voices[0].id);
        const saved = audioPlaylistSettings.readProgress(progressKey);
        if (saved && saved.exampleIndex < value.examples.length) {
          setExampleIndex(saved.exampleIndex);
          setPhase(saved.phase);
          setEnglishPlayNumber(saved.englishPlayNumber);
          restoreTimeRef.current = saved.currentTime;
        }
        setManifest(value);
      })
      .catch((error: unknown) => {
        if (!(error instanceof DOMException && error.name === "AbortError")) {
          console.error(error);
        }
      });
    return () => controller.abort();
  }, [playlistPath, progressKey]);

  const example = manifest?.examples[exampleIndex];
  const segmentPath = phase === "chinese"
    ? example?.chineseAudio
    : example?.englishAudio[voiceId];

  const saveProgress = () => {
    const audio = audioRef.current;
    audioPlaylistSettings.saveProgress(progressKey, {
      exampleIndex,
      phase,
      englishPlayNumber,
      currentTime: audio && Number.isFinite(audio.currentTime) ? audio.currentTime : 0,
    });
    lastSavedAtRef.current = Date.now();
  };

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio || !segmentPath) return;
    if (shouldContinueRef.current) void audio.play();
  }, [segmentPath, exampleIndex, phase, englishPlayNumber, voiceId]);

  useEffect(() => () => saveProgress(), [exampleIndex, phase, englishPlayNumber]);

  const advance = () => {
    if (!manifest) return;
    if (phase === "chinese") {
      setPhase("english");
      setEnglishPlayNumber(1);
      return;
    }
    if (englishPlayNumber < manifest.englishRepeatCount) {
      setEnglishPlayNumber((current) => current + 1);
      return;
    }
    if (exampleIndex + 1 < manifest.examples.length) {
      setExampleIndex((current) => current + 1);
      setPhase("chinese");
      setEnglishPlayNumber(1);
      return;
    }
    shouldContinueRef.current = false;
    audioPlaylistSettings.clearProgress(progressKey);
    setExampleIndex(0);
    setPhase("chinese");
    setEnglishPlayNumber(1);
  };

  return (
    <section className="document-audio document-audio-playlist" aria-label="Document audio">
      <div className="document-audio-heading">
        <Volume2 size={18} />
        <div>
          <strong>会议与 Demo 跟读</strong>
          <span>中文 1 遍 · 英文 {manifest?.englishRepeatCount ?? 10} 遍 · 自动保存进度</span>
        </div>
      </div>
      {manifest && example && segmentPath ? (
        <div className="playlist-player">
          <div className="playlist-controls">
            <label>
              英文声音
              <select
                value={voiceId}
                onChange={(event) => {
                  shouldContinueRef.current = false;
                  setVoiceId(event.target.value);
                  audioPlaylistSettings.saveVoice(event.target.value);
                }}
              >
                {manifest.voices.map((voice) => (
                  <option key={voice.id} value={voice.id}>{voice.label}</option>
                ))}
              </select>
            </label>
            <span>{exampleIndex + 1} / {manifest.examples.length}</span>
            <span>{phase === "chinese" ? "中文" : `英文 ${englishPlayNumber} / ${manifest.englishRepeatCount}`}</span>
          </div>
          <div className="playlist-caption">
            <strong>{example.english}</strong>
            <span>{example.chinese}</span>
          </div>
          <audio
            key={`${segmentPath}:${englishPlayNumber}`}
            ref={audioRef}
            controls
            preload="metadata"
            src={`${import.meta.env.BASE_URL}${segmentPath}`}
            aria-label={`${title} 跟读音频`}
            onLoadedMetadata={(event) => {
              if (restoreTimeRef.current > 0) {
                event.currentTarget.currentTime = Math.min(
                  restoreTimeRef.current,
                  Math.max(0, event.currentTarget.duration - 0.1),
                );
                restoreTimeRef.current = 0;
              }
            }}
            onPlay={() => { pronunciation.stop(); shouldContinueRef.current = true; }}
            onPause={() => {
              if (!audioRef.current?.ended) shouldContinueRef.current = false;
              saveProgress();
            }}
            onTimeUpdate={() => {
              if (Date.now() - lastSavedAtRef.current >= 1000) saveProgress();
            }}
            onEnded={advance}
          />
        </div>
      ) : (
        <span className="audio-pending">正在加载多声音频</span>
      )}
    </section>
  );
}
