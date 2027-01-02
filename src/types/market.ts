export type Candle = {
  timestamp: number;
  open: number;
  high: number;
  low: number;
  close: number;
};

export type CandleSeries = {
  candles: Candle[];
  /** Length of a candle in milliseconds. */
  duration: number;
  pricePrecision: number;
  /** Defaults to the user's time zone. */
  timeZone?: "UTC";
};

export type CandleInterval = "15m" | "1h" | "4h" | "1d" | "1w";

export type Market = {
  id: string;
  /** Kraken's index: an average of several exchanges, not the trades of a single one. */
  symbol: string;
  pair: string;
  pricePrecision: number;
  /**
   * New York hour at which the trading day starts, for markets that close. Kraken keeps
   * quoting them at night and on weekends, but those prices are not official.
   */
  opensAt?: 17 | 18;
  /** The index quotes the opposite direction, e.g. EUR/USD for USD/EUR. */
  isInverted?: boolean;
};
