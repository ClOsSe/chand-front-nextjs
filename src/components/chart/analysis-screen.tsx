"use client";

import { useQuery } from "@tanstack/react-query";
import { RotateCwSquare, X } from "lucide-react";
import { useTranslations } from "next-intl";
import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui";
import type { Locale } from "@/config/i18n";
import { createPriceFormatter, formatCandleLength } from "@/lib/chart/chart-format";
import { candleDurations, candleIntervals } from "@/lib/market/markets";
import { isMarketOpen } from "@/lib/market/trading-hours";
import { getTokenIcon } from "@/lib/price/token-icon";
import { getTokenKey } from "@/lib/price/token-key";
import { cn } from "@/lib/utils";
import { DAY } from "@/lib/utils/time";
import { getDisplayErrorMessage } from "@/services/api-error";
import { marketCandlesQueryOptions } from "@/services/market.queries";
import type { CandleInterval, CandleSeries, Market } from "@/types/market";
import type { Token } from "@/types/price";
import { AnalysisChart } from "./analysis-chart";
import { SegmentedControl } from "./segmented-control";
import { useFullscreen } from "./use-fullscreen";

type Props = {
  token: Token;
  market: Market;
  /** The chart of the app's own prices. */
  appSeries: CandleSeries;
  locale: Locale;
  onClose: () => void;
};

/** Expects its own entry in the browser history, so that the back button closes only this screen. */
export function AnalysisScreen({
  token,
  market,
  appSeries,
  locale,
  onClose,
}: Props) {
  const t = useTranslations("analysis");
  const tErrors = useTranslations("auth");
  const [tab, setTab] = useState<"global" | "app">("global");
  const [candleInterval, setCandleInterval] = useState<CandleInterval>("1d");
  const [isRotated, setIsRotated] = useState(false);
  const { isFullscreen, toggleFullscreen } = useFullscreen();
  const isClosing = useRef(false);
  const isGlobal = tab === "global";
  const { data, error, dataUpdatedAt, isFetching, refetch } = useQuery({
    ...marketCandlesQueryOptions(market.id, candleInterval),
    enabled: isGlobal,
  });

  const close = () => {
    // A second click before the browser has gone back would leave the app.
    if (!isClosing.current) {
      isClosing.current = true;
      window.history.back();
    }
  };

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape" || event.defaultPrevented) {
        return;
      }

      if (isFullscreen) {
        toggleFullscreen();
      } else {
        close();
      }
    };

    window.addEventListener("popstate", onClose);
    window.addEventListener("keydown", handleKeyDown);

    return () => {
      window.removeEventListener("popstate", onClose);
      window.removeEventListener("keydown", handleKeyDown);
    };
  });

  const globalSeries: CandleSeries = {
    candles: data ?? [],
    duration: candleDurations[candleInterval],
    pricePrecision: market.pricePrecision,
    // Every trading day is stored at midnight UTC.
    timeZone: candleDurations[candleInterval] < DAY ? undefined : "UTC",
  };
  const series = isGlobal ? globalSeries : appSeries;
  const chartId = isGlobal ? `market-${market.id}` : `app-${getTokenKey(token)}`;
  const lastPrice = series.candles.at(-1)?.close.toFixed(series.pricePrecision);
  const title = locale === "fa" ? token.fa : token.en;
  const tokenIcon = getTokenIcon(token);

  const getStatus = () => {
    if (!isGlobal) {
      return t("candleLength", {
        length: formatCandleLength(series.duration, locale),
      });
    }

    const time = new Intl.DateTimeFormat(locale, { timeStyle: "medium" }).format(
      dataUpdatedAt,
    );

    if (error) {
      return <span className="text-red-500">{t("updateFailed", { time })}</span>;
    }

    return isMarketOpen(market, dataUpdatedAt)
      ? t("source", { time })
      : t("marketClosed");
  };

  return (
    <section
      role="dialog"
      aria-modal="true"
      aria-label={`${t("open")} ${title}`}
      className={cn(
        "@container-size fixed inset-0 z-60 flex touch-none flex-col bg-(--background) text-(--foreground) select-none",
        isRotated &&
          "portrait:inset-auto portrait:top-0 portrait:left-0 portrait:h-[100dvw] portrait:w-[100dvh] portrait:origin-top-left portrait:translate-x-[100dvw] portrait:rotate-90",
      )}
    >
      <header
        className={cn(
          "flex shrink-0 flex-col gap-2 border-b border-(--border) p-2 @3xl:flex-row @3xl:items-center",
          isFullscreen && "hidden",
        )}
      >
        <div className="flex min-w-0 flex-1 items-center gap-2">
          <button
            type="button"
            autoFocus
            aria-label={t("close")}
            onClick={close}
            className="p-2"
          >
            <X className="size-6" />
          </button>
          <div
            className="size-8 shrink-0 rounded-full bg-white bg-cover bg-center ring-1 ring-(--border)"
            style={{ backgroundImage: `url("${tokenIcon.src}")` }}
          />
          <div className="min-w-0">
            <h2 className="truncate font-bold">{title}</h2>
            <p dir="ltr" className="truncate text-xs text-(--tab-inactive-fg)">
              {isGlobal ? market.pair : `${token.ab.toUpperCase()} - ${token.ty}`}
            </p>
          </div>
          <p dir="ltr" className="ms-auto text-lg font-bold tabular-nums">
            {lastPrice && createPriceFormatter(locale)(lastPrice)}
          </p>
          <button
            type="button"
            aria-label={t("rotate")}
            title={t("rotate")}
            aria-pressed={isRotated}
            onClick={() => setIsRotated(!isRotated)}
            className="p-2 landscape:hidden"
          >
            <RotateCwSquare className="size-6" />
          </button>
        </div>

        <div className="flex flex-col gap-2 @lg:flex-row">
          <SegmentedControl
            label={t("market")}
            options={[
              { value: "global", label: t("globalMarket") },
              { value: "app", label: t("appPrice") },
            ]}
            value={tab}
            onChange={setTab}
          />
          {isGlobal && (
            <SegmentedControl
              label={t("interval")}
              options={candleIntervals.map((value) => ({
                value,
                label: t(`intervals.${value}`),
              }))}
              value={candleInterval}
              onChange={setCandleInterval}
            />
          )}
        </div>
      </header>

      {series.candles.length > 1 ? (
        <AnalysisChart
          key={`${chartId}-${series.duration}`}
          id={chartId}
          series={series}
          locale={locale}
          isRotated={isRotated}
          isFullscreen={isFullscreen}
          onToggleFullscreen={toggleFullscreen}
          status={getStatus()}
        />
      ) : (
        <div className="flex flex-1 flex-col items-center justify-center gap-4 p-6 text-center">
          {isGlobal && error ? (
            <>
              <p>{getDisplayErrorMessage(error, tErrors)}</p>
              <Button disabled={isFetching} onClick={() => refetch()}>
                {t("tryAgain")}
              </Button>
            </>
          ) : (
            <p>{t(isGlobal ? "loading" : "notEnoughPrices")}</p>
          )}
        </div>
      )}
    </section>
  );
}
