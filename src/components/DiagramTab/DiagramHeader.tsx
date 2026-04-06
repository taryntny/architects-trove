import type { RefObject } from "react";
import { useState } from "react";
import type { LoadedDiagram } from "../../types/diagram";
import { copyMermaidSource, copyShareLink, exportPng, exportSvg } from "../../lib/exportUtils";

type Props = {
  diagram: LoadedDiagram;
  containerRef: RefObject<HTMLDivElement>;
  onEditClick?: () => void;
  isEditing?: boolean;
};

type CopiedState = "svg" | "png" | "code" | "link" | null;

function ActionButton({
  onClick,
  label,
  title,
  icon,
  active,
}: {
  onClick: () => void;
  label: string;
  title: string;
  icon: React.ReactNode;
  active?: boolean;
}) {
  return (
    <button
      onClick={onClick}
      title={title}
      className={[
        "flex items-center gap-1.5 rounded-md border px-2.5 py-1.5 text-xs font-medium transition-colors",
        active
          ? "border-sky-400 bg-sky-50 text-sky-700"
          : "border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:bg-slate-50 hover:text-slate-800",
      ].join(" ")}
    >
      {icon}
      {label}
    </button>
  );
}

const IconDownload = () => (
  <svg width="12" height="12" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
    <path d="M6 1v7M3.5 5.5L6 8l2.5-2.5" /><path d="M1 10h10" />
  </svg>
);
const IconCopy = () => (
  <svg width="12" height="12" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
    <rect x="1" y="4" width="7" height="7" rx="1.2" /><path d="M4 4V3a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v5a1 1 0 0 1-1 1H8" />
  </svg>
);
const IconEdit = () => (
  <svg width="12" height="12" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
    <path d="M8 2l2 2-6 6H2V8l6-6z" />
  </svg>
);
const IconShare = () => (
  <svg width="12" height="12" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
    <circle cx="9.5" cy="2.5" r="1.5" /><circle cx="9.5" cy="9.5" r="1.5" /><circle cx="2.5" cy="6" r="1.5" />
    <path d="M4 6h4M4 6l2-3M4 6l2 3" />
  </svg>
);
const IconCheck = () => (
  <svg width="12" height="12" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
    <path d="M2 6l3 3 5-5" />
  </svg>
);

export function DiagramHeader({ diagram, containerRef, onEditClick, isEditing }: Props) {
  const [copied, setCopied] = useState<CopiedState>(null);
  const isMermaid = diagram.type === "mermaid";

  const flash = (key: CopiedState) => {
    setCopied(key);
    setTimeout(() => setCopied(null), 2000);
  };

  const handleExportSvg = () => {
    exportSvg(containerRef, `${diagram.id}.svg`);
  };

  const handleExportPng = () => {
    exportPng(containerRef, `${diagram.id}.png`);
  };

  const handleCopyCode = async () => {
    if (!diagram.definition) return;
    const ok = await copyMermaidSource(diagram.definition);
    if (ok) flash("code");
  };

  const handleShare = async () => {
    const ok = await copyShareLink();
    if (ok) flash("link");
  };

  return (
    <div className="w-full max-w-[1600px] mx-auto mb-4 px-1">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <h2 className="text-xl font-bold text-slate-800 tracking-tight leading-snug">
            {diagram.title}
          </h2>
          {diagram.caption && (
            <p className="mt-1 text-sm text-slate-500 leading-relaxed max-w-3xl">
              {diagram.caption}
            </p>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-1.5 shrink-0">
          {isMermaid && onEditClick && (
            <ActionButton
              onClick={onEditClick}
              label={isEditing ? "Close Editor" : "Edit"}
              title="Edit Mermaid source code"
              icon={<IconEdit />}
              active={isEditing}
            />
          )}
          <ActionButton
            onClick={handleExportSvg}
            label="SVG"
            title="Download as SVG"
            icon={<IconDownload />}
          />
          <ActionButton
            onClick={handleExportPng}
            label="PNG"
            title="Download as PNG"
            icon={<IconDownload />}
          />
          {isMermaid && (
            <ActionButton
              onClick={handleCopyCode}
              label={copied === "code" ? "Copied!" : "Copy code"}
              title="Copy Mermaid source to clipboard"
              icon={copied === "code" ? <IconCheck /> : <IconCopy />}
              active={copied === "code"}
            />
          )}
          <ActionButton
            onClick={handleShare}
            label={copied === "link" ? "Copied!" : "Share"}
            title="Copy shareable link to clipboard"
            icon={copied === "link" ? <IconCheck /> : <IconShare />}
            active={copied === "link"}
          />
        </div>
      </div>
    </div>
  );
}
