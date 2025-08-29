import { useEffect, useMemo, useRef } from "react";
import { usePdfState, getWorkerApi } from "../core/state";
import { CSS } from "@dnd-kit/utilities";
import {
  DndContext,
  PointerSensor,
  closestCenter,
  useSensor,
  useSensors,
} from "@dnd-kit/core";
import type { DragEndEvent, DragStartEvent } from "@dnd-kit/core";
import { SortableContext, rectSortingStrategy, useSortable } from "@dnd-kit/sortable";

export function PageGrid() {
  const { pages, selectedIds, thumbScale, toggleSelect, movePages } = usePdfState();
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 4 } }));

  const ids = useMemo(() => pages.map((p) => p.id), [pages]);

  const onDragStart = (_e: DragStartEvent) => {};

  const onDragEnd = (e: DragEndEvent) => {
    const { active, over } = e;
    if (!over) return;
    const fromIndex = ids.indexOf(String(active.id));
    const toIndex = ids.indexOf(String(over.id));
    if (fromIndex === -1 || toIndex === -1 || fromIndex === toIndex) return;
    // if multiple selected and active is selected, move the group
    const selected = Array.from(selectedIds);
    const groupIds = selected.includes(String(active.id)) ? selected : [String(active.id)];
    movePages(groupIds, toIndex);
  };

  return (
    <div className="grid-wrap">
      <DndContext sensors={sensors} collisionDetection={closestCenter} onDragStart={onDragStart} onDragEnd={onDragEnd}>
        <SortableContext items={ids} strategy={rectSortingStrategy}>
          <div className="page-grid" style={{ gridTemplateColumns: `repeat(auto-fill, minmax(${thumbScale}px, 1fr))` }}>
            {pages.map((p) => (
              <PageThumb key={p.id} id={p.id} docId={p.docId} pageIndex={p.pageIndex} selected={p.selected} rotation={p.rotation} width={thumbScale} onClick={(multi) => toggleSelect(p.id, multi)} />
            ))}
          </div>
        </SortableContext>
      </DndContext>
    </div>
  );
}

function PageThumb({ id, docId, pageIndex, selected, rotation, width, onClick }: {
  id: string;
  docId: string;
  pageIndex: number;
  selected: boolean;
  rotation: number;
  width: number;
  onClick: (multi: boolean) => void;
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id });
  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  } as React.CSSProperties;

  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    let cancelled = false;
    const run = async () => {
      
      try {
        const bmp = await getWorkerApi().renderThumb(docId, pageIndex, width);
        if (cancelled) return;
        const canvas = canvasRef.current;
        if (!canvas) return;
        canvas.width = bmp.width;
        canvas.height = bmp.height;
        const ctx = canvas.getContext("2d");
        if (!ctx) return;
        ctx.save();
        // rotation preview
        if (rotation !== 0) {
          const rad = (rotation * Math.PI) / 180;
          const cx = bmp.width / 2;
          const cy = bmp.height / 2;
          canvas.width = bmp.height;
          canvas.height = bmp.width;
          ctx.translate(canvas.width / 2, canvas.height / 2);
          ctx.rotate(rad);
          ctx.drawImage(bmp, -cx, -cy);
        } else {
          ctx.drawImage(bmp, 0, 0);
        }
        ctx.restore();
      } finally {
      }
    };
    run();
    return () => {
      cancelled = true;
    };
  }, [docId, pageIndex, width, rotation]);

  return (
    <div
      ref={setNodeRef}
      className={`thumb ${selected ? "selected" : ""} ${isDragging ? "dragging" : ""}`}
      style={style}
      onClick={(e) => onClick(e.metaKey || e.ctrlKey)}
      {...attributes}
      {...listeners}
    >
      <canvas ref={canvasRef} style={{ width: width, height: "auto" }} />
      <div className="thumb-meta">p.{pageIndex + 1}</div>
    </div>
  );
}
