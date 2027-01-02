import { DAY, HOUR, MINUTE } from "@/lib/utils/time";
import type { Candle, CandleSeries } from "@/types/market";
import type { PriceList } from "@/types/price";
import { toPriceChartData, type PriceChartPoint } from "./chart-data";

const durations = [
  MINUTE,
  5 * MINUTE,
  15 * MINUTE,
  30 * MINUTE,
  HOUR,
  2 * HOUR,
  4 * HOUR,
  DAY,
];

/** Groups the app's own prices into candles. */
export function toPriceCandleSeries(prices: PriceList[]): CandleSeries {
  const points = toPriceChartData(prices);
  const duration = getCandleDuration(points);
  const candles: Candle[] = [];

  for (const { timestamp: time, price } of points) {
    const timestamp = getCandleStart(time, duration);
    const current = candles.at(-1);

    if (current?.timestamp === timestamp) {
      current.high = Math.max(current.high, price);
      current.low = Math.min(current.low, price);
      current.close = price;
    } else {
      // Only a few prices are known, so a candle starts from the last one before it.
      const open = current?.close ?? price;

      candles.push({
        timestamp,
        open,
        high: Math.max(open, price),
        low: Math.min(open, price),
        close: price,
      });
    }
  }

  return { candles, duration, pricePrecision: getPricePrecision(points) };
}

/** Long enough to have several prices in a candle, short enough to have at least 20 candles. */
function getCandleDuration(points: PriceChartPoint[]) {
  if (points.length < 2) {
    return durations[0];
  }

  const candleCount = Math.min(
    points.length,
    Math.max(20, Math.min(60, points.length / 4)),
  );
  const ideal =
    (points[points.length - 1].timestamp - points[0].timestamp) / candleCount;
  const getDistance = (duration: number) => Math.abs(Math.log(duration / ideal));

  return durations.reduce((best, duration) =>
    getDistance(duration) < getDistance(best) ? duration : best,
  );
}

function getCandleStart(time: number, duration: number) {
  const offset = new Date(time).getTimezoneOffset() * MINUTE;

  return time - ((time - offset) % duration);
}

/** As many decimals as the prices have, unless they are too small to matter. */
function getPricePrecision(points: PriceChartPoint[]) {
  const prices = points.map(({ price }) => price);
  const highest = Math.max(0, ...prices);
  const limit = highest < 10 ? 8 : highest < 10_000 ? 2 : 0;
  let precision = 0;

  while (
    precision < limit &&
    prices.some((price) => Number(price.toFixed(precision)) !== price)
  ) {
    precision++;
  }

  return precision;
}
