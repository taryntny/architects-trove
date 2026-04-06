import type { RefObject } from "react";
import { useLayoutEffect, useMemo, useRef, useState } from "react";
import { useDiagramNodeDrag } from "../components/SvgDiagram/useDiagramNodeDrag";
import { GCP_COLORS, GCP_ICONS } from "../components/SvgDiagram/icons/gcpIcons";
import { DiagramIcon } from "../components/SvgDiagram/DiagramIcon";

/**
 * GCP variant of the AI transcription architecture.
 * Uses straight connectors — mirrors the structure of AwsIconArchitectureOverview.
 */
type Highlight = "security" | "asr" | "ai" | "txn";

type NodeDatum = {
  id: string;
  label: string;
  iconUrl: string;
  color: string;
  x: number;
  y: number;
  highlight?: Highlight;
};

type EdgeDatum = {
  from: string;
  to: string;
  label: string;
  sign?: number;
};

const nodesData: NodeDatum[] = [
  // Security / edge
  { id: "identity",  label: "Cloud Identity / IAP\nSSO + MFA • ADFS / Azure AD", iconUrl: GCP_ICONS.identity,     color: GCP_COLORS.security, x: 28,   y: 20,  highlight: "security" },
  { id: "armor",     label: "Cloud Armor\nKMS • Audit Logging • IAM",             iconUrl: GCP_ICONS.armor,        color: GCP_COLORS.security, x: 28,   y: 168, highlight: "security" },
  { id: "user",      label: "Client / User",                                      iconUrl: GCP_ICONS.cloud,        color: GCP_COLORS.user,     x: 28,   y: 318 },
  { id: "glb",       label: "Global Load Balancing\nHTTPS / Cloud CDN",           iconUrl: GCP_ICONS.loadbalancing,color: GCP_COLORS.network,  x: 28,   y: 492 },

  // Application tier
  { id: "cloudrun",  label: "Frontend / Backend\n(Cloud Run)",                    iconUrl: GCP_ICONS.run,          color: GCP_COLORS.compute,  x: 212,  y: 288 },

  // AI orchestration
  { id: "vertexai",  label: "Vertex AI\nAgent Builder",                           iconUrl: GCP_ICONS.vertexai,     color: GCP_COLORS.ai,       x: 396,  y: 218, highlight: "ai" },

  // Storage & queuing
  { id: "gcs",       label: "Cloud Storage\naudio & artifacts",                   iconUrl: GCP_ICONS.storage,      color: GCP_COLORS.storage,  x: 628,  y: 18 },
  { id: "pubsub",    label: "Cloud Pub/Sub\ntask queue",                          iconUrl: GCP_ICONS.pubsub,        color: GCP_COLORS.network,  x: 808,  y: 18 },

  // LLM models
  { id: "gemini",    label: "Gemini 1.5 Pro / Flash\nvia Vertex AI",              iconUrl: GCP_ICONS.gemini,       color: GCP_COLORS.ai,       x: 628,  y: 118, highlight: "ai" },
  { id: "claude",    label: "Claude 3.5 Sonnet\nvia Vertex AI Model Garden",      iconUrl: GCP_ICONS.vertexai,     color: GCP_COLORS.ai,       x: 628,  y: 348, highlight: "ai" },

  // Database
  { id: "cloudsql",  label: "Cloud SQL\nrelational state\n& metadata",            iconUrl: GCP_ICONS.sql,          color: GCP_COLORS.database, x: 628,  y: 518 },

  // Transcription engine
  { id: "transcribe",label: "Transcription processing\nengine • merges ASR +\ndiarization (Cloud Run)", iconUrl: GCP_ICONS.run, color: GCP_COLORS.compute, x: 880, y: 238, highlight: "txn" },

  // ASR workers
  { id: "whisper",   label: "Whisper E2E ASR\nCompute Engine GPU\n→ transcript",  iconUrl: GCP_ICONS.compute,      color: GCP_COLORS.compute,  x: 1088, y: 18,  highlight: "asr" },
  { id: "chirp",     label: "Chirp / Speech API\nCloud Run •\nhigh-verbatim",     iconUrl: GCP_ICONS.run,          color: GCP_COLORS.compute,  x: 1088, y: 178, highlight: "asr" },
  { id: "diar",      label: "Speaker diarization\n(Cloud Functions) •\ntrainable",iconUrl: GCP_ICONS.functions,    color: GCP_COLORS.compute,  x: 1088, y: 338, highlight: "asr" },
];

