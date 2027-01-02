import { DAY, HOUR } from "@/lib/utils/time";
import type { Candle, CandleInterval, Market } from "@/types/market";
import { getTradingSession } from "./trading-hours";

export type KrakenCandle = {
  time: number;
  open: string;
  high: string;
  low: string;
  close: string;
};

/** Kraken's resolution to build an interval from, and how many of its candles to ask for. */
export function getCandleSource(market: Market, interval: CandleInterval) {
  const isIntraday = interval === "15m" || interval === "1h";

  if (market.opensAt && !isIntraday) {
    // Built from hours, so that the hours when the market is closed can be left out.
    return { resolution: "1h", count: 7000 };
  }

  if (interval === "1d" || interval === "1w") {
    return { resolution: "1d", count: 5000 };
  }

  return { resolution: interval, count: 2000 };
}

export function buildCandles(
  source: KrakenCandle[],
  market: Market,
  interval: CandleInterval,
) {
  const candles: Candle[] = [];

  for (const item of source) {
    const timestamp = getCandleStart(item.time, market, interval);

    if (timestamp === null) {
      continue;
    }

    const candle = toCandle(item, timestamp, market.isInverted);
    const current = candles.at(-1);

    if (current?.timestamp === timestamp) {
      current.high = Math.max(current.high, candle.high);
      current.low = Math.min(current.low, candle.low);
      current.close = candle.close;
    } else {
      candles.push(candle);
    }
  }

  return candles;
}

/** Adds newly received candles, replacing the ones that have changed since. */
export function mergeCandles(previous: Candle[], next: Candle[]) {
  if (!next.length) {
    return previous;
  }

  return [
    ...previous.filter((candle) => candle.timestamp < next[0].timestamp),
    ...next,
  ];
}

function getCandleStart(time: number, market: Market, interval: CandleInterval) {
  const session = market.opensAt
    ? getTradingSession(time, market.opensAt)
    : { day: time - (time % DAY), elapsed: time % DAY };

  if (!session) {
    return null;
  }

  switch (interval) {
    case "4h":
      return time - (session.elapsed % (4 * HOUR));
    case "1d":
      return session.day;
    case "1w": {
      const daysSinceMonday = (new Date(session.day).getUTCDay() + 6) % 7;
      return session.day - daysSinceMonday * DAY;
    }
    default:
      return time;
  }
}

function toCandle(item: KrakenCandle, timestamp: number, isInverted = false): Candle {
  const [open, high, low, close] = [item.open, item.high, item.low, item.close].map(Number);

  if (isInverted) {
    return {
      timestamp,
      open: invert(open),
      high: invert(low),
      low: invert(high),
      close: invert(close),
    };
  }

  return { timestamp, open, high, low, close };
}

function invert(price: number) {
  return Math.round(1_000_000 / price) / 1_000_000;
}
