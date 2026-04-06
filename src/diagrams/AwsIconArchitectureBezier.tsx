import type { RefObject } from "react";
import { useLayoutEffect, useMemo, useRef, useState } from "react";
import { useDiagramNodeDrag } from "../components/SvgDiagram/useDiagramNodeDrag";
import { AWS_COLORS, AWS_ICONS } from "../components/SvgDiagram/icons/awsIcons";
import { DiagramIcon } from "../components/SvgDiagram/DiagramIcon";

type Highlight = "security" | "asr" | "llm" | "txn";
type EdgeRoute = "auto" | "curve-over" | "backward-over" | "backward-under";

type NodeDatum = {
  id: string; label: string; iconUrl: string; color: string; x: number; y: number; highlight?: Highlight;
};
type EdgeDatum = {
  from: string; to: string; label: string; route?: EdgeRoute; bend?: number;
};

const nodesData: NodeDatum[] = [
  { id: "cognito",    label: "Amazon Cognito\nSSO + MFA • VTC ADFS /\nAzure AD", iconUrl: AWS_ICONS.cognito,    color: AWS_COLORS.security, x: 48,   y: 48,  highlight: "security" },
  { id: "secControls",label: "Security & governance\nKMS • CloudTrail • IAM",    iconUrl: AWS_ICONS.cloudtrail, color: AWS_COLORS.security, x: 48,   y: 188, highlight: "security" },
  { id: "user",       label: "Client / User",                                    iconUrl: AWS_ICONS.user,       color: "bg-slate-700",      x: 48,   y: 328 },
  { id: "alb",        label: "ALB / CloudFront\nHTTPS entry",                    iconUrl: AWS_ICONS.alb,        color: AWS_COLORS.network,  x: 48,   y: 512 },
  { id: "fargate",    label: "Frontend / Backend\n(AWS Fargate)",                iconUrl: AWS_ICONS.fargate,    color: AWS_COLORS.compute,  x: 304,  y: 328 },
  { id: "agentcore",  label: "Amazon Bedrock\nAgentCore",                        iconUrl: AWS_ICONS.bedrock,    color: AWS_COLORS.llm,      x: 604,  y: 328, highlight: "llm" },
  { id: "s3",         label: "Amazon S3\naudio & artifacts",                     iconUrl: AWS_ICONS.s3,         color: AWS_COLORS.storage,  x: 904,  y: 48 },
  { id: "claude",     label: "Claude 3.5 Sonnet /\nHaiku • via Bedrock API",     iconUrl: AWS_ICONS.bedrock,    color: AWS_COLORS.llm,      x: 904,  y: 188, highlight: "llm" },
  { id: "geminiBedrock",label:"Google Gemini API\n3.1 Pro / Flash\nvia Bedrock API", iconUrl: AWS_ICONS.gemini, color: AWS_COLORS.external, x: 904,  y: 328, highlight: "llm" },
  { id: "rds",        label: "Amazon RDS\nrelational state\n& metadata",          iconUrl: AWS_ICONS.rds,        color: AWS_COLORS.database, x: 904,  y: 512 },
  { id: "sqs",        label: "Amazon SQS FIFO\ntask queue",                       iconUrl: AWS_ICONS.sqs,        color: AWS_COLORS.network,  x: 1224, y: 48 },
  { id: "transcribe", label: "Transcription processing\nengine • merges ASR +\ndiarization", iconUrl: AWS_ICONS.fargate, color: AWS_COLORS.compute, x: 1224, y: 328, highlight: "txn" },
  { id: "whisper",    label: "Whisper E2E ASR\nEC2 GPU • full audio\n→ transcript", iconUrl: AWS_ICONS.ec2,     color: AWS_COLORS.compute,  x: 1584, y: 48,  highlight: "asr" },
  { id: "hybrid",     label: "Hybrid ASR API\nFargate • audio →\ntranscription",   iconUrl: AWS_ICONS.fargate,  color: AWS_COLORS.compute,  x: 1584, y: 188, highlight: "asr" },
  { id: "diar",       label: "Speaker diarization\n(Lambda) • voice training,\nimproves over time", iconUrl: AWS_ICONS.lambda, color: AWS_COLORS.compute, x: 1584, y: 328, highlight: "asr" },
];

