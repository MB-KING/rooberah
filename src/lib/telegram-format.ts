import { formatFaNumber } from "@/lib/jalali";
import { APP_NAME } from "@/shared/brand";
import { MEETING_TIME_LABEL, START_TIME_LABEL } from "@/shared/copy";
import {
  birthdayGroupCopy,
  helpMessageLines,
  quoteTitle,
  startMessageLines,
  TELEGRAM_MESSAGE_LIMIT,
  telegramAccessFooter
} from "@/shared/notify-copy";

/** Client-safe Telegram text helpers (no server secrets). */

export function escapeHtml(value: string) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

/** Strip HTML tags for plain-text Telegram fallback. */
export function stripHtml(value: string) {
  return value
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<\/p>/gi, "\n")
    .replace(/<[^>]+>/g, "")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .trim();
}

export function pathFromStartParam(param: string): string | null {
  const value = param.trim();
  if (!value || value === "home") return "/";

  if (value.startsWith("e_")) {
    const id = value.slice(2);
    if (/^[0-9a-f-]{36}$/i.test(id)) {
      return `/events/${id}`;
    }
  }

  if (value.includes("__")) {
    return `/${value.replace(/__/g, "/")}`;
  }

  // Single-segment Mini App paths: me, rewards, members, events, ...
  if (/^[a-z][a-z0-9_-]*$/i.test(value)) {
    return `/${value}`;
  }

  return null;
}

export function isGroupOrChannelChat(chatId: number | string | bigint) {
  try {
    return BigInt(chatId.toString()) < 0n;
  } catch {
    return String(chatId).startsWith("-");
  }
}

export function formatGroupSignupHtml(input: {
  name: string;
  eventTitle: string;
  eventNumber: number;
}) {
  const rtl = "\u200F";
  return [
    `${rtl}<b>${escapeHtml(input.name.trim())}</b> رو به راه شد.`,
    `${rtl}برای ${escapeHtml(quoteTitle(input.eventTitle))} ثبت‌نام کرد.`,
    `${rtl}برنامه ${escapeHtml(String(input.eventNumber))} ${escapeHtml(APP_NAME)}`
  ].join("\n");
}

export function formatNotificationHtml(title: string, body: string) {
  return `<b>${escapeHtml(title)}</b>\n\n${escapeHtml(body)}`;
}

export function formatBirthdayGroupHtml(input: {
  name: string;
  telegramId: bigint | number | string;
  presentCount: number;
}) {
  const rtl = "\u200F";
  const id = input.telegramId.toString();
  const safeName = escapeHtml(input.name.trim());
  const mention = /^\d+$/.test(id)
    ? `<a href="tg://user?id=${id}">${safeName}</a>`
    : safeName;
  const [greeting, , ...details] = birthdayGroupCopy(
    input.name,
    input.presentCount
  ).split("\n");
  return [
    `${rtl}${escapeHtml(greeting ?? "")}`,
    `${rtl}\u2068${mention}\u2069 عزیز`,
    ...details.map((line) => `${rtl}${escapeHtml(line)}`)
  ].join("\n");
}

const faDateFormatter = new Intl.DateTimeFormat("fa-IR", {
  timeZone: "Asia/Tehran",
  weekday: "long",
  month: "long",
  day: "numeric"
});

const faTimeFormatter = new Intl.DateTimeFormat("fa-IR", {
  timeZone: "Asia/Tehran",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23"
});

function truncatePlain(text: string, max: number) {
  const trimmed = text.trim();
  if (trimmed.length <= max) return trimmed;
  return `${trimmed.slice(0, Math.max(0, max - 1)).trimEnd()}…`;
}

function participantLine(index: number, name: string) {
  return `${formatFaNumber(index + 1)}. ${escapeHtml(truncatePlain(name, 40))}`;
}

function withParticipantFooter(body: string, names: string[]) {
  if (names.length === 0) return body;
  const lines = names.map((name, index) => participantLine(index, name));
  return `${body}\n\nشرکت کننده ها:\n${lines.join("\n")}`;
}

