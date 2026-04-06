export type DiagramType =
  | 'mermaid'
  | 'svg-aws-overview'
  | 'svg-aws-bezier'
  | 'svg-complaint'
  | 'svg-gcp';

export interface DiagramConfig {
  id: string;
  title: string;
  /** Optional subtitle / description shown below the title in the tab header. */
  caption?: string;
  type: DiagramType;
  /** Required when type === 'mermaid'. Filename relative to the workspace folder in public/. */
  file?: string;
}

export interface WorkspaceManifest {
  name: string;
  diagrams: DiagramConfig[];
}

export interface LoadedDiagram extends DiagramConfig {
  /** Mermaid definition string. Set after fetching the .mmd file for mermaid type diagrams. */
  definition?: string;
}

export interface WorkspaceData {
  id: string;
  name: string;
  diagrams: LoadedDiagram[];
}
