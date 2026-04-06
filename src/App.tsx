import { useEffect, useState } from "react";
import type { WorkspaceData } from "./types/diagram";
import { listWorkspaces, loadWorkspace } from "./lib/workspaceLoader";
import { useHashRouter } from "./lib/useHashRouter";
import { TabBar } from "./components/TabBar/TabBar";
import { DiagramTab } from "./components/DiagramTab/DiagramTab";
import { WorkspaceGuide } from "./components/WorkspaceGuide/WorkspaceGuide";

// ──────────────────────────────────────────────
// Workspace Selector
// ──────────────────────────────────────────────

type WorkspaceSelectorProps = {
  workspaceIds: string[];
  activeId: string;
  workspaceName: string;
  onSelect: (id: string) => void;
};

function WorkspaceSelector({ workspaceIds, activeId, workspaceName, onSelect }: WorkspaceSelectorProps) {
  if (workspaceIds.length <= 1) {
    return (
      <span className="text-xs sm:text-sm font-semibold text-slate-200 px-1.5 sm:px-2 truncate max-w-[42vw] sm:max-w-none">
        {workspaceName}
      </span>
    );
  }
  return (
    <select
      value={activeId}
      onChange={(e) => onSelect(e.target.value)}
      className="text-xs sm:text-sm font-semibold bg-transparent text-white border border-white/20 rounded-md px-2 py-1 min-h-[36px] max-w-[50vw] sm:max-w-none focus:outline-none focus:ring-2 focus:ring-white/40 cursor-pointer"
    >
      {workspaceIds.map((id) => (
        <option key={id} value={id} className="text-slate-900 bg-white">
          {id}
        </option>
      ))}
    </select>
  );
}

// ──────────────────────────────────────────────
// Loading / Error / Empty states
// ──────────────────────────────────────────────

/** Four-line lyric quote used on loading and empty screens. */
function LyricQuote() {
  return (
    <blockquote className="text-center space-y-0.5 select-none">
      <p className="text-lg font-light italic text-slate-400 leading-snug">Look at this trove,</p>
      <p className="text-lg font-light italic text-slate-400 leading-snug">treasures untold.</p>
      <p className="text-base font-light italic text-slate-300 leading-snug mt-1">
        How many wonders can one cavern hold?
      </p>
      <p className="text-base font-light italic text-slate-300 leading-snug">
        Looking around here, you'd think — sure, she's got everything.
      </p>
      <footer className="pt-3 text-[11px] tracking-widest uppercase text-slate-500 not-italic">
        Part of Your World · The Little Mermaid
      </footer>
    </blockquote>
  );
}

function LoadingScreen() {
  return (
    <div className="flex flex-col items-center justify-center min-h-[60vh] gap-10">
      {/* Wave bars animation */}
      <div className="flex gap-1 items-end h-10">
        {[10, 18, 14, 22, 16, 12, 20].map((h, i) => (
          <div
            key={i}
            className="w-1.5 rounded-full bg-cyan-500 animate-bounce"
            style={{ height: h, animationDelay: `${i * 80}ms`, opacity: 0.6 + i * 0.05 }}
          />
        ))}
      </div>
      <LyricQuote />
    </div>
  );
}

function ErrorScreen({ message }: { message: string }) {
  return (
    <div className="flex items-center justify-center min-h-[50vh] p-8">
      <div className="max-w-md rounded-xl border border-red-200 bg-red-50 p-6 text-center">
        <p className="text-base font-semibold text-red-700 mb-2">Failed to load workspace</p>
        <p className="text-sm text-red-600">{message}</p>
        <p className="mt-4 text-xs text-slate-500">
          Check that <code className="bg-slate-100 px-1 rounded">public/workspaces/</code> contains a valid{" "}
          <code className="bg-slate-100 px-1 rounded">manifest.json</code>.
        </p>
      </div>
    </div>
  );
}

function EmptyWorkspaceScreen() {
  return (
    <div className="flex flex-col items-center justify-center min-h-[55vh] gap-10">
      <svg width="48" height="48" viewBox="0 0 20 20" fill="none" aria-hidden="true">
        <path d="M10 1 L14.5 6.5 L10 13 L5.5 6.5 Z" fill="#0e7490" opacity="0.8" />
        <path d="M5.5 6.5 L14.5 6.5" stroke="white" strokeWidth="0.5" opacity="0.4" />
        <path
          d="M2 17 C4.5 14.5 6.5 17.5 9 17 C11.5 16.5 13.5 14.5 16 17"
          stroke="#06b6d4" strokeWidth="1.6" fill="none" strokeLinecap="round"
        />
      </svg>
      <LyricQuote />
      <p className="text-sm text-slate-400">No diagrams found in this workspace.</p>
    </div>
  );
}

