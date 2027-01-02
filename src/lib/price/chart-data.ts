import type { PriceList } from "@/types/price";

export type PriceChartPoint = {
  timestamp: number;
  price: number;
};

export function toPriceChartData(prices: PriceList[]): PriceChartPoint[] {
  return prices
    .map((price) => {
      const value = price.sp ?? price.bp;

      if (!value || !price.ts) {
        return null;
      }

      return {
        timestamp: new Date(price.ts).getTime(),
        price: value,
      };
    })
    .filter((item): item is PriceChartPoint => item !== null)
    .sort((a, b) => a.timestamp - b.timestamp);
}