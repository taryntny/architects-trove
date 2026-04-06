import type { RefObject } from "react";
import { useLayoutEffect, useMemo, useRef, useState } from "react";
import { useDiagramNodeDrag } from "../components/SvgDiagram/useDiagramNodeDrag";

type Layer = "source" | "agent" | "pipeline" | "insight" | "exec" | "action";
type Shape = "rect" | "circle";

type NodeDatum = {
  id: string; label: string; subtitle?: string; emoji?: string;
  layer: Layer; shape: Shape; x: number; y: number; w: number;
};
type EdgeDatum = {
  from: string; to: string; label: string; forceH?: boolean;
};

const LAYER_STYLE: Record<Layer, { bg: string; border: string; text: string; accent: string }> = {
  source:   { bg: "bg-orange-50",  border: "border-orange-400", text: "text-orange-950", accent: "bg-orange-400"   },
  agent:    { bg: "bg-amber-50",   border: "border-amber-400",  text: "text-amber-950",  accent: "bg-amber-400"    },
  pipeline: { bg: "bg-teal-50",    border: "border-teal-500",   text: "text-teal-950",   accent: "bg-teal-500"     },
  insight:  { bg: "bg-sky-50",     border: "border-sky-500",    text: "text-sky-950",    accent: "bg-sky-500"      },
  exec:     { bg: "bg-amber-50",   border: "border-amber-500",  text: "text-amber-950",  accent: "bg-amber-500"    },
  action:   { bg: "bg-emerald-50", border: "border-emerald-500",text: "text-emerald-950",accent: "bg-emerald-500"  },
};

const INITIAL_NODES: NodeDatum[] = [
  { id: "n1",  label: "網絡 / 線上數據",      emoji: "🌐", layer: "source",   shape: "rect",   x: 15,  y: 20,  w: 130 },
  { id: "n2",  label: "服務熱線（語音）",      emoji: "📞", layer: "source",   shape: "rect",   x: 15,  y: 135, w: 130 },
  { id: "n3",  label: "服務聊天機器人",        emoji: "💬", layer: "source",   shape: "rect",   x: 15,  y: 250, w: 130 },
  { id: "n4",  label: "內部渠道\n聊天機器人",  emoji: "🏢", layer: "source",   shape: "rect",   x: 15,  y: 365, w: 130 },
  { id: "ag1", label: "AI 爬取代理",           emoji: "🤖", layer: "agent",    shape: "rect",   x: 165, y: 20,  w: 120 },
  { id: "ag2", label: "AI 轉錄代理",           emoji: "🤖", layer: "agent",    shape: "rect",   x: 165, y: 135, w: 120 },
  { id: "ag3", label: "AI 整合代理",           emoji: "🤖", layer: "agent",    shape: "rect",   x: 165, y: 250, w: 120 },
  { id: "ag4", label: "AI 整合代理",           emoji: "🤖", layer: "agent",    shape: "rect",   x: 165, y: 365, w: 120 },
  { id: "cdi", label: "收集申訴資料",          subtitle: "內部表單快速提交\n多渠道自動整合", layer: "pipeline", shape: "circle", x: 310, y: 165, w: 140 },
  { id: "ac",  label: "AI 分析\n分類及分流",   subtitle: "按問題性質、嚴重程度\n進行智能分類", layer: "pipeline", shape: "circle", x: 490, y: 160, w: 145 },
  { id: "ig",  label: "問題總結\n與警示",      subtitle: "套入企業常用字\n及自訂詞彙",       layer: "insight",  shape: "circle", x: 685, y: 15,  w: 150 },
  { id: "dash",label: "個案跟進\n並迅速應對",  subtitle: "關鍵指標看板\nLLM 即時查詢數據走向", layer: "insight", shape: "circle", x: 890, y: 15,  w: 155 },
  { id: "re",  label: "個案解決\n及升級",      subtitle: "按預設流程\n判斷下一步行動",       layer: "exec",     shape: "rect",   x: 685, y: 365, w: 145 },
  { id: "dist",label: "分發至\n相關部門處理",  layer: "insight",  shape: "circle", x: 890, y: 358, w: 145 },
  { id: "act", label: "採取行動",              layer: "action",   shape: "circle", x: 1090, y: 370, w: 130 },
];

