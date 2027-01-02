"use client";

import { useTranslations } from "next-intl";
import type { Locale } from "@/config/i18n";
import type { CandleSeries } from "@/types/market";
import { useCandleChart } from "./use-candle-chart";

type Props = {
  series: CandleSeries;
  locale: Locale;
};

export function CandleChart({ series, locale }: Props) {
  const t = useTranslations("analysis");
  const { containerRef } = useCandleChart(series, locale);

  return (
    <div
      ref={containerRef}
      dir="ltr"
      role="img"
      aria-label={t("chart")}
      className="h-full w-full"
    />
  );
}
