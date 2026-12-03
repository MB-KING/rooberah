import { formatFaNumber } from "@/lib/jalali";
import { escapeHtml } from "@/lib/telegram-format";

export const SEASON_RESET_CONFIRMATION = "ریست فصل";

export function isSeasonResetConfirmation(value: string) {
  return value.trim().replace(/\s+/g, " ") === SEASON_RESET_CONFIRMATION;
}

export function seasonCloseHtml(input: {
  communityName: string;
  leaders: { name: string; xp: number }[];
  events: number;
  attendances: number;
  newcomers: number;
}) {
  const rtl = "\u200F";
  const lines = [
    `${rtl}<b>فصل ${escapeHtml(input.communityName)} تمام شد.</b>`,
    "",
    `${rtl}<b>برترین امتیازها</b>`
  ];
  if (input.leaders.length === 0) {
    lines.push(`${rtl}این فصل کسی امتیاز نگرفت.`);
  } else {
    input.leaders.forEach((leader, index) => {
      lines.push(
        `${rtl}${formatFaNumber(index + 1)}. ${escapeHtml(leader.name)} — ${formatFaNumber(leader.xp)} امتیاز`
      );
    });
  }
  lines.push(
    "",
    `${rtl}<b>آمار این فصل</b>`,
    `${rtl}${formatFaNumber(input.events)} برنامه برگزار شد.`,
    `${rtl}${formatFaNumber(input.attendances)} حضور تأیید شد.`,
    `${rtl}${formatFaNumber(input.newcomers)} همراه تازه آمد.`,
    "",
    `${rtl}فصل جدید از صفر شروع شد. امتیازها و آمار این فصل پاک نمی‌شود.`
  );
  return lines.join("\n");
}
