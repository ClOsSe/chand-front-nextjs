import {
  getFigureClass,
  registerFigure,
  registerOverlay,
  type Chart,
  type Coordinate,
  type LineAttrs,
  type Overlay,
} from "klinecharts";
import { drawingColor, isTouchScreen } from "./chart-styles";

// "segment", "rayLine" and "brush" come with the library, the others are defined below.
export const drawingTools = [
  "segment",
  "rayLine",
  "priceLevel",
  "priceTag",
  "fibonacci",
  "brush",
] as const;

export type DrawingTool = (typeof drawingTools)[number];

const FIBONACCI_LEVELS = [0, 0.236, 0.382, 0.5, 0.618, 0.786, 1];
const LABEL_DISTANCE = 24;

const Line = getFigureClass<LineAttrs>("line")!;

// The library only takes a tap within 2 pixels of a line, which a finger rarely hits.
registerFigure<LineAttrs>({
  name: "line",
  draw: (ctx, attrs, styles) =>
    new Line({ name: "line", attrs, styles }).draw(ctx),
  checkEventOn: isNearLine,
});

registerOverlay({
  name: "priceLevel",
  totalStep: 2,
  needDefaultPointFigure: true,
  createPointFigures: ({ coordinates: [{ y }], bounding }) => ({
    type: "line",
    attrs: {
      coordinates: [
        { x: 0, y },
        { x: bounding.width, y },
      ],
    },
  }),
  createYAxisFigures: ({ chart, overlay, coordinates: [{ y }] }) => ({
    type: "text",
    attrs: { x: 0, y, text: getPointPrice(chart, overlay), baseline: "middle" },
    ignoreEvent: true,
  }),
});

registerOverlay({
  name: "priceTag",
  totalStep: 2,
  needDefaultPointFigure: true,
  needDefaultXAxisFigure: true,
  createPointFigures: ({ chart, overlay, coordinates, bounding }) => {
    const [{ x, y }] = coordinates;
    const isBelow = y < LABEL_DISTANCE * 2;
    const label = { x, y: isBelow ? y + LABEL_DISTANCE : y - LABEL_DISTANCE };

    return [
      { type: "line", attrs: { coordinates: [{ x, y }, label] } },
      {
        type: "circle",
        attrs: { x, y, r: 4 },
        styles: { color: drawingColor },
      },
      {
        type: "text",
        attrs: {
          ...label,
          text: getPointPrice(chart, overlay),
          align: getLabelAlign(x, bounding.width),
          baseline: isBelow ? "top" : "bottom",
        },
      },
    ];
  },
});

registerOverlay({
  name: "fibonacci",
  totalStep: 3,
  needDefaultPointFigure: true,
  createPointFigures: ({ chart, overlay, coordinates, bounding }) => {
    const [start, end] = coordinates;

    if (!end) {
      return [];
    }

    const [startPrice, endPrice] = overlay.points.map(({ value = 0 }) => value);
    const left = Math.max(0, Math.min(start.x, end.x));
    const { color } = chart.getStyles().yAxis.tickText;

    return FIBONACCI_LEVELS.flatMap((level) => {
      const y = end.y + (start.y - end.y) * level;
      const price = endPrice + (startPrice - endPrice) * level;
      const percent = chart
        .getThousandsSeparator()
        .format((level * 100).toFixed(1));

      return [
        {
          type: "line",
          attrs: {
            coordinates: [
              { x: left, y },
              { x: bounding.width, y },
            ],
          },
          styles: { size: 1 },
        },
        {
          type: "text",
          attrs: {
            x: left,
            y,
            text: `${percent}%  ${formatPrice(chart, price)}`,
            baseline: "bottom",
          },
          styles: { color, backgroundColor: "transparent" },
          ignoreEvent: true,
        },
      ];
    });
  },
});

function getPointPrice(chart: Chart, overlay: Overlay) {
  return formatPrice(chart, overlay.points[0].value ?? 0);
}

function formatPrice(chart: Chart, price: number) {
  const precision = chart.getSymbol()?.pricePrecision;

  return chart.getThousandsSeparator().format(price.toFixed(precision));
}

/** Keeps a label inside the chart when its point is close to an edge. */
function getLabelAlign(x: number, width: number) {
  if (x < 60) {
    return "left";
  }

  return x > width - 60 ? "right" : "center";
}

function isNearLine({ x, y }: Coordinate, { coordinates }: LineAttrs) {
  const maxDistance = isTouchScreen() ? 14 : 5;

  return coordinates.slice(1).some((end, index) => {
    const start = coordinates[index];
    const width = end.x - start.x;
    const height = end.y - start.y;
    const along =
      ((x - start.x) * width + (y - start.y) * height) /
      (width ** 2 + height ** 2 || 1);
    const position = Math.min(1, Math.max(0, along));
    const distance = Math.hypot(
      x - start.x - position * width,
      y - start.y - position * height,
    );

    return distance <= maxDistance;
  });
}
