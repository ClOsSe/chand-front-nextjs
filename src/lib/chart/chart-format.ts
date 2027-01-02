import type { FormatDateParams } from "klinecharts";
import type { Locale } from "@/config/i18n";
import { DAY, HOUR, MINUTE } from "@/lib/utils/time";
import type { CalendarType } from "@/types/settings";

/** Keeps every digit, unlike formatPrice, which shortens large prices. */
export function createPriceFormatter(locale: Locale) {
  const formatters: Intl.NumberFormat[] = [];

  return (value: string | number) => {
    const decimals = String(value).split(".")[1]?.length ?? 0;

    formatters[decimals] ??= new Intl.NumberFormat(locale, {
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals,
    });

    return formatters[decimals].format(Number(value));
  };
}

type DateFormatterOptions = {
  locale: Locale;
  calendarType: CalendarType;
  timeZone?: string;
  hasTime: boolean;
};

export function createDateFormatter({
  locale,
  calendarType,
  timeZone,
  hasTime,
}: DateFormatterOptions) {
  const isJalali = calendarType === "jalali";
  const create = (options: Intl.DateTimeFormatOptions) =>
    new Intl.DateTimeFormat(locale, {
      calendar: isJalali ? "persian" : "gregory",
      timeZone,
      ...options,
    });

  const day = { month: "short", day: "numeric" } as const;
  const date = { ...day, year: "numeric" } as const;
  const time = { hour: "2-digit", minute: "2-digit", hourCycle: "h23" } as const;

  // Candles shorter than a day reach back less than a year, so they need no year.
  const full = create(hasTime ? { ...day, ...time } : date);
  // The chart marks where a Gregorian month or year starts. In the Jalali calendar
  // that is in the middle of a month, so the day is needed there too.
  const axis: Record<string, Intl.DateTimeFormat> = {
    YYYY: create(isJalali ? date : { year: "numeric" }),
    "YYYY-MM": create(isJalali ? date : { month: "short", year: "numeric" }),
    "MM-DD": create(day),
    "HH:mm": create(time),
  };

  return ({ timestamp, template, type }: FormatDateParams) => {
    const formatter = (type === "xAxis" && axis[template]) || full;

    return isolateText(formatter.format(timestamp), locale);
  };
}

export function formatCandleLength(duration: number, locale: Locale) {
  const [unit, length] =
    duration < HOUR
      ? ["minute", MINUTE]
      : duration < DAY
        ? ["hour", HOUR]
        : ["day", DAY];

  return new Intl.NumberFormat(locale, {
    style: "unit",
    unit,
    unitDisplay: "long",
  }).format(duration / length);
}

/** Keeps the word order of Persian text, because the chart itself is left to right. */
export function isolateText(text: string, locale: Locale) {
  return locale === "fa" ? `\u2067${text}\u2069` : text;
}