const edgesData: EdgeDatum[] = [
  { from: "user",      to: "cognito",      label: "Login" },
  { from: "user",      to: "alb",          label: "HTTPS" },
  { from: "user",      to: "s3",           label: "Direct upload",      route: "curve-over" },
  { from: "user",      to: "fargate",      label: "App traffic" },
  { from: "alb",       to: "fargate",      label: "" },
  { from: "fargate",   to: "s3",           label: "Presigned URLs" },
  { from: "fargate",   to: "rds",          label: "App state" },
  { from: "fargate",   to: "agentcore",    label: "Orchestration /\nLLM traffic" },
  { from: "agentcore", to: "claude",       label: "Invoke Claude" },
  { from: "agentcore", to: "geminiBedrock",label: "Invoke Gemini" },
  { from: "agentcore", to: "rds",          label: "Read / write" },
  { from: "claude",    to: "s3",           label: "Artifacts" },
  { from: "s3",        to: "sqs",          label: "Enqueue" },
  { from: "sqs",       to: "whisper",      label: "Task" },
  { from: "sqs",       to: "hybrid",       label: "" },
  { from: "whisper",   to: "s3",           label: "Raw transcript",     route: "backward-over" },
  { from: "hybrid",    to: "s3",           label: "Verbatim" },
  { from: "whisper",   to: "diar",         label: "Trigger" },
  { from: "hybrid",    to: "diar",         label: "" },
  { from: "s3",        to: "transcribe",   label: "Artifacts +\nASR outputs" },
  { from: "rds",       to: "transcribe",   label: "Job metadata",       bend: -25 },
  { from: "diar",      to: "transcribe",   label: "Diarization +\nspeakers" },
  { from: "transcribe",to: "rds",          label: "Persist job /\nspeakers", bend: 25 },
  { from: "transcribe",to: "geminiBedrock",label: "Unified job state /\nmetadata" },
  { from: "transcribe",to: "agentcore",    label: "UI refresh •\nresults loop", route: "backward-under" },
];

const CANVAS_W = 1792;
const CANVAS_H_MIN = 700;
const NODE_W = 160;
const FALLBACK_NODE_H = 100;
const LAYOUT_TOP_PAD = 200;
const LAYOUT_BOTTOM_PAD = 120;
const EDGE_LABEL_LINE_GAP = 14;

const highlightBorder: Record<Highlight, string> = {
  security: "border-amber-400 ring-2 ring-amber-100",
  asr:      "border-emerald-500 ring-2 ring-emerald-100",
  llm:      "border-violet-500 ring-2 ring-violet-100",
  txn:      "border-sky-500 ring-2 ring-sky-100",
};

function getEdgeGeometry(edge: EdgeDatum, nodes: NodeDatum[], nodeHeights: Record<string, number>, layoutYShift: number) {
  const fromNode = nodes.find((n) => n.id === edge.from);
  const toNode   = nodes.find((n) => n.id === edge.to);
  if (!fromNode || !toNode) return null;

  const fx = fromNode.x, fy = fromNode.y + layoutYShift;
  const fh = nodeHeights[fromNode.id] || FALLBACK_NODE_H;
  const tx = toNode.x,   ty = toNode.y   + layoutYShift;
  const th = nodeHeights[toNode.id]   || FALLBACK_NODE_H;
  const fcx = fx + NODE_W / 2, fcy = fy + fh / 2;
  const tcx = tx + NODE_W / 2, tcy = ty + th / 2;

  let start = { x: fcx, y: fcy }, end = { x: tcx, y: tcy };
  let c1 = { x: fcx, y: fcy }, c2 = { x: tcx, y: tcy };

  const route = edge.route || "auto";
  if (route === "curve-over") {
    start = { x: fcx, y: fy }; end = { x: tcx, y: ty };
    const peakY = Math.min(fy, ty) - 100;
    c1 = { x: fcx, y: peakY }; c2 = { x: tcx, y: peakY };
  } else if (route === "backward-over") {
    start = { x: fcx, y: fy }; end = { x: tcx, y: ty };
    const peakY = Math.min(fy, ty) - 50;
    c1 = { x: fcx, y: peakY }; c2 = { x: tcx, y: peakY };
  } else if (route === "backward-under") {
    start = { x: fcx, y: fy + fh }; end = { x: tcx, y: ty + th };
    const peakY = Math.max(fy + fh, ty + th) + 50;
    c1 = { x: fcx, y: peakY }; c2 = { x: tcx, y: peakY };
  } else {
    const dx = tcx - fcx, dy = tcy - fcy;
    if (Math.abs(dx) > Math.abs(dy)) {
      const fwd = dx > 0;
      start = { x: fwd ? fx + NODE_W : fx, y: fcy };
      end   = { x: fwd ? tx          : tx + NODE_W, y: tcy };
      const dist = Math.max(50, Math.abs(end.x - start.x) * 0.4);
      c1 = { x: start.x + (fwd ? dist : -dist), y: start.y + (edge.bend || 0) };
      c2 = { x: end.x   + (fwd ? -dist : dist), y: end.y   + (edge.bend || 0) };
    } else {
      const isDown = dy > 0;
      start = { x: fcx, y: isDown ? fy + fh : fy };
      end   = { x: tcx, y: isDown ? ty       : ty + th };
      const dist = Math.max(50, Math.abs(end.y - start.y) * 0.4);
      c1 = { x: start.x + (edge.bend || 0), y: start.y + (isDown ? dist  : -dist) };
      c2 = { x: end.x   + (edge.bend || 0), y: end.y   + (isDown ? -dist : dist)  };
    }
  }

  const d = `M ${start.x} ${start.y} C ${c1.x} ${c1.y}, ${c2.x} ${c2.y}, ${end.x} ${end.y}`;
  return {
    d,
    lx: 0.125 * start.x + 0.375 * c1.x + 0.375 * c2.x + 0.125 * end.x,
    ly: 0.125 * start.y + 0.375 * c1.y + 0.375 * c2.y + 0.125 * end.y,
  };
}

