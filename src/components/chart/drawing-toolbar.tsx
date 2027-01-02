import {
  AlignJustify,
  Eraser,
  Minus,
  MoveUpRight,
  Pencil,
  Slash,
  Tag,
  Trash2,
  Undo2,
  type LucideIcon,
} from "lucide-react";
import { useTranslations } from "next-intl";
import { drawingTools, type DrawingTool } from "@/lib/chart/drawing-tools";
import { cn } from "@/lib/utils";
import type { useDrawings } from "./use-drawings";

const toolIcons: Record<DrawingTool, LucideIcon> = {
  segment: Slash,
  rayLine: MoveUpRight,
  priceLevel: Minus,
  priceTag: Tag,
  fibonacci: AlignJustify,
  brush: Pencil,
};

type Props = {
  drawings: ReturnType<typeof useDrawings>;
};

export function DrawingToolbar({ drawings }: Props) {
  const t = useTranslations("analysis");

  return (
    <div
      role="toolbar"
      aria-label={t("drawingTools")}
      className="flex shrink-0 border-t border-(--border) p-1 @lg:w-16 @lg:flex-col @lg:border-t-0 @lg:border-r"
    >
      {drawingTools.map((tool) => (
        <ToolbarButton
          key={tool}
          icon={toolIcons[tool]}
          label={t(`tools.${tool}`)}
          aria-pressed={drawings.activeTool === tool}
          onClick={() => drawings.toggleTool(tool)}
        />
      ))}
      <ToolbarButton
        icon={Trash2}
        label={t("delete")}
        disabled={!drawings.hasSelection}
        onClick={drawings.removeSelected}
      />
      {drawings.canRestore ? (
        <ToolbarButton
          icon={Undo2}
          label={t("undo")}
          onClick={drawings.restore}
        />
      ) : (
        <ToolbarButton
          icon={Eraser}
          label={t("clear")}
          disabled={!drawings.canClear}
          onClick={drawings.clear}
        />
      )}
    </div>
  );
}

type ToolbarButtonProps = React.ComponentProps<"button"> & {
  icon: LucideIcon;
  label: string;
};

function ToolbarButton({ icon: Icon, label, ...props }: ToolbarButtonProps) {
  return (
    <button
      type="button"
      title={label}
      className={cn(
        "flex min-h-0 min-w-0 flex-1 flex-col items-center justify-center gap-0.5 rounded-lg py-1.5 text-[11px] leading-none whitespace-nowrap @lg:max-h-14 @lg:py-0",
        "disabled:opacity-40 aria-pressed:bg-blue-600 aria-pressed:text-white",
      )}
      {...props}
    >
      <Icon className="size-5 shrink-0" />
      {/* A small phone held sideways has no room for it. */}
      <span className="@lg:[@container(max-height:22rem)]:sr-only">{label}</span>
    </button>
  );
}
