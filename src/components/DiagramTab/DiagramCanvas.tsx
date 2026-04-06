import type { RefObject } from "react";
import type { LoadedDiagram } from "../../types/diagram";
import { MermaidDiagram } from "../MermaidDiagram/MermaidDiagram";
import { AwsIconArchitectureOverview } from "../../diagrams/AwsIconArchitectureOverview";
import { AwsIconArchitectureBezier } from "../../diagrams/AwsIconArchitectureBezier";
import { ComplaintArchitectureDiagram } from "../../diagrams/ComplaintArchitectureDiagram";
import { GcpIconArchitecture } from "../../diagrams/GcpIconArchitecture";

type Props = {
  diagram: LoadedDiagram;
  /** Live definition — may differ from diagram.definition when the user edits in-browser. */
  liveDefinition?: string;
  containerRef: RefObject<HTMLDivElement>;
};

export function DiagramCanvas({ diagram, liveDefinition, containerRef }: Props) {
  switch (diagram.type) {
    case "mermaid":
      return (
        <MermaidDiagram
          definition={liveDefinition ?? diagram.definition ?? ""}
          containerRef={containerRef}
        />
      );
    case "svg-aws-overview":
      return <AwsIconArchitectureOverview containerRef={containerRef} />;
    case "svg-aws-bezier":
      return <AwsIconArchitectureBezier containerRef={containerRef} />;
    case "svg-complaint":
      return <ComplaintArchitectureDiagram containerRef={containerRef} />;
    case "svg-gcp":
      return <GcpIconArchitecture containerRef={containerRef} />;
    default:
      return (
        <div className="rounded-xl border border-slate-200 bg-slate-50 p-8 text-center text-sm text-slate-500">
          Unknown diagram type: <code className="font-mono">{diagram.type}</code>
        </div>
      );
  }
}