function estimateEdgeLabelBox(label: string) {
  if (!label) return { bw: 0, bh: 0 };
  const lines = label.split("\n");
  const maxChars = Math.max(...lines.map((l) => l.length), 1);
  return { bw: Math.min(220, Math.max(64, maxChars * 6.5 + 24)), bh: lines.length * EDGE_LABEL_LINE_GAP + 16 };
}

type Props = { containerRef?: RefObject<HTMLDivElement> };

export function AwsIconArchitectureBezier({ containerRef }: Props) {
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
    let bottom = CANVAS_H_MIN + LAYOUT_TOP_PAD + LAYOUT_BOTTOM_PAD;
    for (const n of editableNodes) bottom = Math.max(bottom, n.y + nodeH(n.id) + 56 + LAYOUT_TOP_PAD + LAYOUT_BOTTOM_PAD);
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
    <div ref={containerRef} className="w-full max-w-[1860px] mx-auto">
      <div ref={fitRef} className="w-full overflow-x-auto overflow-y-visible">
        <div style={{ minHeight: contentHeight * scale }} className="overflow-visible">
          <div
            ref={canvasRef}
            className="relative origin-top-left overflow-visible bg-white"
            style={{ width: CANVAS_W, height: contentHeight, transform: `scale(${scale})` }}
          >
            <svg className="absolute top-0 left-0 pointer-events-none z-0 block" width={CANVAS_W} height={contentHeight} aria-hidden>
              <defs>
                <marker id="arrowheadBezier" markerWidth="10" markerHeight="7" refX="9" refY="3.5" orient="auto">
                  <polygon points="0 0, 10 3.5, 0 7" fill="#94a3b8" />
                </marker>
              </defs>
              <rect width="100%" height="100%" fill="#ffffff" />
              <g>
                {visibleEdges.map(({ edge, idx }) => {
                  const geom = getEdgeGeometry(edge, editableNodes, nodeHeights, LAYOUT_TOP_PAD);
                  if (!geom) return null;
                  return (
                    <path key={`e-path-${idx}`} d={geom.d} fill="none" stroke="#94a3b8" strokeWidth="2"
                      strokeLinecap="round" strokeLinejoin="round" markerEnd="url(#arrowheadBezier)"
                      strokeDasharray={edge.label.includes("HTTPS") ? "6,5" : "none"} />
                  );
                })}
              </g>
            </svg>

            {editableNodes.map((node) => {
              const hi = node.highlight ? highlightBorder[node.highlight] : "border-slate-200 hover:border-slate-300 shadow-sm";
              return (
                <div key={node.id} data-arch-node={node.id}
                  className={`absolute z-20 flex flex-col items-center gap-2.5 rounded-xl bg-white px-3 pb-3 pt-4 border transition-colors overflow-hidden cursor-grab active:cursor-grabbing touch-none select-none ${hi}`}
                  style={{ left: node.x, top: node.y + LAYOUT_TOP_PAD, width: NODE_W, boxSizing: "border-box" }}
                  onPointerDown={(e) => { if ((e.target as HTMLElement).closest('[data-editable-text="true"]')) return; onNodePointerDown(node.id, e); }}
                >
                  <div className={`absolute top-0 left-0 w-full h-1.5 ${node.color}`} />
                  <div className="flex shrink-0 justify-center">
                    <div className="flex h-11 w-11 items-center justify-center rounded-lg border border-slate-100 bg-slate-50/50 p-1.5 shadow-sm">
                      <DiagramIcon src={node.iconUrl} label={node.label} className="drop-shadow-sm" />
                    </div>
                  </div>
                  <p data-editable-text="true" contentEditable suppressContentEditableWarning
                    className="m-0 shrink-0 text-center text-xs font-semibold leading-tight tracking-tight text-slate-800 whitespace-pre-line [overflow-wrap:anywhere] outline-none rounded-sm focus:ring-2 focus:ring-sky-300 cursor-text"
                    onBlur={(e) => { const next = normalizeEditableText(e.currentTarget.innerText); setNodeLabels((prev) => ({ ...prev, [node.id]: next || prev[node.id] })); }}>
                    {node.label}
                  </p>
                </div>
              );
            })}

            {visibleEdges.map(({ edge, idx }) => {
              const geom = getEdgeGeometry(edge, editableNodes, nodeHeights, LAYOUT_TOP_PAD);
              if (!geom || !edge.label) return null;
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
                  style={{ left: geom.lx - bw / 2 + off.x, top: geom.ly - bh / 2 + off.y, width: bw, minHeight: bh }}>
                  <div data-editable-text="true" contentEditable suppressContentEditableWarning
                    className="text-[11px] font-semibold leading-tight text-slate-700 whitespace-pre-wrap break-words outline-none rounded-sm focus:ring-2 focus:ring-sky-300 cursor-text text-center"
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
        Drag nodes • edit labels inline • Bezier arc routing
      </p>
    </div>
  );
}
