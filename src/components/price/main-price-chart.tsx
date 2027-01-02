"use client";

import type { Locale } from "@/config/i18n";
import type { Token } from "@/types/price";
import { ChartCandlestick, X } from "lucide-react";
import { useTranslations } from "next-intl";
import dynamic from "next/dynamic";
import { useMemo, useState } from "react";
import { Button } from "@/components/ui";
import { formatCandleLength } from "@/lib/chart/chart-format";
import { getTokenMarket } from "@/lib/market/markets";
import { toPriceCandleSeries } from "@/lib/price/price-candles";
import { getTokenIcon } from "@/lib/price/token-icon";
import PriceSummary from "./price-symmary";

// Loaded when a card is opened, because the chart library is large.
const CandleChart = dynamic(
  () => import("@/components/chart/candle-chart").then((m) => m.CandleChart),
  { ssr: false },
);
const AnalysisScreen = dynamic(
  () =>
    import("@/components/chart/analysis-screen").then((m) => m.AnalysisScreen),
  { ssr: false },
);

type Props = {
  token: Token;
  locale: Locale;
  onClose: () => void;
};

export function MainPriceChart({ token, locale, onClose }: Props) {
  const t = useTranslations("analysis");
  const [isAnalysisOpen, setIsAnalysisOpen] = useState(false);
  const series = useMemo(() => toPriceCandleSeries(token.ps), [token.ps]);
  const market = getTokenMarket(token);
  const tokenIcon = getTokenIcon(token);

  const title = locale === "fa" ? token.fa : token.en;

  const openAnalysis = () => {
    window.history.pushState(null, "");
    setIsAnalysisOpen(true);
  };

  return (
    <>
      <div className="fixed inset-0 z-50 flex items-end bg-black/40 ">
        <button
          className="absolute inset-0 cursor-default"
          onClick={onClose}
          aria-label="Close"
        />

        <section
          dir="ltr"
          className="relative z-10 max-h-dvh w-full overflow-y-auto rounded-t-3xl bg-(--background) p-5 text-(--foreground) shadow-2xl"
        >
          <div className="mb-4 flex items-start justify-between">
            <div className="mx-2 my-8">
              <div
                role="img"
                aria-label={tokenIcon.label}
                title={tokenIcon.label}
                className="block w-8 sm:w-10 aspect-square rounded-full bg-white bg-cover bg-center bg-no-repeat ring-1 ring-(--border)"
                style={{ backgroundImage: `url("${tokenIcon.src}")` }}
              />
              <h2 className="text-xl font-bold">{title}</h2>
              <p className="text-sm text-(--tab-inactive-fg)">
                {token.ab.toUpperCase()} - {token.ty}
              </p>
              <PriceSummary token={token} locale={locale} />
            </div>

            <button onClick={onClose} aria-label="Close">
              <X className="size-6" />
            </button>
          </div>

          {series.candles.length > 1 && (
            <>
              <div className="h-72">
                <CandleChart series={series} locale={locale} />
              </div>
              <p
                dir="auto"
                className="mt-1 text-center text-xs text-(--tab-inactive-fg)"
              >
                {t("candleLength", {
                  length: formatCandleLength(series.duration, locale),
                })}
              </p>
            </>
          )}

          {market && (
            <Button
              size="lg"
              className="mt-4 w-full gap-2"
              onClick={openAnalysis}
            >
              <ChartCandlestick className="size-5" />
              <span>{t("open")}</span>
              <span>{market.pair}</span>
            </Button>
          )}
        </section>
      </div>

      {market && isAnalysisOpen && (
        <AnalysisScreen
          token={token}
          market={market}
          appSeries={series}
          locale={locale}
          onClose={() => setIsAnalysisOpen(false)}
        />
      )}
    </>
  );
}
