import type { Chart, Overlay, OverlayCreate, Point } from "klinecharts";
import { useEffect, useEffectEvent, useState } from "react";
import {
  loadDrawings,
  saveDrawings,
  type Drawing,
  type DrawingPoint,
} from "@/lib/chart/drawing-storage";
import type { DrawingTool } from "@/lib/chart/drawing-tools";

/** Draws on a chart and keeps the drawings in the browser, separately for each chartId. */
export function useDrawings(chart: Chart | null, chartId: string) {
  const [drawings, setDrawings] = useState(() => loadDrawings(chartId));
  const [clearedDrawings, setClearedDrawings] = useState<Drawing[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [unfinished, setUnfinished] = useState<{
    id: string;
    tool: DrawingTool;
  } | null>(null);

  const updateDrawings = (update: (drawings: Drawing[]) => Drawing[]) => {
    const newDrawings = update(loadDrawings(chartId));

    saveDrawings(chartId, newDrawings);
    setDrawings(newDrawings);
  };

  const addOverlay = (chart: Chart, overlay: OverlayCreate) => {
    const setLock = ({ id }: Overlay, lock: boolean) =>
      chart.overrideOverlay({ id, lock });
    const save = ({ id, name, points }: Overlay) => {
      const drawing = {
        id,
        name,
        points: points.map((point) => toDrawingPoint(chart, point)),
      };

      updateDrawings((drawings) => [
        ...drawings.filter((item) => item.id !== id),
        drawing,
      ]);
    };

    chart.createOverlay({
      ...overlay,
      mode: "weak_magnet",
      // Otherwise scrolling the chart with a finger would drag the drawings along.
      // They can be moved once they are selected, or right away with a mouse.
      lock: true,
      onMouseEnter: ({ overlay }) => setLock(overlay, false),
      onClick: ({ overlay }) => {
        setLock(overlay, false);
        setSelectedId(overlay.id);
      },
      onDeselected: ({ overlay }) => {
        setLock(overlay, true);
        setSelectedId((id) => (id === overlay.id ? null : id));
      },
      // The default is to remove the drawing.
      onRightClick: ({ preventDefault }) => preventDefault?.(),
      onDrawEnd: ({ overlay }) => {
        setUnfinished(null);
        setClearedDrawings([]);
        setSelectedId(overlay.id);
        save(overlay);
      },
      onPressedMoveEnd: ({ overlay }) => save(overlay),
      onRemoved: ({ overlay }) => {
        setUnfinished(null);
        setSelectedId(null);
        updateDrawings((drawings) =>
          drawings.filter((item) => item.id !== overlay.id),
        );
      },
    });
  };

  const addDrawings = (chart: Chart, drawings: Drawing[]) => {
    for (const { id, name, points } of drawings) {
      addOverlay(chart, {
        id,
        name,
        points: points.map((point) => toChartPoint(chart, point)),
      });
    }
  };

  const showSavedDrawings = useEffectEvent((chart: Chart) =>
    addDrawings(chart, drawings),
  );

  useEffect(() => {
    if (chart) {
      showSavedDrawings(chart);
    }
  }, [chart]);

  return {
    activeTool: unfinished?.tool,
    hasSelection: selectedId !== null,
    canClear: drawings.length > 0,
    canRestore: clearedDrawings.length > 0,

    toggleTool(tool: DrawingTool) {
      if (unfinished) {
        chart?.removeOverlay({ id: unfinished.id });
      }

      if (chart && unfinished?.tool !== tool) {
        const id = Date.now().toString(36);

        setUnfinished({ id, tool });
        addOverlay(chart, { id, name: tool });
      }
    },

    removeSelected() {
      if (selectedId) {
        chart?.removeOverlay({ id: selectedId });
      }
    },

    clear() {
      setClearedDrawings(drawings);
      chart?.removeOverlay();
    },

    restore() {
      if (chart) {
        addDrawings(chart, clearedDrawings);
        updateDrawings((drawings) => [...drawings, ...clearedDrawings]);
        setClearedDrawings([]);
      }
    },
  };
}

// A drawing can reach outside the candles of an interval. There the chart counts as if
// the market never closes, so these points are placed by the average time between candles.

function toChartPoint(chart: Chart, { timestamp, value }: DrawingPoint) {
  const { first, last, lastIndex, spacing } = getTimeScale(chart);

  if (timestamp < first) {
    return { dataIndex: Math.round((timestamp - first) / spacing), value };
  }

  if (timestamp > last) {
    const distance = Math.round((timestamp - last) / spacing);

    return { dataIndex: lastIndex + distance, value };
  }

  return { timestamp, value };
}

function toDrawingPoint(
  chart: Chart,
  { dataIndex = 0, timestamp, value = 0 }: Partial<Point>,
): DrawingPoint {
  const { first, last, lastIndex, spacing } = getTimeScale(chart);

  if (timestamp !== undefined && timestamp >= first && timestamp <= last) {
    return { timestamp, value };
  }

  return {
    timestamp:
      dataIndex < 0
        ? first + dataIndex * spacing
        : last + (dataIndex - lastIndex) * spacing,
    value,
  };
}

function getTimeScale(chart: Chart) {
  const candles = chart.getDataList();
  const lastIndex = candles.length - 1;
  const first = candles[0].timestamp;
  const last = candles[lastIndex].timestamp;

  return { first, last, lastIndex, spacing: (last - first) / lastIndex };
}
