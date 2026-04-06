import { useEffect, useRef, useState } from "react";

type Props = {
  definition: string;
  diagramId?: string;
  onChange: (def: string) => void;
  onClose: () => void;
};

function downloadTextFile(content: string, filename: string) {
  const blob = new Blob([content], { type: "text/plain;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

function SaveGuide({ filename }: { filename: string }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="border-t border-slate-200 bg-slate-50">
      <button
        onClick={() => setOpen((v) => !v)}
        className="w-full flex items-center justify-between px-4 py-2.5 text-xs font-semibold text-slate-600 hover:text-slate-800 transition-colors"
      >
        <span className="flex items-center gap-1.5">
          <svg width="12" height="12" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="6" cy="6" r="5" /><path d="M6 5v3M6 4h.01" />
          </svg>
          How to save this diagram permanently
        </span>
        <svg width="12" height="12" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round"
          className={`transition-transform ${open ? "rotate-180" : ""}`}>
          <path d="M2 4l4 4 4-4" />
        </svg>
      </button>

      {open && (
        <div className="px-4 pb-4 space-y-3 text-xs text-slate-600 leading-relaxed">
          <p className="text-slate-500">
            Edits you make here are <strong>in-browser only</strong> — they reset on page reload.
            Follow these steps to make your changes permanent in the shared repo.
          </p>

          <div className="space-y-2">
            <div className="flex gap-2">
              <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-slate-800 text-white text-[10px] font-bold">1</span>
              <div>
                <p className="font-semibold text-slate-700">Download your edited file</p>
                <p className="text-slate-500">Click <strong>Download .mmd</strong> above. Your browser will save a file called <code className="bg-slate-100 px-1 rounded font-mono">{filename}</code>.</p>
              </div>
            </div>

            <div className="flex gap-2">
              <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-slate-800 text-white text-[10px] font-bold">2</span>
              <div>
                <p className="font-semibold text-slate-700">Open the repo on GitHub</p>
                <p className="text-slate-500">Go to your team's GitHub repository and navigate to the folder:</p>
                <code className="mt-1 block bg-slate-100 rounded px-2 py-1 font-mono text-[11px] text-slate-700 whitespace-nowrap overflow-x-auto">
                  public/workspaces/&lt;your-workspace&gt;/
                </code>
              </div>
            </div>

            <div className="flex gap-2">
              <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-slate-800 text-white text-[10px] font-bold">3</span>
              <div>
                <p className="font-semibold text-slate-700">Upload the file</p>
                <p className="text-slate-500">Click <strong>Add file → Upload files</strong> and drag in <code className="bg-slate-100 px-1 rounded font-mono">{filename}</code>.
                If the file already exists, GitHub will ask you to replace it — that's fine.</p>
              </div>
            </div>

            <div className="flex gap-2">
              <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-slate-800 text-white text-[10px] font-bold">4</span>
              <div>
                <p className="font-semibold text-slate-700">Commit the change</p>
                <p className="text-slate-500">Scroll down, write a short description (e.g. <em>"Update AWS infra diagram"</em>), and click <strong>Commit changes</strong>.</p>
              </div>
            </div>

            <div className="flex gap-2">
              <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-slate-800 text-white text-[10px] font-bold">5</span>
              <div>
                <p className="font-semibold text-slate-700">Wait ~1 minute for the site to rebuild</p>
                <p className="text-slate-500">The GitHub Action will automatically build and publish. Reload this page to see your changes live.</p>
              </div>
            </div>
          </div>

          <div className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2">
            <p className="font-semibold text-amber-800 mb-0.5">Creating a brand new diagram?</p>
            <p className="text-amber-700">
              You also need to add an entry to <code className="bg-amber-100 px-1 rounded font-mono">manifest.json</code> in the same folder.
              See the <strong>How it works</strong> guide (? button in the top bar) for a full walkthrough.
            </p>
          </div>
        </div>
      )}
    </div>
  );
}

export function MermaidEditor({ definition, diagramId = "diagram", onChange, onClose }: Props) {
  const [draft, setDraft] = useState(definition);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const filename = `${diagramId}.mmd`;

  useEffect(() => {
    setDraft(definition);
  }, [definition]);

  useEffect(() => {
    textareaRef.current?.focus();
  }, []);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Escape") onClose();
    if (e.key === "Tab") {
      e.preventDefault();
      const ta = e.currentTarget as HTMLTextAreaElement;
      const { selectionStart, selectionEnd } = ta;
      const next = draft.slice(0, selectionStart) + "    " + draft.slice(selectionEnd);
      setDraft(next);
      requestAnimationFrame(() => {
        ta.selectionStart = ta.selectionEnd = selectionStart + 4;
      });
    }
  };

  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-slate-200 bg-slate-50 shrink-0">
        <div>
          <p className="text-sm font-semibold text-slate-800">Edit Mermaid source</p>
          <p className="text-xs text-slate-500 mt-0.5">Changes re-render live · Tab to indent · Esc to close</p>
        </div>
        <button
          onClick={onClose}
          className="flex h-7 w-7 items-center justify-center rounded-md text-slate-500 hover:bg-slate-200 hover:text-slate-700 transition-colors"
          title="Close editor"
        >
          <svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
            <path d="M1 1l12 12M13 1L1 13" />
          </svg>
        </button>
      </div>

      {/* Textarea */}
      <textarea
        ref={textareaRef}
        value={draft}
        onChange={(e) => {
          setDraft(e.target.value);
          onChange(e.target.value);
        }}
        onKeyDown={handleKeyDown}
        spellCheck={false}
        className="flex-1 resize-none p-4 font-mono text-xs text-slate-800 bg-white focus:outline-none leading-relaxed"
        style={{ minHeight: 0 }}
      />

      {/* Action row */}
      <div className="flex gap-2 px-4 py-3 border-t border-slate-200 bg-slate-50 shrink-0">
        <button
          onClick={() => { setDraft(definition); onChange(definition); }}
          className="rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-100 transition-colors"
        >
          Reset
        </button>
        <button
          onClick={() => downloadTextFile(draft, filename)}
          className="flex items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-100 transition-colors"
          title={`Download as ${filename}`}
        >
          <svg width="11" height="11" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
            <path d="M6 1v7M3.5 5.5L6 8l2.5-2.5" /><path d="M1 10h10" />
          </svg>
          Download .mmd
        </button>
        <button
          onClick={onClose}
          className="ml-auto rounded-md bg-slate-800 px-3 py-1.5 text-xs font-medium text-white hover:bg-slate-700 transition-colors"
        >
          Done
        </button>
      </div>

      {/* Collapsible save guide */}
      <SaveGuide filename={filename} />
    </div>
  );
}
