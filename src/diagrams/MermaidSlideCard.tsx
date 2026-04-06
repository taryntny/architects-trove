import { useEffect, useRef, useState } from 'react';
import { ensureMermaidInitialized } from '../lib/mermaidInit';

type Props = {
  title: string;
  sourceNote: string;
  definition: string;
};

function newRenderId(instanceKey: string): string {
  const c = globalThis.crypto;
  const suffix =
    c && typeof c.randomUUID === 'function'
      ? c.randomUUID()
      : `${Date.now()}-${Math.random().toString(36).slice(2, 11)}`;
  return `mmd-${instanceKey}-${suffix}`;
}

/** Mermaid diagram scaled to container width (no inner scroll). */
export function MermaidSlideCard({ title, sourceNote, definition }: Props) {
  // Stable per-mount id (avoid useId: breaks with duplicate React or some SES / extension sandboxes).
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
    host.innerHTML = '';

    if (!definition.trim()) {
      setError('No diagram definition (empty mermaid block).');
      return;
    }

    const run = async () => {
      try {
        const { default: mermaid } = await import('mermaid');
        ensureMermaidInitialized(mermaid);
        const renderId = newRenderId(instanceKey);
        const { svg, bindFunctions } = await mermaid.render(renderId, definition);
        if (cancelled || !hostRef.current) return;
        hostRef.current.innerHTML = svg;
        const svgEl = hostRef.current.querySelector('svg');
        if (svgEl) {
          svgEl.setAttribute('width', '100%');
          svgEl.removeAttribute('height');
          svgEl.style.maxWidth = '100%';
          svgEl.style.height = 'auto';
        }
        bindFunctions?.(hostRef.current);
      } catch (e) {
        if (!cancelled) {
          setError(e instanceof Error ? e.message : String(e));
        }
      }
    };

    void run();

    return () => {
      cancelled = true;
    };
  }, [definition, instanceKey]);

  return (
    <section className="w-full max-w-[1280px] mx-auto mb-12 px-2">
      <h2 className="text-xl font-bold text-slate-800 tracking-tight">{title}</h2>
      <p className="text-sm text-slate-500 mt-1 mb-3">{sourceNote}</p>
      <div className="bg-white border border-slate-200 rounded-xl shadow-lg w-full max-w-[1280px] overflow-visible p-4">
        {error ? (
          <p className="text-red-600 text-sm max-w-prose">Mermaid render error: {error}</p>
        ) : (
          <div
            ref={hostRef}
            className="w-full flex justify-center [&_svg]:w-full [&_svg]:max-w-full [&_svg]:h-auto"
          />
        )}
      </div>
    </section>
  );
}
