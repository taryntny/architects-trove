import type { RefObject } from "react";
import { useEffect, useRef, useState } from "react";
import { ensureMermaidInitialized } from "../../lib/mermaidInit";

type Props = {
  definition: string;
  containerRef?: RefObject<HTMLDivElement>;
};

function newRenderId(instanceKey: string): string {
  const c = globalThis.crypto;
  const suffix =
    c && typeof c.randomUUID === "function"
      ? c.randomUUID()
      : `${Date.now()}-${Math.random().toString(36).slice(2, 11)}`;
  return `mmd-${instanceKey}-${suffix}`;
}

export function MermaidDiagram({ definition, containerRef }: Props) {
  const instanceKeyRef = useRef<string | null>(null);
  if (instanceKeyRef.current === null) {
    instanceKeyRef.current = `i${Math.random().toString(36).slice(2, 11)}`;
  }
  const instanceKey = instanceKeyRef.current;

  const hostRef = useRef<HTMLDivElement>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    let cancelled = false;
    setError(null);
    host.innerHTML = "";

    if (!definition.trim()) {
      setError("No diagram definition (empty Mermaid block).");
      return;
    }

    const run = async () => {
      try {
        const { default: mermaid } = await import("mermaid");
        ensureMermaidInitialized(mermaid);
        const renderId = newRenderId(instanceKey);
        const { svg, bindFunctions } = await mermaid.render(renderId, definition);
        if (cancelled || !hostRef.current) return;
        hostRef.current.innerHTML = svg;
        const svgEl = hostRef.current.querySelector("svg");
        if (svgEl) {
          svgEl.setAttribute("width", "100%");
          svgEl.removeAttribute("height");
          svgEl.style.maxWidth = "100%";
          svgEl.style.height = "auto";
        }
        bindFunctions?.(hostRef.current);
      } catch (e) {
        if (!cancelled) {
          setError(e instanceof Error ? e.message : String(e));
        }
      }
    };

    void run();
    return () => { cancelled = true; };
  }, [definition, instanceKey]);

  return (
    <div ref={containerRef} className="w-full bg-white border border-slate-200 rounded-xl shadow-sm overflow-visible p-4">
      {error ? (
        <div className="rounded-lg bg-red-50 border border-red-200 px-4 py-3">
          <p className="text-sm font-semibold text-red-700 mb-1">Mermaid render error</p>
          <pre className="text-xs text-red-600 whitespace-pre-wrap break-words">{error}</pre>
        </div>
      ) : (
        <div
          ref={hostRef}
          className="w-full flex justify-center [&_svg]:w-full [&_svg]:max-w-full [&_svg]:h-auto"
        />
      )}
    </div>
  );
}