const edgesData: EdgeDatum[] = [
  { from: "user",      to: "identity",    label: "Login" },
  { from: "user",      to: "glb",         label: "HTTPS" },
  { from: "user",      to: "gcs",         label: "Direct upload" },
  { from: "user",      to: "cloudrun",    label: "App traffic" },
  { from: "glb",       to: "cloudrun",    label: "" },
  { from: "cloudrun",  to: "gcs",         label: "Signed URLs" },
  { from: "cloudrun",  to: "cloudsql",    label: "App state" },
  { from: "cloudrun",  to: "vertexai",    label: "Orchestration /\nAI traffic" },
  { from: "vertexai",  to: "gemini",      label: "Invoke Gemini" },
  { from: "vertexai",  to: "claude",      label: "Invoke Claude" },
  { from: "vertexai",  to: "cloudsql",    label: "Read / write" },
  { from: "gemini",    to: "gcs",         label: "Artifacts" },
  { from: "gcs",       to: "pubsub",      label: "Publish" },
  { from: "pubsub",    to: "whisper",     label: "Task" },
  { from: "pubsub",    to: "chirp",       label: "" },
  { from: "whisper",   to: "gcs",         label: "Raw transcript" },
  { from: "chirp",     to: "gcs",         label: "Verbatim" },
  { from: "whisper",   to: "diar",        label: "Trigger" },
  { from: "chirp",     to: "diar",        label: "" },
  { from: "gcs",       to: "transcribe",  label: "Artifacts +\nASR outputs" },
  { from: "cloudsql",  to: "transcribe",  label: "Job metadata" },
  { from: "diar",      to: "transcribe",  label: "Diarization +\nspeakers" },
  { from: "transcribe",to: "cloudsql",    label: "Persist job /\nspeakers",    sign: -1 },
  { from: "transcribe",to: "claude",      label: "Unified job state /\nmetadata", sign: 1 },
  { from: "transcribe",to: "vertexai",    label: "UI refresh •\nresults loop", sign: -1 },
];

const CANVAS_W = 1276;
const CANVAS_H_MIN = 680;
const NODE_W = 152;
const FALLBACK_NODE_H = 128;
const EDGE_LABEL_LINE_GAP = 12;

const highlightBorder: Record<Highlight, string> = {
  security: "border-2 border-red-500",
  asr:      "border-2 border-emerald-600",
  ai:       "border-2 border-violet-600",
  txn:      "border-2 border-sky-600",
};

function straightEdgeGeometry(sx: number, sy: number, ex: number, ey: number, sign: number, tAlong: number, labelPad: number) {
  const dx = ex - sx, dy = ey - sy;
  const len = Math.hypot(dx, dy) || 1;
  const nx = (-dy / len) * sign, ny = (dx / len) * sign;
  const t = Math.min(0.62, Math.max(0.28, tAlong));
  return { d: `M ${sx} ${sy} L ${ex} ${ey}`, lx: sx + dx * t + nx * labelPad, ly: sy + dy * t + ny * labelPad };
}
function labelPadForSegment(len: number, idx: number): number {
  return 34 + (idx % 5) * 2 + Math.min(22, Math.max(0, (len - 160) * 0.04));
}
function tAlongForSegment(len: number, idx: number): number {
  if (len > 320) return 0.3 + (idx % 3) * 0.06;
  if (len > 200) return 0.36 + (idx % 4) * 0.04;
  if (len < 95) return 0.48;
  return 0.42;
}
function labelLaneForEdge(edge: EdgeDatum, idx: number): number {
  if (edge.sign !== undefined) return edge.sign;
  const overrides: Record<string, number> = {
    "whisper->diar": 1, "chirp->diar": -1, "cloudrun->cloudsql": -1, "vertexai->cloudsql": 1,
    "vertexai->gemini": 1, "vertexai->claude": -1, "user->gcs": 1, "user->glb": -1,
    "gcs->transcribe": 1, "cloudsql->transcribe": -1, "transcribe->claude": 1,
    "transcribe->vertexai": -1, "transcribe->cloudsql": -1, "gemini->gcs": 1,
  };
  const key = `${edge.from}->${edge.to}`;
  return key in overrides ? overrides[key]! : (idx % 2 === 0 ? 1 : -1);
}
function estimateEdgeLabelBox(label: string) {
  const lines = label.split("\n");
  const maxChars = Math.max(...lines.map((l) => l.length), 1);
  return { bw: Math.min(216, Math.max(52, maxChars * 6.15 + 20)), bh: lines.length * EDGE_LABEL_LINE_GAP + 14 };
}

type Props = { containerRef?: RefObject<HTMLDivElement> };

