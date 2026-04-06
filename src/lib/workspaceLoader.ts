import type { LoadedDiagram, WorkspaceData, WorkspaceManifest } from '../types/diagram';

/** Resolves a path under /public/workspaces/ at runtime. */
function workspacePath(path: string): string {
  return `${import.meta.env.BASE_URL}workspaces/${path}`;
}

/** Adds a cache-busting query so Pages/CDN and browser revalidate workspace files. */
function freshUrl(url: string): string {
  const sep = url.includes('?') ? '&' : '?';
  return `${url}${sep}v=${Date.now()}`;
}

/** Returns the list of available workspace IDs from public/workspaces/index.json. */
export async function listWorkspaces(): Promise<string[]> {
  try {
    const res = await fetch(freshUrl(workspacePath('index.json')), { cache: 'no-store' });
    if (!res.ok) return ['demo'];
    const data = (await res.json()) as { workspaces: string[] };
    return Array.isArray(data.workspaces) && data.workspaces.length > 0
      ? data.workspaces
      : ['demo'];
  } catch {
    return ['demo'];
  }
}

/** Loads a workspace manifest and all referenced .mmd files. */
export async function loadWorkspace(workspaceId: string): Promise<WorkspaceData> {
  const manifestUrl = workspacePath(`${workspaceId}/manifest.json`);
  const res = await fetch(freshUrl(manifestUrl), { cache: 'no-store' });
  if (!res.ok) {
    throw new Error(`Workspace "${workspaceId}" not found (${res.status}).`);
  }
  const manifest = (await res.json()) as WorkspaceManifest;

  const diagrams: LoadedDiagram[] = await Promise.all(
    manifest.diagrams.map(async (cfg) => {
      if (cfg.type !== 'mermaid' || !cfg.file) {
        return { ...cfg };
      }
      try {
        const mmdUrl = workspacePath(`${workspaceId}/${cfg.file}`);
        const mmdRes = await fetch(freshUrl(mmdUrl), { cache: 'no-store' });
        if (!mmdRes.ok) throw new Error(`${mmdRes.status}`);
        const definition = await mmdRes.text();
        return { ...cfg, definition };
      } catch (e) {
        return {
          ...cfg,
          definition: `%% Error loading ${cfg.file}: ${e instanceof Error ? e.message : String(e)} %%`,
        };
      }
    }),
  );

  return { id: workspaceId, name: manifest.name, diagrams };
}
