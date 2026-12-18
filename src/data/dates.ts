const DAY_MS = 24 * 60 * 60 * 1000;

export function toDateKey(date = new Date()) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function parseDateKey(value: string) {
  const [year, month, day] = value.split("-").map(Number);
  return new Date(year, month - 1, day);
}

export function formatDateKey(value: string, locale = "en") {
  return new Intl.DateTimeFormat(locale, {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(parseDateKey(value));
}

export function elapsedFrom(value: string, now = new Date(), locale = "en") {
  const start = parseDateKey(value);
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const days = Math.max(
    0,
    Math.round(
      (Date.UTC(today.getFullYear(), today.getMonth(), today.getDate()) -
        Date.UTC(start.getFullYear(), start.getMonth(), start.getDate())) /
        DAY_MS,
    ),
  );

  if (days === 0) return locale.startsWith("es") ? "hoy" : "today";
  if (days === 1) return locale.startsWith("es") ? "ayer" : "yesterday";
  if (days < 30)
    return locale.startsWith("es") ? `hace ${days} días` : `${days} days ago`;

  const months = Math.floor(days / 30);
  if (months < 12) {
    return locale.startsWith("es")
      ? `hace ${months} ${months === 1 ? "mes" : "meses"}`
      : `${months} ${months === 1 ? "month" : "months"} ago`;
  }

  const years = Math.floor(months / 12);
  return locale.startsWith("es")
    ? `hace ${years} ${years === 1 ? "año" : "años"}`
    : `${years} ${years === 1 ? "year" : "years"} ago`;
}
