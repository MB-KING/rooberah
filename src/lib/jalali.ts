import DateObject from "react-date-object";
import gregorian from "react-date-object/calendars/gregorian";
import persian from "react-date-object/calendars/persian";
import persian_fa from "react-date-object/locales/persian_fa";

const faNumber = new Intl.NumberFormat("fa-IR", { useGrouping: false });

export function formatFaNumber(value: number) {
  return faNumber.format(value);
}

export function persianParts(iso: string) {
  const value = new DateObject({
    calendar: gregorian,
    format: "YYYY-MM-DD",
    date: iso.slice(0, 10)
  }).convert(persian);
  return { year: value.year, month: value.month.number, day: value.day };
}

export function gregorianIsoFromPersian(year: number, month: number, day: number) {
  const value = new DateObject({ calendar: persian, year, month, day }).convert(
    gregorian
  );
  const pad = (part: number) => String(part).padStart(2, "0");
  return `${value.year}-${pad(value.month.number)}-${pad(value.day)}`;
}

export function formatJalaliPretty(isoOrDate: string | Date) {
  const iso =
    typeof isoOrDate === "string"
      ? isoOrDate.slice(0, 10)
      : isoOrDate.toISOString().slice(0, 10);
  if (!/^(\d{4})-(\d{2})-(\d{2})$/.test(iso)) return null;
  return new DateObject({
    calendar: gregorian,
    format: "YYYY-MM-DD",
    date: iso
  })
    .convert(persian, persian_fa)
    .format("D MMMM YYYY");
}
