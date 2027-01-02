import { cookies } from "next/headers";
import { NextResponse, type NextRequest } from "next/server";
import { buildCandles, getCandleSource } from "@/lib/market/candles";
import { candleIntervals, getMarket } from "@/lib/market/markets";
import { proxyServerError } from "../../_utils/proxy-error";

const KRAKEN_CHARTS_URL = "https://futures.kraken.com/api/charts/v1/spot";
// A trading day starts up to three hours before midnight UTC.
const SESSION_LEAD_SECONDS = 3 * 60 * 60;

export async function GET(request: NextRequest) {
  const cookieStore = await cookies();

  if (!cookieStore.get("token")?.value) {
    return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = request.nextUrl;
  const market = getMarket(searchParams.get("market"));
  const interval = candleIntervals.find(
    (item) => item === searchParams.get("interval"),
  );
  const since = Number(searchParams.get("since")) || 0;

  if (!market || !interval) {
    return NextResponse.json({ message: "Invalid input" }, { status: 400 });
  }

  const { resolution, count } = getCandleSource(market, interval);
  const range = since
    ? `from=${Math.floor(since / 1000) - SESSION_LEAD_SECONDS}`
    : `count=${count}`;

  try {
    const response = await fetch(
      `${KRAKEN_CHARTS_URL}/${market.symbol}/${resolution}?${range}`,
      { cache: "no-store", signal: AbortSignal.timeout(10_000) },
    );

    if (!response.ok) {
      throw new Error(`Kraken responded with ${response.status}`);
    }

    const { candles } = await response.json();
    const data = buildCandles(candles, market, interval);

    return NextResponse.json({
      // The oldest candle usually starts before the first price received, so it is incomplete.
      data: since
        ? data.filter((candle) => candle.timestamp >= since)
        : data.slice(1),
    });
  } catch (error) {
    console.error("[markets/candles]", error);
    return proxyServerError();
  }
}