export function GcpIconArchitecture({ containerRef }: Props) {
  const fitRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(1);
  const [nodeHeights, setNodeHeights] = useState<Record<string, number>>({});
  const [nodeLabels, setNodeLabels] = useState<Record<string, string>>(
    () => Object.fromEntries(nodesData.map((n) => [n.id, n.label])),
  );
  const [editableEdges, setEditableEdges] = useState<EdgeDatum[]>(() => edgesData.map((e) => ({ ...e })));
  const [labelOffsets, setLabelOffsets] = useState<Record<number, { x: number; y: number }>>({});

  const { placedNodes, onNodePointerDown } = useDiagramNodeDrag(nodesData, canvasRef, scale, CANVAS_W, NODE_W);
  const editableNodes = useMemo(
    () => placedNodes.map((n) => ({ ...n, label: nodeLabels[n.id] ?? n.label })),
    [placedNodes, nodeLabels],
  );
  const visibleEdges = useMemo(
    () => editableEdges.map((edge, idx) => ({ edge, idx })).filter(({ edge }) => edge.label.trim().length > 0),
    [editableEdges],
  );

  const nodeH = (id: string) => nodeHeights[id] ?? FALLBACK_NODE_H;
  const contentHeight = useMemo(() => {
    let bottom = CANVAS_H_MIN;
    for (const n of editableNodes) bottom = Math.max(bottom, n.y + nodeH(n.id) + 28);
    return bottom;
  }, [editableNodes, nodeHeights]);

  const clientToLogical = (clientX: number, clientY: number) => {
    const root = canvasRef.current;
    if (!root) return { x: 0, y: 0 };
    const rect = root.getBoundingClientRect();
    return { x: (clientX - rect.left) / (scale || 1), y: (clientY - rect.top) / (scale || 1) };
  };

  const beginLabelDrag = (idx: number, e: React.PointerEvent<HTMLElement>) => {
    if (e.button !== 0) return;
    e.preventDefault(); e.stopPropagation();
    const startPos = clientToLogical(e.clientX, e.clientY);
    const startOffset = labelOffsets[idx] ?? { x: 0, y: 0 };
    const onMove = (evt: PointerEvent) => {
      const next = clientToLogical(evt.clientX, evt.clientY);
      setLabelOffsets((prev) => ({ ...prev, [idx]: { x: startOffset.x + next.x - startPos.x, y: startOffset.y + next.y - startPos.y } }));
    };
    const onUp = () => { document.removeEventListener("pointermove", onMove); document.removeEventListener("pointerup", onUp); document.removeEventListener("pointercancel", onUp); };
    document.addEventListener("pointermove", onMove);
    document.addEventListener("pointerup", onUp);
    document.addEventListener("pointercancel", onUp);
  };

  const normalizeEditableText = (raw: string) => raw.replace(/\r\n/g, "\n").replace(/\u00a0/g, " ").trim();

  useLayoutEffect(() => {
    const el = fitRef.current;
    if (!el) return;
    const update = () => setScale(el.clientWidth > 0 ? Math.min(1, el.clientWidth / CANVAS_W) : 1);
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  useLayoutEffect(() => {
    const root = canvasRef.current;
    if (!root) return;
    const measure = () => {
      const next: Record<string, number> = {};
      for (const n of nodesData) {
        const el = root.querySelector(`[data-arch-node="${n.id}"]`);
        if (el instanceof HTMLElement) next[n.id] = el.offsetHeight;
      }
      setNodeHeights((prev) => {
        const same = nodesData.every((n) => (prev[n.id] ?? 0) === (next[n.id] ?? 0));
        return same ? prev : next;
      });
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(root);
    return () => ro.disconnect();
  }, [scale, nodeLabels]);

  return (
    <div ref={containerRef} className="w-full max-w-[1600px] mx-auto">
      <div ref={fitRef} className="w-full max-w-[1600px] overflow-visible">
        <div style={{ minHeight: contentHeight * scale }} className="overflow-visible">
          <div
            ref={canvasRef}
            className="relative origin-top-left overflow-visible bg-white"
            style={{ width: CANVAS_W, height: contentHeight, transform: `scale(${scale})` }}
          >
            <svg className="absolute top-0 left-0 pointer-events-none z-0 block" width={CANVAS_W} height={contentHeight} aria-hidden>
              <defs>
                <marker id="arrowhead-gcp" markerWidth="10" markerHeight="7" refX="9" refY="3.5" orient="auto">
                  <polygon points="0 0, 10 3.5, 0 7" fill="#94a3b8" />
                </marker>
              </defs>
              <g>
                {visibleEdges.map(({ edge, idx }) => {
                  const fromNode = editableNodes.find((n) => n.id === edge.from);
                  const toNode   = editableNodes.find((n) => n.id === edge.to);
                  if (!fromNode || !toNode) return null;
                  const sx = fromNode.x + NODE_W / 2, sy = fromNode.y + nodeH(fromNode.id) / 2;
                  const ex = toNode.x   + NODE_W / 2, ey = toNode.y   + nodeH(toNode.id)   / 2;
                  const lane = labelLaneForEdge(edge, idx);
                  const segLen = Math.hypot(ex - sx, ey - sy);
                  const { d } = straightEdgeGeometry(sx, sy, ex, ey, lane, tAlongForSegment(segLen, idx), labelPadForSegment(segLen, idx));
                  return (
                    <path key={`e-path-${idx}`} d={d} fill="none" stroke="#94a3b8" strokeWidth="2"
                      strokeLinecap="round" strokeLinejoin="round" markerEnd="url(#arrowhead-gcp)"
                      strokeDasharray={edge.label.includes("HTTPS") ? "6,5" : "none"} />
                  );
                })}
              </g>
            </svg>

            {editableNodes.map((node) => {
              const hi = node.highlight ? highlightBorder[node.highlight] : "border border-slate-200";
              return (
                <div key={node.id} data-arch-node={node.id}
                  className={`absolute z-20 flex flex-col items-stretch gap-1.5 rounded-md bg-white px-2 py-2 shadow-sm cursor-grab active:cursor-grabbing touch-none select-none ${hi}`}
                  style={{ left: node.x, top: node.y, width: NODE_W, boxSizing: "border-box" }}
                  onPointerDown={(e) => { if ((e.target as HTMLElement).closest('[data-editable-text="true"]')) return; onNodePointerDown(node.id, e); }}
                >
                  <div className="flex shrink-0 justify-center">
                    <div className="flex h-7 w-7 items-center justify-center rounded border border-slate-200 bg-slate-50 p-0.5">
                      <DiagramIcon src={node.iconUrl} label={node.label} />
                    </div>
                  </div>
                  <p data-editable-text="true" contentEditable suppressContentEditableWarning
                    className="m-0 shrink-0 text-center text-[10px] font-semibold leading-snug tracking-tight text-slate-800 whitespace-pre-line [overflow-wrap:anywhere] outline-none rounded-sm focus:ring-2 focus:ring-sky-300 cursor-text"
                    onBlur={(e) => { const next = normalizeEditableText(e.currentTarget.innerText); setNodeLabels((prev) => ({ ...prev, [node.id]: next || prev[node.id] })); }}>
                    {node.label}
                  </p>
                </div>
              );
            })}

            {visibleEdges.map(({ edge, idx }) => {
              const fromNode = editableNodes.find((n) => n.id === edge.from);
              const toNode   = editableNodes.find((n) => n.id === edge.to);
              if (!fromNode || !toNode || !edge.label) return null;
              const sx = fromNode.x + NODE_W / 2, sy = fromNode.y + nodeH(fromNode.id) / 2;
              const ex = toNode.x   + NODE_W / 2, ey = toNode.y   + nodeH(toNode.id)   / 2;
              const lane = labelLaneForEdge(edge, idx);
              const segLen = Math.hypot(ex - sx, ey - sy);
              const { lx, ly } = straightEdgeGeometry(sx, sy, ex, ey, lane, tAlongForSegment(segLen, idx), labelPadForSegment(segLen, idx));
              const { bw, bh } = estimateEdgeLabelBox(edge.label);
              const off = labelOffsets[idx] ?? { x: 0, y: 0 };
              return (
                <div key={`edge-edit-${idx}`}
                  className="absolute z-10 rounded-md border border-slate-300 bg-white/95 shadow-sm px-1.5 py-1"
                  onPointerDown={(e) => {
                    const t = e.target as HTMLElement;
                    if (t.closest('[data-editable-text="true"]')) {
                      const rect = e.currentTarget.getBoundingClientRect();
                      const near = e.clientX - rect.left <= 8 || rect.right - e.clientX <= 8 || e.clientY - rect.top <= 8 || rect.bottom - e.clientY <= 8;
                      if (near) beginLabelDrag(idx, e);
                      return;
                    }
                    beginLabelDrag(idx, e);
                  }}
                  style={{ left: lx - bw / 2 + off.x, top: ly - bh / 2 + off.y, width: bw, minHeight: bh }}>
                  <div data-editable-text="true" contentEditable suppressContentEditableWarning
                    className="text-[10px] font-semibold leading-tight text-slate-700 whitespace-pre-wrap break-words outline-none rounded-sm focus:ring-2 focus:ring-sky-300 cursor-text text-center"
                    onBlur={(e) => { const next = normalizeEditableText(e.currentTarget.innerText); setEditableEdges((prev) => prev.map((it, i) => i === idx ? { ...it, label: next } : it)); }}>
                    {edge.label}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
      <p className="mt-2 text-xs text-slate-400 text-center">
        GCP architecture — drag nodes • edit labels inline • clear an edge label to hide that connector
      </p>
    </div>
  );
}