export function formatEventAnnounceHtml(
  event: {
    title: string;
    eventNumber: number;
    date: Date;
    meetingTime: Date;
    startTime: Date;
    locationName: string;
    description?: string | null;
  },
  options?: {
    participantNames?: string[];
    maxLength?: number;
  }
) {
  const names = options?.participantNames ?? [];
  const description = event.description?.trim() ?? "";
  const limit = options?.maxLength ?? TELEGRAM_MESSAGE_LIMIT;

  const render = (descriptionText: string) => {
    const lines = [
      "<b>همراهمون باش برای رشد</b>",
      `<b>برنامه ${escapeHtml(String(event.eventNumber))} ${escapeHtml(APP_NAME)}</b>`,
      "────────────",
      `<b>${escapeHtml(truncatePlain(event.title, 80))}</b>`,
      `شماره ${escapeHtml(String(event.eventNumber))}`,
      "",
      `📅 ${escapeHtml(faDateFormatter.format(event.date))}`,
      `🕐 ${escapeHtml(MEETING_TIME_LABEL)}: ${escapeHtml(faTimeFormatter.format(event.meetingTime))}`,
      `🚶 ${escapeHtml(START_TIME_LABEL)}: ${escapeHtml(faTimeFormatter.format(event.startTime))}`,
      `📍 ${escapeHtml(truncatePlain(event.locationName, 80))}`
    ];
    if (descriptionText) {
      lines.push("", escapeHtml(descriptionText));
    }
    lines.push("", "برای جزئیات و ثبت‌نام، دکمه زیر را بزن.");
    const body = withParticipantFooter(lines.join("\n"), names);
    return `${body}\n\n${escapeHtml(telegramAccessFooter("https://rooberah.net"))}`;
  };

  const full = render(description);
  if (full.length <= limit || !description) return full;

  const withoutDescription = render("");
  if (withoutDescription.length > limit) return full;

  let low = 0;
  let high = description.length;
  let best = withoutDescription;
  while (low <= high) {
    const mid = Math.floor((low + high) / 2);
    const piece = mid === 0 ? "" : truncatePlain(description, mid);
    const html = render(piece);
    if (html.length <= limit) {
      best = html;
      low = mid + 1;
    } else {
      high = mid - 1;
    }
  }
  return best;
}

export function formatStartMessageHtml() {
  const [title, ...rest] = startMessageLines();
  return [`<b>${escapeHtml(title)}</b>`, ...rest.map(escapeHtml)].join("\n");
}

export function formatHelpMessageHtml() {
  const [title, ...rest] = helpMessageLines();
  return [`<b>${escapeHtml(title)}</b>`, ...rest.map(escapeHtml)].join("\n");
}

export function botUsername() {
  return (
    process.env.TELEGRAM_BOT_USERNAME ??
    process.env.NEXT_PUBLIC_TELEGRAM_BOT_USERNAME ??
    "rooberahirbot"
  ).replace(/^@/, "");
}

export function miniAppShortName() {
  return (
    process.env.TELEGRAM_MINI_APP_SHORT_NAME ??
    process.env.NEXT_PUBLIC_TELEGRAM_MINI_APP_SHORT_NAME ??
    ""
  )
    .replace(/^\//, "")
    .trim();
}

export function startParamFromPath(path?: string) {
  if (!path || path === "/") {
    return "home";
  }

  const eventMatch = path.match(/^\/events\/([0-9a-f-]{36})$/i);
  if (eventMatch) {
    return `e_${eventMatch[1]}`;
  }

  return path.replace(/^\//, "").replace(/\//g, "__").slice(0, 64);
}

/**
 * Group buttons cannot be web_app buttons.
 * The menu button is the Main Mini App, so ?startapp opens that same app
 * and Telegram shows Open as a Mini App launch, not a plain chat.
 */
export function telegramDeepLink(path?: string) {
  const username = botUsername();
  const startapp = startParamFromPath(path);
  const shortName = miniAppShortName();
  if (shortName) {
    return `https://t.me/${username}/${shortName}?startapp=${startapp}`;
  }
  return `https://t.me/${username}?startapp=${startapp}`;
}

export function isPermanentTelegramChatError(reason: string) {
  const text = reason.toLowerCase();
  return (
    text.includes("chat not found") ||
    text.includes("bot is not a member") ||
    text.includes("bot was kicked") ||
    text.includes("have no rights to send") ||
    text.includes("not enough rights") ||
    text.includes("peer_id_invalid") ||
    text.includes("group chat was upgraded")
  );
}
