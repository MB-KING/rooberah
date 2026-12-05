import { EventStatus } from "@prisma/client";
import { logger } from "@/lib/logger";
import { prisma } from "@/lib/prisma";
import {
  answerTelegramCallback,
  dropMuteNewsButton,
  editTelegramAnnouncement,
  sendTelegramMessage
} from "@/lib/telegram-bot";
import { formatNotificationHtml } from "@/lib/telegram-format";
import { MUTE_BOT_NEWS_CALLBACK, notifyButtons } from "@/shared/notify-copy";

const faDate = new Intl.DateTimeFormat("fa-IR", {
  timeZone: "Asia/Tehran",
  weekday: "long",
  month: "long",
  day: "numeric"
});
const faTime = new Intl.DateTimeFormat("fa-IR", {
  timeZone: "Asia/Tehran",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23"
});

export async function sendBotNews(input: {
  communityId: string;
  type: string;
  title: string;
  body: string;
  eventPath?: string;
  buttonText?: string;
}) {
  const users = await prisma.user.findMany({
    where: {
      communityId: input.communityId,
      deletedAt: null,
      telegramId: { gt: 0 },
      OR: [{ profile: null }, { profile: { is: { notifyBotNews: true } } }]
    },
    select: { id: true, telegramId: true }
  });
  if (users.length === 0) return { sent: 0, failed: 0, total: 0 };

  await prisma.notification.createMany({
    data: users.map((user) => ({
      userId: user.id,
      type: input.type,
      title: input.title,
      body: input.body
    }))
  });

  const text = formatNotificationHtml(input.title, input.body);
  let sent = 0;
  let failed = 0;
  for (const user of users) {
    const result = await sendTelegramMessage({
      chatId: user.telegramId,
      text,
      parseMode: "HTML",
      openApp: true,
      eventPath: input.eventPath,
      buttonText: input.buttonText,
      muteNews: true
    });
    if (result.ok) sent += 1;
    else failed += 1;
    await new Promise((resolve) => setTimeout(resolve, 40));
  }
  return { sent, failed, total: users.length };
}

export async function handleMuteBotNews(input: {
  callbackId: string;
  data: string;
  telegramUserId?: number;
  chatId?: number;
  messageId?: number;
  replyMarkup?: {
    inline_keyboard?: Array<Array<Record<string, unknown>>>;
  };
}) {
  if (input.data !== MUTE_BOT_NEWS_CALLBACK) return false;

  const user = input.telegramUserId
    ? await prisma.user.findFirst({
        where: { telegramId: BigInt(input.telegramUserId), deletedAt: null },
        select: { id: true }
      })
    : null;
  if (!user) {
    await answerTelegramCallback(input.callbackId, "حسابت پیدا نشد. اول از ربات وارد شو.");
    return true;
  }

  await prisma.userProfile.upsert({
    where: { userId: user.id },
    update: { notifyBotNews: false },
    create: { userId: user.id, notifyBotNews: false }
  });
  await answerTelegramCallback(
    input.callbackId,
    "خبر برنامه خاموش شد. از تنظیمات پروفایل دوباره روشن می‌شود."
  );
  if (input.chatId && input.messageId && input.replyMarkup) {
    await dropMuteNewsButton({
      chatId: input.chatId,
      messageId: input.messageId,
      replyMarkup: input.replyMarkup
    });
  }
  return true;
}

function eventNewsCopy(event: {
  title: string;
  eventNumber: number;
  date: Date;
  startTime: Date;
  locationName: string;
}) {
  return {
    title: `برنامه ${event.eventNumber}`,
    body: [
      event.title,
      faDate.format(event.date),
      `شروع ${faTime.format(event.startTime)}`,
      event.locationName
    ].join("\n")
  };
}

