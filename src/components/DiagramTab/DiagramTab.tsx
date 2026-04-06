import { useRef, useState } from "react";
import type { LoadedDiagram } from "../../types/diagram";
import { DiagramHeader } from "./DiagramHeader";
import { DiagramCanvas } from "./DiagramCanvas";
import { MermaidEditor } from "../MermaidDiagram/MermaidEditor";

type Props = {
  diagram: LoadedDiagram;
};

export function DiagramTab({ diagram }: Props) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [isEditing, setIsEditing] = useState(false);
  const [liveDefinition, setLiveDefinition] = useState<string | undefined>(undefined);

  const effectiveDefinition = liveDefinition ?? diagram.definition;

  return (
    <div className="flex flex-col w-full flex-1 min-h-0">
      <DiagramHeader
        diagram={{ ...diagram, definition: effectiveDefinition }}
        containerRef={containerRef}
        onEditClick={diagram.type === "mermaid" ? () => setIsEditing((v) => !v) : undefined}
        isEditing={isEditing}
      />

      <div className="flex flex-1 gap-4 min-h-0 overflow-hidden">
        {/* Main diagram area */}
        <div className="flex-1 min-w-0 overflow-auto">
          <DiagramCanvas
            diagram={diagram}
            liveDefinition={liveDefinition}
            containerRef={containerRef}
          />
        </div>

        {/* Editor side drawer — slides in from right when editing */}
        {isEditing && diagram.type === "mermaid" && (
          <div className="w-[420px] shrink-0 rounded-xl border border-slate-200 bg-white shadow-lg flex flex-col overflow-hidden" style={{ maxHeight: "calc(100vh - 10rem)" }}>
            <MermaidEditor
              definition={effectiveDefinition ?? ""}
              diagramId={diagram.id}
              onChange={(def) => setLiveDefinition(def)}
              onClose={() => setIsEditing(false)}
            />
          </div>
        )}
      </div>
    </div>
  );
}
