import type { LoadedDiagram } from "../../types/diagram";

type Props = {
  diagrams: LoadedDiagram[];
  activeId: string;
  workspaceId: string;
  onSelect: (id: string) => void;
};

const TYPE_BADGE: Record<string, string> = {
  mermaid:          "bg-violet-100 text-violet-700",
  "svg-aws-overview": "bg-orange-100 text-orange-700",
  "svg-aws-bezier":   "bg-orange-100 text-orange-700",
  "svg-complaint":    "bg-teal-100 text-teal-700",
  "svg-gcp":          "bg-blue-100 text-blue-700",
};

const TYPE_LABEL: Record<string, string> = {
  mermaid:            "Mermaid",
  "svg-aws-overview": "AWS",
  "svg-aws-bezier":   "AWS",
  "svg-complaint":    "SVG",
  "svg-gcp":          "GCP",
};

export function TabBar({ diagrams, activeId, workspaceId, onSelect }: Props) {
  const prTitle = encodeURIComponent(`Add diagram files for workspace: ${workspaceId}`);
  const prBody = encodeURIComponent(
    [
      `## Workspace`,
      workspaceId,
      ``,
      `## What I added`,
      `- [ ] New .mmd file(s) under \`public/workspaces/${workspaceId}/\``,
      `- [ ] Updated \`public/workspaces/${workspaceId}/manifest.json\``,
      ``,
      `## Notes`,
      `Context, screenshots, or references...`,
      ``,
    ].join("\n"),
  );
  const addDiagramPrUrl = `https://github.com/taryntny/architects-trove/compare?expand=1&title=${prTitle}&body=${prBody}`;

  return (
    <div className="w-full border-b border-slate-200 bg-white sticky top-0 z-30 shadow-sm">
      <div className="max-w-[1600px] mx-auto px-2 sm:px-4">
        <nav
          role="tablist"
          className="flex gap-1.5 overflow-x-auto scrollbar-none py-2 snap-x snap-mandatory"
          aria-label="Diagram tabs"
        >
          {diagrams.map((d) => {
            const isActive = d.id === activeId;
            const badgeClass = TYPE_BADGE[d.type] ?? "bg-slate-100 text-slate-600";
            const badgeLabel = TYPE_LABEL[d.type] ?? d.type;
            return (
              <button
                key={d.id}
                role="tab"
                aria-selected={isActive}
                onClick={() => onSelect(d.id)}
                style={isActive ? { background: "#0e2644" } : undefined}
                className={[
                  "group flex flex-col items-start gap-0.5 rounded-lg px-2.5 sm:px-3 py-2 min-h-[40px] text-left transition-all whitespace-nowrap min-w-0 shrink-0 snap-start",
                  isActive
                    ? "text-white shadow-sm ring-1 ring-cyan-500/30"
                    : "text-slate-600 hover:bg-slate-100 hover:text-slate-900",
                ].join(" ")}
              >
                <span className="flex items-center gap-1.5">
                  <span className="text-[13px] sm:text-sm font-semibold leading-tight truncate max-w-[15ch] sm:max-w-[18ch]">
                    {d.title}
                  </span>
                  <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded-full leading-none shrink-0 ${isActive ? "bg-white/20 text-white" : badgeClass}`}>
                    {badgeLabel}
                  </span>
                </span>
              </button>
            );
          })}
          <a
            href={addDiagramPrUrl}
            target="_blank"
            rel="noreferrer"
            className="group flex items-center justify-center rounded-lg px-3 py-2 min-h-[40px] text-left transition-all whitespace-nowrap min-w-[44px] shrink-0 snap-start text-slate-600 hover:bg-slate-100 hover:text-slate-900 border border-dashed border-slate-300"
            title={`Open PR to add files in ${workspaceId}`}
            aria-label={`Open PR to add files in ${workspaceId}`}
          >
            <span className="text-lg font-semibold leading-none">+</span>
          </a>
        </nav>
      </div>
    </div>
  );
}
