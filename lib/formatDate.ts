// Date formatting for match lists. These run in the browser, so times are shown in the
// visitor's own time zone (formatting on the server would use Heroku's UTC clock).

function toValidDate(iso: string | null | undefined): Date | null {
  if (!iso) return null;
  const date = new Date(iso);
  return Number.isNaN(date.getTime()) ? null : date;
}

/** "Sat, Dec 19" and "17:59", or null when the date is missing or invalid. */
export function formatMatchDayAndTime(iso: string | null | undefined): { day: string; time: string } | null {
  const date = toValidDate(iso);
  if (!date) return null;
  return {
    day: date.toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" }),
    time: date.toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit", hour12: false }),
  };
}

/** "Dec 19, 2026", or null when the date is missing or invalid. */
export function formatFullDate(iso: string | null | undefined): string | null {
  const date = toValidDate(iso);
  if (!date) return null;
  return date.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}
