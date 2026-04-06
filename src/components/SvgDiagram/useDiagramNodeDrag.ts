import type { RefObject } from "react";
import { useCallback, useMemo, useRef, useState } from "react";

export type DiagramNodeWithPosition = { id: string; x: number; y: number };

/**
 * Lets users drag diagram cards; merges x/y into copies of base nodes for edges + layout.
 * Coordinates are in the same pre-scale space as CANVAS_W / node positions.
 */
export function useDiagramNodeDrag<T extends DiagramNodeWithPosition>(
  baseNodes: readonly T[],
  canvasRef: RefObject<HTMLElement>,
  scale: number,
  canvasWidth: number,
  nodeWidth: number,
): {
  placedNodes: T[];
  onNodePointerDown: (id: string, e: React.PointerEvent<HTMLElement>) => void;
} {
  const [layout, setLayout] = useState<Record<string, { x: number; y: number }>>(
    () => Object.fromEntries(baseNodes.map((n) => [n.id, { x: n.x, y: n.y }])),
  );
  const layoutRef = useRef(layout);
  layoutRef.current = layout;

  const placedNodes = useMemo(
    () =>
      baseNodes.map((n) => ({
        ...n,
        x: layout[n.id]?.x ?? n.x,
        y: layout[n.id]?.y ?? n.y,
      })),
    [baseNodes, layout],
  );

  const clientToLogical = useCallback(
    (clientX: number, clientY: number) => {
      const el = canvasRef.current;
      if (!el) return { x: 0, y: 0 };
      const r = el.getBoundingClientRect();
      const s = scale || 1;
      return {
        x: (clientX - r.left) / s,
        y: (clientY - r.top) / s,
      };
    },
    [canvasRef, scale],
  );

  const onNodePointerDown = useCallback(
    (id: string, event: React.PointerEvent<HTMLElement>) => {
      if (event.button !== 0) return;
      event.preventDefault();
      const base = baseNodes.find((n) => n.id === id);
      if (!base) return;
      const cur = layoutRef.current[id] ?? { x: base.x, y: base.y };
      const { x, y } = clientToLogical(event.clientX, event.clientY);
      const grabOx = x - cur.x;
      const grabOy = y - cur.y;

      const onMove = (e: PointerEvent) => {
        const { x: lx, y: ly } = clientToLogical(e.clientX, e.clientY);
        const nx = Math.max(0, Math.min(canvasWidth - nodeWidth, lx - grabOx));
        const ny = Math.max(0, ly - grabOy);
        setLayout((prev) => ({ ...prev, [id]: { x: nx, y: ny } }));
      };
      const onUp = () => {
        document.removeEventListener("pointermove", onMove);
        document.removeEventListener("pointerup", onUp);
        document.removeEventListener("pointercancel", onUp);
      };
      document.addEventListener("pointermove", onMove);
      document.addEventListener("pointerup", onUp);
      document.addEventListener("pointercancel", onUp);
    },
    [baseNodes, canvasWidth, clientToLogical, nodeWidth],
  );

  return { placedNodes, onNodePointerDown };
}
