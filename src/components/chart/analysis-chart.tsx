import {
  ChevronsRight,
  Maximize,
  Minimize,
  ZoomIn,
  ZoomOut,
  type LucideIcon,
} from "lucide-react";
import { useTranslations } from "next-intl";
import { useEffect, type ReactNode } from "react";
import type { Locale } from "@/config/i18n";
import type { CandleSeries } from "@/types/market";
import { DrawingToolbar } from "./drawing-toolbar";
import { useCandleChart } from "./use-candle-chart";
import { useDrawings } from "./use-drawings";
import { useRotatedPointer } from "./use-rotated-pointer";

const ANIMATION_DURATION = 200;

type Props = {
  /** Drawings are kept separately for each id. */
  id: string;
  series: CandleSeries;
  locale: Locale;
  isRotated: boolean;
  /** Shows nothing but the chart. */
  isFullscreen: boolean;
  onToggleFullscreen: () => void;
  status: ReactNode;
};

export function AnalysisChart({
  id,
  series,
  locale,
  isRotated,
  isFullscreen,
  onToggleFullscreen,
  status,
}: Props) {
  const t = useTranslations("analysis");
  const { chart, containerRef } = useCandleChart(series, locale);
  const drawings = useDrawings(chart, id);
  const { activeTool, hasSelection, toggleTool, removeSelected } = drawings;

  useRotatedPointer(chart, isRotated);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape" && activeTool) {
        event.preventDefault();
        toggleTool(activeTool);
      } else if (event.key === "Delete" && hasSelection) {
        removeSelected();
      }
    };

    // Before the screen's own listener, which closes it on Escape.
    window.addEventListener("keydown", handleKeyDown, true);

    return () => window.removeEventListener("keydown", handleKeyDown, true);
  });

  const zoom = (scale: number) =>
    chart?.zoomAtCoordinate(scale, undefined, ANIMATION_DURATION);

  return (
    <div
      dir="ltr"
      className="flex min-h-0 flex-1 flex-col-reverse @xl:flex-row"
    >
      {!isFullscreen && <DrawingToolbar drawings={drawings} />}

      <div className="relative flex min-h-0 min-w-0 flex-1 flex-col">
        <div
          ref={containerRef}
          role="img"
          aria-label={t("chart")}
          className="min-h-0 flex-1"
        />

        {isFullscreen ? (
          // In the corner between the two axes, where the chart draws nothing.
          <div className="absolute right-0 bottom-0">
            <ChartButton
              icon={Minimize}
              label={t("exitFullscreen")}
              onClick={onToggleFullscreen}
            />
          </div>
        ) : (
          <div className="flex shrink-0 items-center px-1">
            <ChartButton
              icon={ZoomOut}
              label={t("zoomOut")}
              onClick={() => zoom(0.7)}
            />
            <ChartButton
              icon={ZoomIn}
              label={t("zoomIn")}
              onClick={() => zoom(1.4)}
            />
            <ChartButton
              icon={ChevronsRight}
              label={t("showLatest")}
              onClick={() => chart?.scrollToRealTime(ANIMATION_DURATION)}
            />
            <p
              dir="auto"
              role="status"
              className="flex-1 px-2 text-center text-xs text-(--tab-inactive-fg)"
            >
              {activeTool ? t(`hints.${activeTool}`) : status}
            </p>
            <ChartButton
              icon={Maximize}
              label={t("fullscreen")}
              onClick={onToggleFullscreen}
            />
          </div>
        )}
      </div>
    </div>
  );
}

type ChartButtonProps = {
  icon: LucideIcon;
  label: string;
  onClick: () => void;
};

function ChartButton({ icon: Icon, label, onClick }: ChartButtonProps) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      onClick={onClick}
      className="p-2.5"
    >
      <Icon className="size-5" />
    </button>
  );
}
