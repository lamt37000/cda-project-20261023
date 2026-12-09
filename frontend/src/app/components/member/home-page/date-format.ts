const DAYS = ['Dim.', 'Lun.', 'Mar.', 'Mer.', 'Jeu.', 'Ven.', 'Sam.'];
const MONTHS = [
  'janvier',
  'février',
  'mars',
  'avril',
  'mai',
  'juin',
  'juillet',
  'août',
  'septembre',
  'octobre',
  'novembre',
  'décembre',
];
const SHORT_MONTHS = [
  'janv.',
  'févr.',
  'mars',
  'avr.',
  'mai',
  'juin',
  'juil.',
  'août',
  'sept.',
  'oct.',
  'nov.',
  'déc.',
];

/** Parses `YYYY-MM-DD` as a local date (not UTC) and full ISO strings as usual. */
function parseDate(value: string): Date {
  const dateOnly = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  return dateOnly
    ? new Date(Number(dateOnly[1]), Number(dateOnly[2]) - 1, Number(dateOnly[3]))
    : new Date(value);
}

/** `Lun. 9 nov.` or, with `long`, `Lun. 9 novembre`. */
export function formatDay(value: string, long = false): string {
  const date = parseDate(value);
  const months = long ? MONTHS : SHORT_MONTHS;
  return `${DAYS[date.getDay()]} ${date.getDate()} ${months[date.getMonth()]}`;
}

/** `1 décembre 2026`. */
export function formatFullDate(value: string): string {
  const date = parseDate(value);
  return `${date.getDate()} ${MONTHS[date.getMonth()]} ${date.getFullYear()}`;
}

/** `09:00`. */
export function formatTime(value: string): string {
  const date = parseDate(value);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${pad(date.getHours())}:${pad(date.getMinutes())}`;
}
