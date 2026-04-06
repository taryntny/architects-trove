type Props = {
  onClose: () => void;
};

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="space-y-2">
      <h3 className="text-sm font-bold text-slate-800 border-b border-slate-100 pb-1">{title}</h3>
      <div className="text-sm text-slate-600 leading-relaxed space-y-2">{children}</div>
    </div>
  );
}

function Step({ n, title, children }: { n: number; title: string; children: React.ReactNode }) {
  return (
    <div className="flex gap-3">
      <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-slate-800 text-white text-[11px] font-bold mt-0.5">{n}</span>
      <div>
        <p className="font-semibold text-slate-700">{title}</p>
        <div className="text-slate-500 text-xs mt-0.5 leading-relaxed">{children}</div>
      </div>
    </div>
  );
}

function Code({ children }: { children: React.ReactNode }) {
  return (
    <code className="block mt-1 bg-slate-100 rounded px-2 py-1.5 font-mono text-[11px] text-slate-700 whitespace-pre overflow-x-auto">
      {children}
    </code>
  );
}

function InlineCode({ children }: { children: React.ReactNode }) {
  return <code className="bg-slate-100 px-1 rounded font-mono text-[11px]">{children}</code>;
}

export function WorkspaceGuide({ onClose }: Props) {
  return (
    /* Backdrop */
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-black/40 backdrop-blur-sm"
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
    >
      {/* Panel */}
      <div className="w-full max-w-2xl max-h-[92vh] sm:max-h-[90vh] flex flex-col bg-white rounded-xl sm:rounded-2xl shadow-2xl overflow-hidden">
        {/* Header — ocean gradient to match app header */}
        <div
          className="flex items-start justify-between px-4 sm:px-6 py-4 sm:py-5 border-b border-slate-200 shrink-0"
          style={{ background: "linear-gradient(135deg, #0b1929 0%, #0e2644 55%, #091e38 100%)" }}
        >
          <div className="flex items-start gap-3">
            {/* Gem + wave icon */}
            <svg width="28" height="28" viewBox="0 0 20 20" fill="none" aria-hidden="true" className="shrink-0 mt-0.5">
              <path d="M10 1 L14.5 6.5 L10 13 L5.5 6.5 Z" fill="white" opacity="0.95" />
              <path d="M5.5 6.5 L14.5 6.5" stroke="white" strokeWidth="0.5" opacity="0.35" />
              <path d="M2 17.5 C4.5 15 6.5 18 9 17.5 C11.5 17 13.5 15 16 17.5"
                stroke="#67e8f9" strokeWidth="1.6" fill="none" strokeLinecap="round" />
            </svg>
            <div>
              <h2 className="text-base font-bold text-white">How Architects Trove works</h2>
              <p className="text-[11px] italic text-cyan-400 mt-0.5 leading-snug">
                "Look at this trove, treasures untold.<br />
                How many wonders can one cavern hold?"
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-slate-400 hover:bg-white/10 hover:text-white transition-colors"
            title="Close"
          >
            <svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
              <path d="M1 1l12 12M13 1L1 13" />
            </svg>
          </button>
        </div>

        {/* Scrollable content */}
        <div className="flex-1 overflow-y-auto px-4 sm:px-6 py-4 sm:py-5 space-y-5 sm:space-y-6">

          <Section title="What is Architects Trove?">
            <p>
              <strong>Architects Trove</strong> is a small static app for sharing system architecture diagrams with your team.
              Diagrams live in this repository as ordinary files (Mermaid <InlineCode>.mmd</InlineCode>, manifests, optional
              built-in SVG maps), so everything is versioned in Git, reviewable in PRs, and easy to publish (for example with
              GitHub Pages).
            </p>
            <p>
              The name plays on <em>trove</em> — a store of valuable things — as a single place to keep the maps and views
              architects reach for often. The ocean gem motif and the tagline{" "}
              <span className="italic">“Look at this trove, treasures untold”</span> nod to{" "}
              <span className="whitespace-nowrap">Part of Your World</span> from <em>The Little Mermaid</em>; it is a light
              wink, not a Disney product.
            </p>
            <p>
              <strong>Naming in this repo:</strong> the GitHub repository and npm package use{" "}
              <InlineCode>architects-trove</InlineCode> (kebab-case, URL-friendly). Folders under{" "}
              <InlineCode>public/workspaces/</InlineCode> are workspace IDs (also use lowercase and hyphens). The banner at
              the top of the app shows <strong>Architects Trove</strong> as the human-readable product name.
            </p>
            <p className="text-xs text-slate-500">
              Source:{" "}
              <a
                href="https://github.com/taryntny/architects-trove"
                target="_blank"
                rel="noreferrer"
                className="text-cyan-700 hover:underline"
              >
                github.com/taryntny/architects-trove
              </a>
            </p>
          </Section>

          {/* What is a workspace */}
          <Section title="What is a workspace?">
            <p>
              A <strong>workspace</strong> is a collection of diagrams belonging to one team or project.
              Each workspace lives in its own folder inside the repository:
            </p>
            <Code>{`public/
  workspaces/
    demo/           ← "demo" workspace
    my-team/        ← your team's workspace
      manifest.json
      diagram-1.mmd
      diagram-2.mmd`}</Code>
            <p>
              The URL <InlineCode>/#workspace=my-team</InlineCode> opens that workspace.
              Switching workspaces doesn't reload the page — it just fetches a different folder.
            </p>
          </Section>

          {/* How to add a diagram */}
          <Section title="Adding a new Mermaid diagram">
            <Step n={1} title="Write your diagram">
              Create a file ending in <InlineCode>.mmd</InlineCode> — for example <InlineCode>my-flow.mmd</InlineCode>.
              Paste in any valid Mermaid syntax:
              <Code>{`flowchart TD
  A[Start] --> B{Decision}
  B -->|Yes| C[Do thing]
  B -->|No| D[Skip]`}</Code>
              Not sure about syntax? Use the <strong>Edit</strong> button on any existing Mermaid tab to experiment live.
            </Step>

            <Step n={2} title='Add an entry to manifest.json'>
              Open <InlineCode>public/workspaces/&lt;your-workspace&gt;/manifest.json</InlineCode> and add a new entry to
              the <InlineCode>diagrams</InlineCode> array:
              <Code>{`{
  "id": "my-flow",
  "title": "My Flow Diagram",
  "caption": "What this diagram shows.",
  "type": "mermaid",
  "file": "my-flow.mmd"
}`}</Code>
              The <InlineCode>id</InlineCode> must be unique within the workspace (no spaces).
              The <InlineCode>file</InlineCode> is the filename you created in step 1.
            </Step>

            <Step n={3} title="Commit both files to the repo">
              Upload or commit <InlineCode>my-flow.mmd</InlineCode> and the updated <InlineCode>manifest.json</InlineCode>.
              The site rebuilds automatically — your diagram appears as a new tab within ~1 minute.
            </Step>
          </Section>

          {/* How to create a workspace */}
          <Section title="Creating a new workspace">
            <Step n={1} title="Create a folder">
              In the repo, create a new folder under <InlineCode>public/workspaces/</InlineCode>.
              The folder name becomes the workspace ID (use lowercase, hyphens instead of spaces):
              <Code>public/workspaces/ops-team/</Code>
            </Step>

            <Step n={2} title="Add a manifest.json">
              Create <InlineCode>manifest.json</InlineCode> inside your new folder.
              Copy this template and fill in your details:
              <Code>{`{
  "name": "Ops Team",
  "diagrams": [
    {
      "id": "overview",
      "title": "System Overview",
      "caption": "High-level view of our infrastructure.",
      "type": "mermaid",
      "file": "overview.mmd"
    }
  ]
}`}</Code>
            </Step>

            <Step n={3} title='Register the workspace in index.json'>
              Open <InlineCode>public/workspaces/index.json</InlineCode> and add your workspace ID:
              <Code>{`{
  "workspaces": ["demo", "ops-team"]
}`}</Code>
              Your workspace now appears in the workspace selector at the top of the page.
            </Step>
          </Section>

          {/* Built-in diagram types */}
          <Section title="Diagram types you can use">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
              {[
                { type: "mermaid",          label: "Mermaid",            desc: "Any Mermaid syntax — flowchart, sequence, ER, etc. Editable live." },
                { type: "svg-aws-overview", label: "AWS (straight)",     desc: "AWS icon map with straight connectors. Drag nodes, edit labels." },
                { type: "svg-aws-bezier",   label: "AWS (curved)",       desc: "Same as above with Bezier arc routing for feedback loops." },
                { type: "svg-gcp",          label: "GCP",                desc: "Google Cloud Platform icon map with straight connectors." },
                { type: "svg-complaint",    label: "Complaint System",   desc: "Custom 申訴管理 architecture. Drag + copy nodes." },
              ].map(({ type, label, desc }) => (
                <div key={type} className="rounded-lg border border-slate-200 bg-slate-50 p-2.5">
                  <p className="font-semibold text-slate-700 text-[11px]">{label}</p>
                  <p className="text-slate-500 mt-0.5 text-[11px]">{desc}</p>
                  <InlineCode>{type}</InlineCode>
                </div>
              ))}
            </div>
            <p className="text-xs text-slate-500">
              Built-in SVG types (<InlineCode>svg-*</InlineCode>) don't need a <InlineCode>file</InlineCode> field — just set the <InlineCode>type</InlineCode>.
            </p>
          </Section>

          {/* Saving live edits */}
          <Section title="Saving edits you made in the browser">
            <p>
              When you edit a Mermaid diagram using the <strong>Edit</strong> button, your changes only live in the browser tab.
              They're lost on reload. To make them permanent:
            </p>
            <ol className="list-decimal pl-5 space-y-1 text-xs text-slate-500">
              <li>Click <strong>Download .mmd</strong> in the editor panel.</li>
              <li>Upload the downloaded file to the correct workspace folder in the repo (replacing the old file).</li>
              <li>Commit. The site rebuilds in ~1 minute.</li>
            </ol>
            <p className="text-xs text-slate-500">
              The <strong>How to save this diagram permanently</strong> link inside the editor panel has step-by-step screenshots for GitHub's web UI.
            </p>
          </Section>

        </div>

        {/* Footer */}
        <div className="shrink-0 border-t border-slate-200 bg-slate-50 px-4 sm:px-6 py-3 flex justify-end">
          <button
            onClick={onClose}
            className="rounded-lg bg-slate-800 px-4 py-2 text-sm font-medium text-white hover:bg-slate-700 transition-colors"
          >
            Got it
          </button>
        </div>
      </div>
    </div>
  );
}
