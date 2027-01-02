"use client";
import { MiniPriceChart } from "@/components/price/mini-price-chart";
import { SortableTokenCard } from "@/components/price/sortable-token-card";
import {
  closestCenter,
  DndContext,
  KeyboardSensor,
  MouseSensor,
  TouchSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import { restrictToParentElement } from "@dnd-kit/modifiers";
import {
  SortableContext,
  sortableKeyboardCoordinates,
} from "@dnd-kit/sortable";
import { useQuery } from "@tanstack/react-query";
import type { Locale } from "@/config/i18n";
import { getTokenIcon } from "@/lib/price/token-icon";
import { getTokenKey } from "@/lib/price/token-key";
import { moveToken, sortTokens } from "@/lib/price/token-order";
import { tokensQueryOptions } from "@/services/price.queries";
import type { PriceList, Token } from "@/types/price";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { setTokenOrder } from "@/store/slices/settings.slice";
import { useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { MainPriceChart } from "./main-price-chart";
import PriceSummary from "./price-symmary";
import { AppError, getDisplayErrorMessage } from "@/services/api-error";
import { toast } from "sonner";
import { formatPriceChange } from "@/lib/price/format-price";

type Props = {
  locale: Locale;
};

export function TokenList({ locale }: Props) {
  const t = useTranslations("common");
  const tErrors = useTranslations("auth");
  const dispatch = useAppDispatch();
  const [selectedToken, setSelectedToken] = useState<Token | null>(null);
  const { data: tokens, error, isPending } = useQuery(tokensQueryOptions);
  const isSessionExpired = error instanceof AppError && error.status === 401;
  const priceError =
    error && !isSessionExpired ? getDisplayErrorMessage(error, tErrors) : null;

  useEffect(() => {
    if (priceError) {
      toast.error(t("priceUpdateFailed"), {
        description: priceError,
      });
    }
  }, [priceError, t]);

  const selectedTokenKeys = useAppSelector(
    (state) => state.settings.selectedTokenKeys,
  );
  const tokenOrder = useAppSelector((state) => state.settings.tokenOrder);
  const viewModel = useAppSelector((state) => state.settings.viewModel);

  const priceColor = useAppSelector((state) => state.settings.priceColor);

  useEffect(() => {
    localStorage.setItem(
      "selectedTokenKeys",
      JSON.stringify(selectedTokenKeys),
    );
  }, [selectedTokenKeys]);

  // Cards are also tapped to open the chart and swiped to scroll the page, so a
  // drag only starts after a small mouse movement or, on touch, a long press.
  const sensors = useSensors(
    useSensor(MouseSensor, { activationConstraint: { distance: 8 } }),
    useSensor(TouchSensor, {
      activationConstraint: { delay: 400, tolerance: 8 },
    }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    }),
  );

  const handleDragEnd = ({ active, over }: DragEndEvent) => {
    if (!over || active.id === over.id) {
      return;
    }

    const newOrder = moveToken(
      tokens ?? [],
      tokenOrder,
      String(active.id),
      String(over.id),
    );
    dispatch(setTokenOrder(newOrder));
    // Not in an effect: that would also run on mount, letting a stale tab
    // overwrite an order saved by another one.
    localStorage.setItem("tokenOrder", JSON.stringify(newOrder));
  };

  const sortedTokens = sortTokens(tokens ?? [], tokenOrder);
  const tokenList =
    selectedTokenKeys.length > 0
      ? sortedTokens.filter((token) =>
          selectedTokenKeys.includes(getTokenKey(token)),
        )
      : sortedTokens;
  if (priceError) {
    return (
      <section
        role="alert"
        className="rounded-lg border border-red-500/40 bg-red-500/10 p-4 text-red-600 dark:text-red-300"
      >
        <h2 className="font-semibold">{t("priceServiceFailed")}</h2>
        <p className="mt-1 text-sm">{priceError}</p>
      </section>
    );
  }

  if (isPending || isSessionExpired) {
    return (
      <section className="rounded-lg border border-(--border) p-4">
        {t("loadingPrices")}
      </section>
    );
  }

  if (!tokenList.length) {
    return (
      <section className="rounded-lg border border-(--border) p-4">
        {t("priceNotAvailable")}
      </section>
    );
  }

  return (
    <>
      <DndContext
        sensors={sensors}
        collisionDetection={closestCenter}
        // Otherwise a card held at the bottom keeps stretching and scrolling the page.
        modifiers={[restrictToParentElement]}
        onDragEnd={handleDragEnd}
      >
        <SortableContext items={tokenList.map(getTokenKey)}>
          <section
            className={[
              "grid gap-3",
              viewModel === "cardView" ? "grid-cols-2" : "grid-cols-1",
            ].join(" ")}
          >
            {tokenList.map((token) => {
              const tokenIcon = getTokenIcon(token);
              const tokenKey = getTokenKey(token);
              return (
                <SortableTokenCard
                  key={tokenKey}
                  id={tokenKey}
                  onClick={() => setSelectedToken(token)}
                >
                  <div
                    className={[
                      "flex gap-0 h-full ",
                      viewModel === "cardView" ? "justify-between" : "",
                    ].join(" ")}
                  >
                    <div className="flex-nonw grid content-between gap-4 basis-1/4 ">
                      <div
                        role="img"
                        aria-label={tokenIcon.label}
                        title={tokenIcon.label}
                        className="block w-8 sm:w-10 aspect-square rounded-full bg-white bg-cover bg-center bg-no-repeat ring-1 ring-(--border)"
                        style={{ backgroundImage: `url("${tokenIcon.src}")` }}
                      />
                      <PriceSummary token={token} locale={locale} />
                    </div>

                    {viewModel === "listView" ? (
                      <div
                        className={[
                          "basis-4/9 flex items-end bottom-0 grow",
                          priceColor === "red"
                            ? "text-red-500"
                            : "text-green-500",
                        ].join(" ")}
                      >
                        <MiniPriceChart prices={token.ps} />
                      </div>
                    ) : (
                      ""
                    )}

                    <div className="flex-nonw">
                      <h2 className="text-xs sm:text-base font-thin text-end">
                        {locale === "fa" ? token.fa : token.en}
                      </h2>
                      <p className="text-xs sm:text-sm text-end text-(--tab-inactive-fg)">
                        {token.ab} - {token.ty}
                      </p>
                    </div>
                  </div>
                </SortableTokenCard>
              );
            })}
          </section>
        </SortableContext>
      </DndContext>
      {selectedToken && (
        <MainPriceChart
          token={selectedToken}
          locale={locale}
          onClose={() => setSelectedToken(null)}
        />
      )}
    </>
  );
}

export function summarizePrices(prices: PriceList[], locale: Locale) {
  if (!prices.length) {
    return null;
  }

  const values = prices.map(getPriceValue).filter((value) => value != null);

  if (!values.length) {
    return null;
  }

  const high = Math.max(...values);
  const low = Math.min(...values);
  const latestValue = getPriceValue(prices[0]);
  const oldestValue = getPriceValue(prices[prices.length - 1]);

  if (latestValue == null || oldestValue == null) {
    return null;
  }

  const change = latestValue - oldestValue;

  return {
    high,
    low,
    last: latestValue,
    change,
    changeWithSeparate: formatPriceChange(change, locale),
  };
}

function getPriceValue(price: PriceList) {
  return price.sp ?? price.bp;
}
