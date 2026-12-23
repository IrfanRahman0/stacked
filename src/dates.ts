/** The calendar day on this person's own clock, as YYYY-MM-DD. */
export function localDate(now = new Date()) {
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${now.getFullYear()}-${month}-${day}`;
}

/** True for a real day written as YYYY-MM-DD. */
export function isCalendarDate(value: unknown): value is string {
  if (typeof value !== "string" || !/^[12]\d{3}-\d\d-\d\d$/.test(value))
    return false;
  const date = new Date(`${value}T00:00:00Z`);
  // JavaScript turns February 30 into March 2, so check it comes back the same.
  return !isNaN(date.getTime()) && date.toISOString().startsWith(value);
}

export function shiftDate(date: string, days: number) {
  const shifted = new Date(`${date}T00:00:00Z`);
  shifted.setUTCDate(shifted.getUTCDate() + days);
  return shifted.toISOString().slice(0, 10);
}

/** The Monday that starts this day's week. */
export function mondayOf(date: string) {
  const day = new Date(`${date}T00:00:00Z`).getUTCDay(); // Sunday is 0
  return shiftDate(date, -((day + 6) % 7));
}

/** The day in words, such as "Tuesday, December 22". */
export function formatDate(
  date: string,
  options: Intl.DateTimeFormatOptions = {
    weekday: "long",
    month: "long",
    day: "numeric",
  },
) {
  return new Date(`${date}T00:00:00Z`).toLocaleDateString("en-US", {
    ...options,
    timeZone: "UTC",
  });
}
