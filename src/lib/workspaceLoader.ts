import type { LoadedDiagram, WorkspaceData, WorkspaceManifest } from '../types/diagram';

/** Resolves a path under /public/workspaces/ at runtime. */
function workspacePath(path: string): string {
  return `${import.meta.env.BASE_URL}workspaces/${path}`;
}

/** Returns the list of available workspace IDs from public/workspaces/index.json. */
export async function listWorkspaces(): Promise<string[]> {
  try {
    const res = await fetch(workspacePath('index.json'));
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
  const res = await fetch(manifestUrl);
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
        const mmdRes = await fetch(mmdUrl);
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
