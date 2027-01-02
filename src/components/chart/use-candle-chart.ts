import { dispose, init, type Chart, type KLineData } from "klinecharts";
import { useTranslations } from "next-intl";
import { useTheme } from "next-themes";
import { useCallback, useEffect, useRef, useState } from "react";
import type { Locale } from "@/config/i18n";
import {
  createDateFormatter,
  createPriceFormatter,
  isolateText,
} from "@/lib/chart/chart-format";
import { getChartStyles } from "@/lib/chart/chart-styles";
import { DAY, MINUTE } from "@/lib/utils/time";
import { useAppSelector } from "@/store/hooks";
import type { CandleSeries } from "@/types/market";

const MIN_CANDLE_WIDTH = 4;
const MAX_CANDLE_WIDTH = 24;
// Room for the prices written at the top of the chart.
const TOP_GAP = 100;
// Empty space after the last candle, to draw towards the future.
const RIGHT_GAP = 32;

/** Only the newest candles may change; to show another series, render with a different key. */
export function useCandleChart(series: CandleSeries, locale: Locale) {
  const { candles, duration, pricePrecision, timeZone } = series;
  const t = useTranslations("analysis");
  const { resolvedTheme } = useTheme();
  const calendarType = useAppSelector((state) => state.settings.calendarType);
  const [chart, setChart] = useState<Chart | null>(null);
  const addCandle = useRef<((candle: KLineData) => void) | null>(null);

  const containerRef = useCallback(
    (container: HTMLDivElement) => {
      const legend = (["open", "high", "low", "close"] as const).map((name) => ({
        title: "",
        value: isolateText(`${t(`prices.${name}`)}: {${name}}`, locale),
      }));

      const newChart = init(container, {
        timezone: timeZone,
        formatter: {
          formatDate: createDateFormatter({
            locale,
            calendarType,
            timeZone,
            hasTime: duration < DAY,
          }),
        },
        thousandsSeparator: { format: createPriceFormatter(locale) },
        decimalFold: { format: String },
        layout: { yAxis: { gap: { top: TOP_GAP } } },
        styles: {
          candle: {
            tooltip: {
              legend: {
                template: [
                  { title: "", value: "{time}" },
                  ...legend,
                  { title: "", value: "{change}" },
                ],
              },
            },
          },
        },
      });

      newChart?.setSymbol({ ticker: "", pricePrecision });
      newChart?.setPeriod(
        duration < DAY
          ? { type: "minute", span: duration / MINUTE }
          : { type: "day", span: duration / DAY },
      );
      setChart(newChart);

      return () => {
        dispose(container);
        setChart(null);
      };
    },
    [calendarType, duration, locale, pricePrecision, t, timeZone],
  );

  useEffect(() => {
    const container = chart?.getDom();

    if (chart && container) {
      const theme = resolvedTheme === "dark" ? "dark" : "light";

      // The chart draws its own text, so it does not get the page's font by itself.
      chart.setStyles(getChartStyles(theme, getComputedStyle(container).fontFamily));
    }
  }, [chart, resolvedTheme]);

  useEffect(() => {
    if (!chart) {
      return;
    }

    const last = chart.getDataList().at(-1);

    if (!last) {
      chart.setDataLoader({
        // The chart changes the list it is given.
        getBars: ({ callback }) => callback([...candles]),
        subscribeBar: ({ callback }) => {
          addCandle.current = callback;
        },
      });
      // The chart measures its price axis in a microtask.
      queueMicrotask(() => showAllCandles(chart));
      return;
    }

    for (const candle of candles) {
      if (candle.timestamp >= last.timestamp) {
        addCandle.current?.(candle);
      }
    }
  }, [candles, chart]);

  return { chart, containerRef };
}

/** Unless there are too many of them: then the newest ones stay at a readable size. */
function showAllCandles(chart: Chart) {
  const width = chart.getSize("candle_pane", "main")?.width ?? 0;
  const candleWidth = (width - RIGHT_GAP) / chart.getDataList().length;

  if (candleWidth >= MIN_CANDLE_WIDTH) {
    chart.setBarSpace(Math.min(candleWidth, MAX_CANDLE_WIDTH));
  }

  chart.setOffsetRightDistance(RIGHT_GAP);
}
