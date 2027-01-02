import type { DeepPartial, Styles } from "klinecharts";

// Each pair of candle colors also stays distinguishable for color-blind users.
const themes = {
  light: {
    up: "#089981",
    down: "#f23645",
    lastUp: "#067d69",
    lastDown: "#d01f30",
    lastText: "#ffffff",
    text: "#475569",
    grid: "#e2e8f0",
    border: "#cbd5e1",
    crosshair: "#64748b",
  },
  dark: {
    up: "#26a69a",
    down: "#ef5350",
    lastUp: "#26a69a",
    lastDown: "#ef5350",
    lastText: "#020617",
    text: "#94a3b8",
    grid: "#111a2e",
    border: "#1e293b",
    crosshair: "#94a3b8",
  },
};

export const drawingColor = "#2563eb";

export function isTouchScreen() {
  return window.matchMedia("(pointer: coarse)").matches;
}

export function getChartStyles(
  theme: "light" | "dark",
  fontFamily: string,
): DeepPartial<Styles> {
  const colors = themes[theme];
  // The pale ring is part of the handle, so on a touch screen it is as wide as a fingertip.
  const handleRing = isTouchScreen() ? 11 : 4;
  const axis = {
    axisLine: { color: colors.border },
    tickLine: { show: false },
    tickText: { color: colors.text, family: fontFamily },
  };
  const grid = { style: "solid", color: colors.grid } as const;
  const crosshair = {
    line: { color: colors.crosshair },
    text: {
      family: fontFamily,
      color: "#ffffff",
      borderColor: "#334155",
      backgroundColor: "#334155",
    },
  };
  const extreme = { color: colors.text, textFamily: fontFamily };

  return {
    grid: { horizontal: grid, vertical: grid },
    candle: {
      bar: {
        upColor: colors.up,
        upBorderColor: colors.up,
        upWickColor: colors.up,
        downColor: colors.down,
        downBorderColor: colors.down,
        downWickColor: colors.down,
        noChangeColor: colors.text,
        noChangeBorderColor: colors.text,
        noChangeWickColor: colors.text,
      },
      priceMark: {
        high: extreme,
        low: extreme,
        last: {
          upColor: colors.lastUp,
          downColor: colors.lastDown,
          noChangeColor: colors.text,
          text: { color: colors.lastText, family: fontFamily },
        },
      },
      tooltip: {
        title: { show: false },
        legend: {
          color: colors.text,
          family: fontFamily,
          size: 11,
          marginTop: 2,
          marginRight: 6,
          marginBottom: 2,
          marginLeft: 4,
        },
      },
    },
    xAxis: axis,
    yAxis: axis,
    crosshair: { horizontal: crosshair, vertical: crosshair },
    overlay: {
      point: {
        color: drawingColor,
        activeColor: drawingColor,
        borderColor: `${drawingColor}33`,
        activeBorderColor: `${drawingColor}33`,
        borderSize: handleRing,
        activeBorderSize: handleRing,
      },
      line: { color: drawingColor, size: 2 },
      rect: { color: `${drawingColor}33` },
      text: { backgroundColor: drawingColor, family: fontFamily },
    },
  };
}