const edgesData: EdgeDatum[] = [
  { from: "n1",   to: "ag1",  label: "" },
  { from: "n2",   to: "ag2",  label: "" },
  { from: "n3",   to: "ag3",  label: "" },
  { from: "n4",   to: "ag4",  label: "" },
  { from: "ag1",  to: "cdi",  label: "" },
  { from: "ag2",  to: "cdi",  label: "" },
  { from: "ag3",  to: "cdi",  label: "" },
  { from: "ag4",  to: "cdi",  label: "" },
  { from: "cdi",  to: "ac",   label: "" },
  { from: "ac",   to: "ig",   label: "生成洞察報告", forceH: true },
  { from: "ac",   to: "re",   label: "觸發個案處理", forceH: true },
  { from: "ig",   to: "dash", label: "" },
  { from: "re",   to: "dist", label: "" },
  { from: "dist", to: "act",  label: "" },
];

const CANVAS_W = 1260;
const CANVAS_H_MIN = 530;
const FALLBACK_RECT_H = 88;
const LABEL_LINE_H = 13;

function nodeH(node: NodeDatum, measured: Record<string, number>): number {
  return node.shape === "circle" ? node.w : (measured[node.id] ?? FALLBACK_RECT_H);
}

function getEdgePath(edge: EdgeDatum, nodes: readonly NodeDatum[], measured: Record<string, number>) {
  const from = nodes.find((n) => n.id === edge.from);
  const to   = nodes.find((n) => n.id === edge.to);
  if (!from || !to) return null;

  const fh = nodeH(from, measured), th = nodeH(to, measured);
  const fcx = from.x + from.w / 2, fcy = from.y + fh / 2;
  const tcx = to.x   + to.w   / 2, tcy = to.y   + th     / 2;
  const dx = tcx - fcx, dy = tcy - fcy;

  let start: { x: number; y: number }, end: { x: number; y: number };
  let c1:    { x: number; y: number }, c2: { x: number; y: number };

  const useH = edge.forceH ?? (Math.abs(dx) >= Math.abs(dy));
  if (useH) {
    const fwd = dx >= 0;
    start = { x: fwd ? from.x + from.w : from.x, y: fcy };
    end   = { x: fwd ? to.x            : to.x + to.w, y: tcy };
    const dist = Math.max(40, Math.abs(end.x - start.x) * 0.45);
    c1 = { x: start.x + (fwd ? dist : -dist), y: start.y };
    c2 = { x: end.x   + (fwd ? -dist : dist), y: end.y   };
  } else {
    const down = dy >= 0;
    start = { x: fcx, y: down ? from.y + fh : from.y };
    end   = { x: tcx, y: down ? to.y        : to.y + th };
    const dist = Math.max(40, Math.abs(end.y - start.y) * 0.45);
    c1 = { x: start.x, y: start.y + (down ? dist  : -dist) };
    c2 = { x: end.x,   y: end.y   + (down ? -dist : dist)  };
  }

  return {
    d: `M ${start.x} ${start.y} C ${c1.x} ${c1.y}, ${c2.x} ${c2.y}, ${end.x} ${end.y}`,
    lx: 0.125 * start.x + 0.375 * c1.x + 0.375 * c2.x + 0.125 * end.x,
    ly: 0.125 * start.y + 0.375 * c1.y + 0.375 * c2.y + 0.125 * end.y,
  };
}

function labelBox(label: string) {
  if (!label) return { w: 0, h: 0 };
  const lines = label.split("\n");
  const maxLen = Math.max(...lines.map((l) => l.length), 1);
  return { w: Math.min(200, Math.max(64, maxLen * 7.2 + 24)), h: lines.length * LABEL_LINE_H + 14 };
}

type Props = { containerRef?: RefObject<HTMLDivElement> };

