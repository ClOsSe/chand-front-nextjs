import { DAY, HOUR, MINUTE } from "@/lib/utils/time";
import type { CandleInterval, Market } from "@/types/market";
import type { Token } from "@/types/price";

// Every market here was compared with an independent source (Coinbase, the European
// Central Bank, official oil settlements). Do the same before adding one: some of
// Kraken's series are wrong (TON) or stand still for days (JPY).
const markets: Market[] = [
  { id: "BTC", symbol: "PF_XBTUSD", pair: "BTC/USD", pricePrecision: 2 },
  { id: "ETH", symbol: "PF_ETHUSD", pair: "ETH/USD", pricePrecision: 2 },
  { id: "USDT", symbol: "PF_USDTUSD", pair: "USDT/USD", pricePrecision: 5 },
  { id: "BNB", symbol: "PF_BNBUSD", pair: "BNB/USD", pricePrecision: 2 },
  { id: "XRP", symbol: "PF_XRPUSD", pair: "XRP/USD", pricePrecision: 5 },
  { id: "SOL", symbol: "PF_SOLUSD", pair: "SOL/USD", pricePrecision: 2 },
  { id: "DOGE", symbol: "PF_DOGEUSD", pair: "DOGE/USD", pricePrecision: 6 },
  { id: "ADA", symbol: "PF_ADAUSD", pair: "ADA/USD", pricePrecision: 5 },
  { id: "LTC", symbol: "PF_LTCUSD", pair: "LTC/USD", pricePrecision: 2 },
  { id: "BCH", symbol: "PF_BCHUSD", pair: "BCH/USD", pricePrecision: 2 },
  { id: "LINK", symbol: "PF_LINKUSD", pair: "LINK/USD", pricePrecision: 3 },
  { id: "DOT", symbol: "PF_DOTUSD", pair: "DOT/USD", pricePrecision: 5 },
  { id: "AVAX", symbol: "PF_AVAXUSD", pair: "AVAX/USD", pricePrecision: 4 },
  { id: "SHIB", symbol: "PF_SHIBUSD", pair: "SHIB/USD", pricePrecision: 9 },
  { id: "XLM", symbol: "PF_XLMUSD", pair: "XLM/USD", pricePrecision: 5 },

  { id: "GOLD", symbol: "PF_XAUUSD", pair: "XAU/USD", pricePrecision: 2, opensAt: 18 },
  { id: "SILVER", symbol: "PF_XAGUSD", pair: "XAG/USD", pricePrecision: 3, opensAt: 18 },
  { id: "WTI", symbol: "PF_WTIOILUSD", pair: "WTI/USD", pricePrecision: 2, opensAt: 18 },
  { id: "BRENT", symbol: "PF_BRENTOILUSD", pair: "BRENT/USD", pricePrecision: 2, opensAt: 18 },

  { id: "EUR", symbol: "PF_EURUSD", pair: "EUR/USD", pricePrecision: 4, opensAt: 17 },
  { id: "GBP", symbol: "PF_GBPUSD", pair: "GBP/USD", pricePrecision: 4, opensAt: 17 },
  { id: "CHF", symbol: "PF_CHFUSD", pair: "CHF/USD", pricePrecision: 4, opensAt: 17 },
  // The dollar index (DXY) has no free official source, so the dollar is shown against the euro.
  { id: "USD", symbol: "PF_EURUSD", pair: "USD/EUR", pricePrecision: 4, opensAt: 17, isInverted: true },
];

export const candleDurations: Record<CandleInterval, number> = {
  "15m": 15 * MINUTE,
  "1h": HOUR,
  "4h": 4 * HOUR,
  "1d": DAY,
  "1w": 7 * DAY,
};

export const candleIntervals = Object.keys(candleDurations) as CandleInterval[];

// First match wins. The first rule keeps what has no reliable source here from being
// taken for gold or Brent.
const commodityRules: [RegExp, string | null][] = [
  [/CRYPTO|PLATINUM|PALLADIUM|OPEC|پلاتین|پالادیوم|اوپک/, null],
  [/\b(SILVER|XAG)|نقره/, "SILVER"],
  [/\b(WTI|USOIL)\b|تگزاس/, "WTI"],
  [/\b(BRENT|UKOIL)\b|برنت|^(CRUDE )?OIL$|^نفت( خام)?$/m, "BRENT"],
  [/\b(GOLD|XAU|OUNCE|MITHQAL|AZADI|EMAMI|GERAMI|HALF|QUARTER|GRAM)|طلا|سکه|مثقال|^انس/m, "GOLD"],
];

export function getMarket(id: string | null) {
  return markets.find((market) => market.id === id);
}

export function getTokenMarket(token: Token) {
  return getMarket(token.ab.trim().toUpperCase()) ?? getMarket(getCommodity(token));
}

function getCommodity(token: Token) {
  const text = [token.ab, token.en, token.fa, token.ty]
    .map((value) => (value ?? "").trim())
    .join("\n")
    .toUpperCase()
    .replaceAll("ي", "ی")
    .replaceAll("ك", "ک");

  return commodityRules.find(([pattern]) => pattern.test(text))?.[1] ?? null;
}
