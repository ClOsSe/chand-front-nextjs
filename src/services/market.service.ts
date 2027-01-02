import { api } from "@/services/api";
import type { Candle, CandleInterval } from "@/types/market";

export async function getMarketCandles(
  market: string,
  interval: CandleInterval,
  since?: number,
): Promise<Candle[]> {
  const { data } = await api.get("/api/markets/candles", {
    params: { market, interval, since },
  });

  return data.data;
}