export function ComplaintArchitectureDiagram({ containerRef }: Props) {
  const fitRef    = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLDivElement>(null);
  const [scale, setScale]           = useState(1);
  const [measured, setMeasured]     = useState<Record<string, number>>({});
  const [nodes, setNodes]           = useState<NodeDatum[]>(() => INITIAL_NODES);
  const [nodeLabels, setNodeLabels] = useState<Record<string, string>>(
    () => Object.fromEntries(INITIAL_NODES.map((n) => [n.id, n.label])),
  );
  const [edges, setEdges]             = useState<EdgeDatum[]>(() => edgesData.map((e) => ({ ...e })));
  const [labelOffsets, setLabelOffsets] = useState<Record<number, { x: number; y: number }>>({});

  const { placedNodes, onNodePointerDown } = useDiagramNodeDrag(nodes, canvasRef, scale, CANVAS_W, 130);
  const liveNodes = useMemo(
    () => placedNodes.map((n) => ({ ...n, label: nodeLabels[n.id] ?? n.label })),
    [placedNodes, nodeLabels],
  );
  const labeledEdges = useMemo(
    () => edges.map((e, i) => ({ e, i })).filter(({ e }) => e.label.trim().length > 0),
    [edges],
  );
  const contentH = useMemo(() => {
    let h = CANVAS_H_MIN;
    for (const n of liveNodes) h = Math.max(h, n.y + nodeH(n, measured) + 30);
    return h;
  }, [liveNodes, measured]);

  const toLogical = (cx: number, cy: number) => {
    const el = canvasRef.current;
    if (!el) return { x: 0, y: 0 };
    const r = el.getBoundingClientRect();
    return { x: (cx - r.left) / (scale || 1), y: (cy - r.top) / (scale || 1) };
  };

  const startLabelDrag = (idx: number, e: React.PointerEvent<HTMLElement>) => {
    if (e.button !== 0) return;
    e.preventDefault(); e.stopPropagation();
    const p0 = toLogical(e.clientX, e.clientY);
    const o0 = labelOffsets[idx] ?? { x: 0, y: 0 };
    const onMove = (ev: PointerEvent) => {
      const p = toLogical(ev.clientX, ev.clientY);
      setLabelOffsets((prev) => ({ ...prev, [idx]: { x: o0.x + p.x - p0.x, y: o0.y + p.y - p0.y } }));
    };
    const onUp = () => { document.removeEventListener("pointermove", onMove); document.removeEventListener("pointerup", onUp); document.removeEventListener("pointercancel", onUp); };
    document.addEventListener("pointermove", onMove);
    document.addEventListener("pointerup", onUp);
    document.addEventListener("pointercancel", onUp);
  };

  const norm = (s: string) => s.replace(/\r\n/g, "\n").replace(/\u00a0/g, " ").trim();

  const copyNode = (node: NodeDatum) => {
    const newId = `${node.id}_c${Date.now().toString(36)}`;
    setNodes((prev) => [...prev, { ...node, id: newId, x: node.x + 24, y: node.y + 24 }]);
    setNodeLabels((prev) => ({ ...prev, [newId]: node.label }));
  };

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
      for (const n of nodes) {
        if (n.shape === "circle") { next[n.id] = n.w; continue; }
        const el = root.querySelector(`[data-node="${n.id}"]`);
        if (el instanceof HTMLElement) next[n.id] = el.offsetHeight;
      }
      setMeasured((prev) => {
        const same = nodes.every((n) => (prev[n.id] ?? 0) === (next[n.id] ?? 0));
        return same ? prev : next;
      });
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(root);
    return () => ro.disconnect();
  }, [scale, nodeLabels, nodes]);

  return (
    <div ref={containerRef} className="w-full max-w-[1280px] mx-auto">
      <div ref={fitRef} className="w-full max-w-[1280px] overflow-visible border border-slate-200 rounded-xl shadow-lg bg-white">
        <div style={{ minHeight: contentH * scale }} className="overflow-visible">
          <div
            ref={canvasRef}
            className="relative origin-top-left overflow-visible bg-white rounded-xl"
            style={{ width: CANVAS_W, height: contentH, transform: `scale(${scale})` }}
          >
            <svg className="absolute inset-0 pointer-events-none z-0" width={CANVAS_W} height={contentH} aria-hidden>
              <defs>
                <marker id="arr-complaint" markerWidth="10" markerHeight="7" refX="9" refY="3.5" orient="auto">
                  <polygon points="0 0,10 3.5,0 7" fill="#94a3b8" />
                </marker>
              </defs>
              <g opacity="0.65">
                <line x1={8} y1={8} x2={CANVAS_W - 36} y2={8} stroke="#7C3AED" strokeWidth="2.5" strokeDasharray="10,7" strokeLinecap="round" />
                <text x={CANVAS_W - 20} y={13} fontSize="13" fontWeight="800" fill="#7C3AED" textAnchor="middle">1</text>
                <line x1={8} y1={contentH - 8} x2={CANVAS_W - 36} y2={contentH - 8} stroke="#7C3AED" strokeWidth="2.5" strokeDasharray="10,7" strokeLinecap="round" />
                <text x={CANVAS_W - 20} y={contentH - 3} fontSize="13" fontWeight="800" fill="#7C3AED" textAnchor="middle">2</text>
              </g>
              {edges.map((edge, idx) => {
                const g = getEdgePath(edge, liveNodes, measured);
                if (!g) return null;
                return <path key={`path-${idx}`} d={g.d} fill="none" stroke="#94a3b8" strokeWidth="1.8" strokeLinecap="round" markerEnd="url(#arr-complaint)" />;
              })}
            </svg>

            {liveNodes.map((node) => {
              const s = LAYER_STYLE[node.layer];
              const isCircle = node.shape === "circle";
              return (
                <div key={node.id} data-node={node.id} className="absolute z-20 group"
                  style={{ left: node.x, top: node.y, width: node.w }}
                  onPointerDown={(e) => {
                    if ((e.target as HTMLElement).closest('[data-et]')) return;
                    if ((e.target as HTMLElement).closest('[data-btn]')) return;
                    onNodePointerDown(node.id, e);
                  }}
                >
                  <div className={["w-full cursor-grab active:cursor-grabbing touch-none select-none border overflow-hidden", s.border, s.bg, isCircle ? "rounded-full flex flex-col items-center justify-center" : "rounded-xl"].join(" ")}
                    style={{ height: isCircle ? node.w : undefined, boxSizing: "border-box" }}>
                    {!isCircle && <div className={`h-1 w-full flex-shrink-0 ${s.accent}`} />}
                    <div className={`flex flex-col items-center gap-0.5 px-2 ${isCircle ? "" : "py-2"}`}>
                      {node.emoji && <span className="text-base leading-none mb-0.5 pointer-events-none">{node.emoji}</span>}
                      <p data-et="label" contentEditable suppressContentEditableWarning
                        className={["m-0 text-center text-[11px] font-bold leading-snug whitespace-pre-line [overflow-wrap:anywhere] outline-none focus:ring-2 focus:ring-sky-300 rounded-sm cursor-text", s.text].join(" ")}
                        onBlur={(e) => { const v = norm(e.currentTarget.innerText); setNodeLabels((prev) => ({ ...prev, [node.id]: v || (prev[node.id] ?? node.label) })); }}>
                        {node.label}
                      </p>
                      {node.subtitle && (
                        <p className="m-0 mt-0.5 text-center text-[9px] leading-tight whitespace-pre-line text-slate-500 pointer-events-none">{node.subtitle}</p>
                      )}
                    </div>
                  </div>
                  <button data-btn="copy" title="複製節點"
                    className="absolute -top-2.5 -right-2.5 z-30 w-5 h-5 rounded-full bg-white border border-slate-300 shadow-sm flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity hover:bg-teal-50 hover:border-teal-400 hover:text-teal-600 text-slate-500"
                    onPointerDown={(e) => e.stopPropagation()} onClick={() => copyNode(node)}>
                    <svg width="10" height="10" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                      <rect x="1" y="4" width="7" height="7" rx="1.2" />
                      <path d="M4 4V3a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v5a1 1 0 0 1-1 1H8" />
                    </svg>
                  </button>
                </div>
              );
            })}

            {labeledEdges.map(({ e, i }) => {
              const g = getEdgePath(e, liveNodes, measured);
              if (!g) return null;
              const box = labelBox(e.label);
              const off = labelOffsets[i] ?? { x: 0, y: 0 };
              return (
                <div key={`lbl-${i}`} className="absolute z-10 bg-white/95 border border-slate-300 rounded-md px-1.5 py-0.5 shadow-sm"
                  onPointerDown={(ev) => {
                    const t = ev.target as HTMLElement;
                    if (t.closest("[data-et]")) {
                      const r = ev.currentTarget.getBoundingClientRect();
                      const near = ev.clientX - r.left <= 8 || r.right - ev.clientX <= 8 || ev.clientY - r.top <= 8 || r.bottom - ev.clientY <= 8;
                      if (near) startLabelDrag(i, ev);
                      return;
                    }
                    startLabelDrag(i, ev);
                  }}
                  style={{ left: g.lx - box.w / 2 + off.x, top: g.ly - box.h / 2 + off.y, width: box.w, minHeight: box.h }}>
                  <div data-et="label" contentEditable suppressContentEditableWarning
                    className="text-[10px] font-semibold text-slate-700 text-center whitespace-pre-wrap break-words outline-none focus:ring-2 focus:ring-sky-300 rounded-sm cursor-text"
                    onBlur={(ev) => { const v = norm(ev.currentTarget.innerText); setEdges((prev) => prev.map((it, j) => j === i ? { ...it, label: v } : it)); }}>
                    {e.label}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
