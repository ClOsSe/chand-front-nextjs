import { DAY, HOUR } from "@/lib/utils/time";
import type { Market } from "@/types/market";

const CLOSES_AT = 17;

const newYorkHour = new Intl.DateTimeFormat("en-US", {
  timeZone: "America/New_York",
  hour: "numeric",
  hourCycle: "h23",
});
const newYorkOffsets = new Map<number, number>();

export function isMarketOpen(market: Market, timestamp: number) {
  return !market.opensAt || getTradingSession(timestamp, market.opensAt) !== null;
}

/** The trading day a moment belongs to and the time passed since its start, or null while closed. */
export function getTradingSession(timestamp: number, opensAt: 17 | 18) {
  // A trading day starts the evening before, so it is shifted to run from 0:00 to 24:00.
  const shifted = timestamp + getNewYorkOffset(timestamp) + (24 - opensAt) * HOUR;
  const elapsed = shifted % DAY;
  const day = shifted - elapsed;
  const weekday = new Date(day).getUTCDay();

  const isClosed =
    weekday === 0 ||
    weekday === 6 ||
    elapsed >= (24 - opensAt + CLOSES_AT) * HOUR ||
    isHoliday(day, weekday, opensAt === 18);

  return isClosed ? null : { day, elapsed };
}

function getNewYorkOffset(timestamp: number) {
  const day = Math.floor(timestamp / DAY);
  let offset = newYorkOffsets.get(day);

  if (offset === undefined) {
    // Clocks change early on Sunday, while every market is closed, so noon holds for the whole day.
    offset = (Number(newYorkHour.format(day * DAY + 12 * HOUR)) - 12) * HOUR;
    newYorkOffsets.set(day, offset);
  }

  return offset;
}

function isHoliday(day: number, weekday: number, isCommodity: boolean) {
  const date = new Date(day);
  const monthAndDay = `${date.getUTCMonth() + 1}/${date.getUTCDate()}`;

  if (monthAndDay === "1/1" || monthAndDay === "12/25") {
    return true;
  }

  if (!isCommodity) {
    return false;
  }

  // Commodity exchanges also close on Good Friday and move a holiday off the weekend.
  return (
    (weekday === 1 && (monthAndDay === "1/2" || monthAndDay === "12/26")) ||
    (weekday === 5 && monthAndDay === "12/24") ||
    day === getEasterSunday(date.getUTCFullYear()) - 2 * DAY
  );
}

/** Carter's algorithm, valid from 1900 to 2099. */
function getEasterSunday(year: number) {
  let moon = (225 - 11 * (year % 19)) % 30;
  moon += moon < 21 ? 30 : 0;
  moon -= moon > 48 ? 1 : 0;
  const weekday = (year + Math.floor(year / 4) + moon + 1) % 7;

  return Date.UTC(year, 2, moon + 7 - weekday);
}
