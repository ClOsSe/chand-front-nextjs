"use client";

import type { Locale } from "@/config/i18n";
import type { Token } from "@/types/price";
import { X } from "lucide-react";
import { useTranslations } from "next-intl";
import dynamic from "next/dynamic";
import { useEffect, useState, useTransition } from "react";
import { toast } from "sonner";
import { CandlesIcon } from "@/components/chart/candles-icon";
import { Button } from "@/components/ui";
import { getTokenMarket } from "@/lib/market/markets";
import { FullPriceChart } from "./full-price-chart";
import { getTokenIcon } from "@/lib/price/token-icon";
import PriceSummary from "./price-symmary";
import { useAppSelector } from "@/store/hooks";

// Not part of the page itself, because the chart library is large.
const loadAnalysisScreen = () => import("@/components/chart/analysis-screen");
const AnalysisScreen = dynamic(
  () => loadAnalysisScreen().then((module) => module.AnalysisScreen),
  { ssr: false },
);

type Props = {
  token: Token;
  locale: Locale;
  onClose: () => void;
};

export function MainPriceChart({ token, locale, onClose }: Props) {
  const t = useTranslations("analysis");
  const tErrors = useTranslations("auth.errors");
  const priceColor = useAppSelector((state) => state.settings.priceColor);
  const [isAnalysisOpen, setIsAnalysisOpen] = useState(false);
  const [isLoading, startLoading] = useTransition();
  const market = getTokenMarket(token);
  const tokenIcon = getTokenIcon(token);

  const title = locale === "fa" ? token.fa : token.en;

  const openAnalysis = () => {
    startLoading(async () => {
      try {
        // If this failed while the screen is already shown, the whole page would be
        // replaced by an error.
        await loadAnalysisScreen();
        setIsAnalysisOpen(true);
      } catch {
        toast.error(tErrors("network"));
      }
    });
  };

  const closeAnalysis = () => {
    setIsAnalysisOpen(false);
    window.history.back();
  };

  // The analysis has its own history entry, so that the back button closes only that.
  useEffect(() => {
    if (!isAnalysisOpen) {
      return;
    }

    const handleBack = () => setIsAnalysisOpen(false);

    window.history.pushState(null, "");
    window.addEventListener("popstate", handleBack);

    return () => window.removeEventListener("popstate", handleBack);
  }, [isAnalysisOpen]);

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
          <div className="mb-4 flex justify-between">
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

            <div className="flex flex-col items-end justify-between">
              <button onClick={onClose} aria-label="Close">
                <X className="size-6" />
              </button>
              {market && (
                <Button
                  variant="secondary"
                  size="lg"
                  className="mb-8 gap-2 border-(--border)"
                  disabled={isLoading}
                  onClick={openAnalysis}
                >
                  <CandlesIcon className="size-6" />
                  {t("open")}
                </Button>
              )}
            </div>
          </div>

          <div
            className={[
              "h-72",
              priceColor === "red" ? "text-red-500" : "text-green-500",
            ].join(" ")}
          >
            <FullPriceChart prices={token.ps} locale={locale} />
          </div>
        </section>
      </div>

      {market && isAnalysisOpen && (
        <AnalysisScreen
          token={token}
          market={market}
          locale={locale}
          onClose={closeAnalysis}
        />
      )}
    </>
  );
}
