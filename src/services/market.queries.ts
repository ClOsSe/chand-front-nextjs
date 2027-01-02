import { queryOptions } from "@tanstack/react-query";
import { mergeCandles } from "@/lib/market/candles";
import type { Candle, CandleInterval } from "@/types/market";
import { getMarketCandles } from "./market.service";

export function marketCandlesQueryOptions(market: string, interval: CandleInterval) {
  const queryKey = ["markets", "candles", market, interval] as const;

  return queryOptions({
    queryKey,
    queryFn: async ({ client }) => {
      // After the first load only the newest candles are fetched.
      const previous = client.getQueryData<Candle[]>(queryKey) ?? [];
      const next = await getMarketCandles(market, interval, previous.at(-1)?.timestamp);

      return mergeCandles(previous, next);
    },
    refetchInterval: 15_000,
  });
}