// ──────────────────────────────────────────────
// App
// ──────────────────────────────────────────────

export default function App() {
  const { params, navigate } = useHashRouter();
  const { workspace: workspaceId, diagram: activeDiagramId } = params;

  const [workspaceIds, setWorkspaceIds] = useState<string[]>([]);
  const [workspaceData, setWorkspaceData] = useState<WorkspaceData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showGuide, setShowGuide] = useState(false);

  // Load workspace list once.
  useEffect(() => {
    listWorkspaces().then(setWorkspaceIds).catch(() => setWorkspaceIds(["demo"]));
  }, []);

  // Load workspace whenever workspaceId changes.
  useEffect(() => {
    setLoading(true);
    setError(null);
    loadWorkspace(workspaceId)
      .then((data) => {
        setWorkspaceData(data);
        setLoading(false);
      })
      .catch((e: unknown) => {
        setError(e instanceof Error ? e.message : String(e));
        setLoading(false);
      });
  }, [workspaceId]);

  const activeDiagram = workspaceData?.diagrams.find((d) => d.id === activeDiagramId)
    ?? workspaceData?.diagrams[0]
    ?? null;

  const handleTabSelect = (id: string) => {
    navigate(workspaceId, id);
  };

  const handleWorkspaceSelect = (id: string) => {
    navigate(id);
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      {/* ── App header ── deep ocean gradient + gem-wave logo + lyric tagline */}
      <header
        className="text-white px-3 sm:px-6 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 sm:gap-4 shrink-0"
        style={{ background: "linear-gradient(135deg, #0b1929 0%, #0e2644 55%, #091e38 100%)" }}
      >
        {/* Brand */}
        <div className="flex items-center gap-2.5 sm:gap-3 min-w-0 w-full sm:w-auto">
          {/* Gem + wave icon */}
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white/10">
            <svg width="20" height="20" viewBox="0 0 20 20" fill="none" aria-hidden="true">
              <path d="M10 1 L14.5 6.5 L10 13 L5.5 6.5 Z" fill="white" opacity="0.95" />
              <path d="M5.5 6.5 L14.5 6.5" stroke="white" strokeWidth="0.5" opacity="0.35" />
              <path
                d="M2 17.5 C4.5 15 6.5 18 9 17.5 C11.5 17 13.5 15 16 17.5"
                stroke="#67e8f9" strokeWidth="1.6" fill="none" strokeLinecap="round"
              />
            </svg>
          </div>

          {/* Name + lyric tagline + workspace */}
          <div className="flex items-center gap-2 sm:gap-2.5 min-w-0 w-full">
            <div className="flex flex-col">
              <span className="text-[13px] sm:text-sm font-bold text-white tracking-tight leading-none">
                Architects Trove
              </span>
              <span className="hidden sm:block text-[10px] italic text-cyan-400 leading-tight mt-0.5 whitespace-nowrap">
                "Look at this trove, treasures untold"
              </span>
            </div>
            <span className="text-slate-600 text-sm leading-none hidden sm:inline">·</span>
            <WorkspaceSelector
              workspaceIds={workspaceIds}
              activeId={workspaceId}
              workspaceName={workspaceData?.name ?? workspaceId}
              onSelect={handleWorkspaceSelect}
            />
          </div>
        </div>

        {/* Actions */}
        <div className="flex items-center gap-1.5 sm:gap-2 text-xs text-slate-400 shrink-0 w-full sm:w-auto overflow-x-auto scrollbar-none pb-0.5 sm:pb-0">
          <button
            onClick={() => setShowGuide(true)}
            className="flex items-center gap-1.5 rounded-md border border-white/10 px-2 py-1.5 min-h-[36px] whitespace-nowrap hover:bg-white/10 hover:text-white transition-colors"
            title="How Architects Trove works"
          >
            <svg width="13" height="13" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round">
              <circle cx="7" cy="7" r="6" /><path d="M7 6v4M7 4.5h.01" />
            </svg>
            <span className="hidden sm:inline">How it works</span>
            <span className="sm:hidden">Guide</span>
          </button>
          <a
            href="https://github.com/taryntny/architects-trove"
            target="_blank"
            rel="noreferrer"
            className="flex items-center gap-1.5 rounded-md border border-white/10 px-2 py-1.5 min-h-[36px] whitespace-nowrap hover:bg-white/10 hover:text-white transition-colors"
            title="View on GitHub"
          >
            <svg width="13" height="13" viewBox="0 0 24 24" fill="currentColor">
              <path d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.531 1.032 1.531 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0 1 12 6.844a9.59 9.59 0 0 1 2.504.337c1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.019 10.019 0 0 0 22 12.017C22 6.484 17.522 2 12 2z" />
            </svg>
            GitHub
          </a>
          <a
            href="https://github.com/taryntny/architects-trove/stargazers"
            target="_blank"
            rel="noreferrer"
            className="flex items-center gap-1.5 rounded-md border border-amber-300/40 bg-amber-300/10 px-2 py-1.5 min-h-[36px] whitespace-nowrap text-amber-100 hover:bg-amber-300/20 hover:text-amber-50 transition-colors"
            title="Star this repo on GitHub"
          >
            <svg width="13" height="13" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
              <path d="M12 17.27 18.18 21l-1.64-7.03L22 9.24l-7.19-.61L12 2 9.19 8.63 2 9.24l5.46 4.73L5.82 21z" />
            </svg>
            Star me
          </a>
        </div>
      </header>

      {/* Tab bar — shown only when data is loaded */}
      {workspaceData && (
        <TabBar
          diagrams={workspaceData.diagrams}
          activeId={activeDiagram?.id ?? ""}
          workspaceId={workspaceId}
          onSelect={handleTabSelect}
        />
      )}

      {/* Main content */}
      <main className="flex-1 flex flex-col px-3 sm:px-4 py-4 sm:py-6 max-w-[1600px] w-full mx-auto">
        {loading ? (
          <LoadingScreen />
        ) : error ? (
          <ErrorScreen message={error} />
        ) : activeDiagram ? (
          <DiagramTab key={activeDiagram.id} diagram={activeDiagram} />
        ) : (
          <EmptyWorkspaceScreen />
        )}
      </main>

      {/* Footer */}
      <footer className="border-t border-slate-200 bg-white px-3 sm:px-6 py-3 text-center text-xs text-slate-400">
        <p>
          <span className="font-semibold text-slate-500">Architects Trove</span>
          {" · "}Add diagrams by dropping{" "}
          <code className="bg-slate-100 px-1 rounded">.mmd</code> files into{" "}
          <code className="bg-slate-100 px-1 rounded">public/workspaces/&lt;your-team&gt;/</code>.{" "}
          <button
            onClick={() => setShowGuide(true)}
            className="underline underline-offset-2 hover:text-slate-600 transition-colors"
          >
            How it works →
          </button>
        </p>
        <p className="mt-1.5 flex flex-wrap items-center justify-center gap-2 text-[11px] text-slate-500">
          <span>Want a new diagram type or feature?</span>
          <a
            href="https://github.com/taryntny/architects-trove/issues/new?title=Diagram%20type%20request%3A%20&body=What%20diagram%20type%20would%20you%20like%3F%0A%0AUse%20case%3A%0A%0AExample%20diagram%20or%20reference%3A%0A"
            target="_blank"
            rel="noreferrer"
            className="rounded border border-slate-200 px-2 py-0.5 hover:bg-slate-50 hover:text-slate-700"
          >
            Request diagram type
          </a>
          <a
            href="https://github.com/taryntny/architects-trove/issues/new?title=Feature%20request%3A%20&body=What%20should%20change%3F%0A%0AWhy%20this%20helps%3A%0A%0AAcceptance%20criteria%3A%0A"
            target="_blank"
            rel="noreferrer"
            className="rounded border border-slate-200 px-2 py-0.5 hover:bg-slate-50 hover:text-slate-700"
          >
            Request feature
          </a>
          <a
            href="https://github.com/taryntny/architects-trove/pulls"
            target="_blank"
            rel="noreferrer"
            className="rounded border border-cyan-200 bg-cyan-50 px-2 py-0.5 text-cyan-700 hover:bg-cyan-100"
          >
            Open a PR
          </a>
        </p>
      </footer>

      {/* Guide modal */}
      {showGuide && <WorkspaceGuide onClose={() => setShowGuide(false)} />}
    </div>
  );
}
