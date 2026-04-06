import mermaidDocument from '../../mermaid.md?raw';

/**
 * Extracts ```mermaid fenced blocks from the canonical doc (see repo root `mermaid.md`).
 * Order: [0] = §2 Infrastructure, [1] = §3 Data & application flow.
 */
export function extractMermaidBlocks(markdown: string): string[] {
  const blocks: string[] = [];
  const re = /^```mermaid\r?\n([\s\S]*?)^```/gm;
  let m: RegExpExecArray | null;
  while ((m = re.exec(markdown)) !== null) {
    blocks.push(m[1].trim());
  }
  return blocks;
}

function loadBlocks(): { infrastructure: string; dataFlow: string; complaint: string; parseError: string | null } {
  try {
    const raw = typeof mermaidDocument === 'string' ? mermaidDocument : '';
    if (!raw.trim()) {
      return {
        infrastructure: '',
        dataFlow: '',
        complaint: '',
        parseError: 'mermaid.md?raw is empty — check that the file exists at the project root and Vite can read it.',
      };
    }
    const blocks = extractMermaidBlocks(raw);
    if (blocks.length < 2) {
      return {
        infrastructure: '',
        dataFlow: '',
        complaint: '',
        parseError: `mermaid.md: expected at least 2 \\\`\\\`\\\`mermaid blocks, found ${blocks.length}.`,
      };
    }
    return { infrastructure: blocks[0]!, dataFlow: blocks[1]!, complaint: blocks[2] ?? '', parseError: null };
  } catch (e) {
    return {
      infrastructure: '',
      dataFlow: '',
      complaint: '',
      parseError: e instanceof Error ? e.message : String(e),
    };
  }
}

const loaded = loadBlocks();

/** §2 Infrastructure Architecture Diagram — from `mermaid.md` */
export const MERMAID_INFRASTRUCTURE = loaded.infrastructure;

/** §3 Data & Application Flow — from `mermaid.md` */
export const MERMAID_DATA_FLOW = loaded.dataFlow;

/** §4 申訴管理系統架構圖 — from `mermaid.md` */
export const MERMAID_COMPLAINT = loaded.complaint;

/** Set when fenced blocks could not be read (app still mounts; Mermaid cards show the message). */
export const MERMAID_DOC_ERROR = loaded.parseError;