export async function notifyMembersAboutEvent(event: {
  id: string;
  communityId: string;
  title: string;
  eventNumber: number;
  date: Date;
  startTime: Date;
  locationName: string;
  status: EventStatus;
}) {
  if (event.status !== EventStatus.PUBLISHED) return;
  const copy = eventNewsCopy(event);
  const existing = await prisma.event.findUnique({
    where: { id: event.id },
    select: { privateAnnounceAt: true }
  });
  if (existing?.privateAnnounceAt) {
    await editPrivateEventNews(event.id, copy);
    return;
  }

  const claimed = await prisma.event.updateMany({
    where: { id: event.id, privateAnnounceAt: null, status: EventStatus.PUBLISHED },
    data: { privateAnnounceAt: new Date() }
  });
  if (claimed.count === 0) {
    await editPrivateEventNews(event.id, copy);
    return;
  }

  const result = await sendEventNews(event, copy);
  logger.info("event_private_announce", { eventId: event.id, ...result });
}

async function sendEventNews(
  event: { id: string; communityId: string },
  copy: { title: string; body: string }
) {
  const users = await prisma.user.findMany({
    where: {
      communityId: event.communityId,
      deletedAt: null,
      telegramId: { gt: 0 },
      OR: [{ profile: null }, { profile: { is: { notifyBotNews: true } } }]
    },
    select: { id: true, telegramId: true }
  });
  if (users.length === 0) return { sent: 0, failed: 0, total: 0 };

  await prisma.notification.createMany({
    data: users.map((user) => ({
      userId: user.id,
      type: "EVENT_PUBLISHED",
      title: copy.title,
      body: copy.body
    }))
  });

  const text = formatNotificationHtml(copy.title, copy.body);
  let sent = 0;
  let failed = 0;
  for (const user of users) {
    const result = await sendTelegramMessage({
      chatId: user.telegramId,
      text,
      parseMode: "HTML",
      openApp: true,
      eventPath: `/events/${event.id}`,
      buttonText: notifyButtons.signup,
      muteNews: true
    });
    if (result.ok) {
      sent += 1;
      await prisma.eventBotNewsMessage.upsert({
        where: { eventId_userId: { eventId: event.id, userId: user.id } },
        update: { telegramMessageId: String(result.messageId) },
        create: {
          eventId: event.id,
          userId: user.id,
          telegramMessageId: String(result.messageId)
        }
      });
    } else {
      failed += 1;
    }
    await new Promise((resolve) => setTimeout(resolve, 40));
  }
  return { sent, failed, total: users.length };
}

async function editPrivateEventNews(
  eventId: string,
  copy: { title: string; body: string }
) {
  const rows = await prisma.eventBotNewsMessage.findMany({
    where: { eventId },
    select: {
      id: true,
      telegramMessageId: true,
      user: { select: { telegramId: true, deletedAt: true } }
    }
  });
  if (rows.length === 0) return;

  const text = formatNotificationHtml(copy.title, copy.body);
  let edited = 0;
  for (const row of rows) {
    if (!row.user.telegramId || row.user.deletedAt || row.user.telegramId <= 0) {
      continue;
    }
    const result = await editTelegramAnnouncement({
      chatId: row.user.telegramId,
      messageId: Number(row.telegramMessageId),
      text,
      eventPath: `/events/${eventId}`,
      buttonText: notifyButtons.signup,
      keepKeyboard: true
    });
    if (result.ok) edited += 1;
    else {
      logger.warn("event_private_announce_edit_failed", {
        eventId,
        reason: result.reason
      });
    }
    await new Promise((resolve) => setTimeout(resolve, 40));
  }
  logger.info("event_private_announce_edited", {
    eventId,
    edited,
    total: rows.length
  });
}

export async function notifyUnsentUpcomingEvents() {
  const events = await prisma.event.findMany({
    where: {
      deletedAt: null,
      status: EventStatus.PUBLISHED,
      privateAnnounceAt: null,
      startTime: { gte: new Date() }
    },
    select: {
      id: true,
      communityId: true,
      title: true,
      eventNumber: true,
      date: true,
      startTime: true,
      locationName: true,
      status: true
    }
  });
  for (const event of events) {
    await notifyMembersAboutEvent(event);
  }
  return events.length;
}
