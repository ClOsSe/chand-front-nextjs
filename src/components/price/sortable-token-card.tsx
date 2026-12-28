"use client";

import type { ReactNode } from "react";
import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";

type Props = {
  id: string;
  onClick: () => void;
  children: ReactNode;
};

export function SortableTokenCard({ id, onClick, children }: Props) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id });

  return (
    <article
      ref={setNodeRef}
      style={{ transform: CSS.Translate.toString(transform), transition }}
      onClick={onClick}
      className={[
        "rounded-2xl border border-(--border) p-4 h-35 sm:h-48 shadow-2xl/15 touch-manipulation select-none",
        isDragging
          ? "relative z-10 cursor-grabbing bg-(--background) ring-2 ring-(--tab-inactive-fg)"
          : "cursor-grab",
      ].join(" ")}
      {...attributes}
      {...listeners}
    >
      {children}
    </article>
  );
}
