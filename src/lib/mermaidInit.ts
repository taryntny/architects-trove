import type { Mermaid } from 'mermaid';

let initialized = false;

/** Single init for all Mermaid renders (neutral theme, readable on slides). */
export function ensureMermaidInitialized(mermaid: Mermaid): void {
  if (initialized) return;
  mermaid.initialize({
    startOnLoad: false,
    theme: 'neutral',
    fontFamily: 'ui-sans-serif, system-ui, sans-serif, "Apple Color Emoji", "Segoe UI Emoji"',
    flowchart: {
      htmlLabels: true,
      curve: 'basis',
      padding: 10,
      nodeSpacing: 50,
      rankSpacing: 55,
      useMaxWidth: true,
    },
    themeVariables: {
      fontSize: '13px',
    },
  });
  initialized = true;
}
