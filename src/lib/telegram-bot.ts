import { config } from "@/lib/config";
import { APP_NAME } from "@/shared/brand";
import { MUTE_BOT_NEWS_CALLBACK, notifyButtons } from "@/shared/notify-copy";
import { logger } from "@/lib/logger";
import {
  formatHelpMessageHtml,
  formatStartMessageHtml,
  isGroupOrChannelChat,
  stripHtml,
  startParamFromPath,
  telegramDeepLink
} from "@/lib/telegram-format";

const apiBase = `https://api.telegram.org/bot${config.TELEGRAM_BOT_TOKEN}`;

export type TelegramSendResult = {
  ok: true;
  messageId: number;
} | {
  ok: false;
  reason: string;
};

type TelegramMessage = {
  message_id: number;
};

async function callTelegram<T>(
  method: string,
  body?: Record<string, unknown>
): Promise<T> {
  const response = await fetch(`${apiBase}/${method}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: body ? JSON.stringify(body) : undefined,
    cache: "no-store"
  });
  const payload = (await response.json()) as {
    ok: boolean;
    description?: string;
    result: T;
  };
  if (!payload.ok) {
    throw new Error(payload.description ?? `Telegram API failed: ${method}`);
  }
  return payload.result;
}

async function callTelegramForm<T>(method: string, form: FormData): Promise<T> {
  const response = await fetch(`${apiBase}/${method}`, {
    method: "POST",
    body: form,
    cache: "no-store"
  });
  const payload = (await response.json()) as {
    ok: boolean;
    description?: string;
    result: T;
  };
  if (!payload.ok) {
    throw new Error(payload.description ?? `Telegram API failed: ${method}`);
  }
  return payload.result;
}

function photoBlobFromBuffer(buffer: Buffer, contentType: string) {
  const bytes = new Uint8Array(buffer.byteLength);
  bytes.set(buffer);
  return new Blob([bytes], { type: contentType });
}

export function appPublicUrl() {
  return (
    process.env.NEXT_PUBLIC_APP_URL?.replace(/\/$/, "") ||
    "https://rooberah.mbking.info"
  );
}

type AppInlineButton =
  | { text: string; url: string }
  | { text: string; web_app: { url: string } }
  | { text: string; callback_data: string };

type ReplyMarkup = {
  inline_keyboard?: Array<Array<Record<string, unknown>>>;
};

function buildAppKeyboard(input: {
  chatId: string;
  eventPath?: string;
  buttonText?: string;
  muteNews?: boolean;
}): { inline_keyboard: AppInlineButton[][] } {
  const label = input.buttonText ?? `باز کردن ${APP_NAME}`;
  const httpsApp = appPublicUrl().startsWith("https://");
  // Query, not a hash: Telegram will not launch a Mini App whose button URL contains #.
  const webAppUrl = input.eventPath
    ? `${appPublicUrl()}/?e=${encodeURIComponent(startParamFromPath(input.eventPath))}`
    : appPublicUrl();

  const openButton: AppInlineButton =
    isGroupOrChannelChat(input.chatId) || !httpsApp
      ? { text: label, url: telegramDeepLink(input.eventPath) }
      : { text: label, web_app: { url: webAppUrl } };

  const inline_keyboard: AppInlineButton[][] = [[openButton]];
  if (input.muteNews) {
    inline_keyboard.push([
      { text: notifyButtons.muteNews, callback_data: MUTE_BOT_NEWS_CALLBACK }
    ]);
  }
  return { inline_keyboard };
}

export function withoutMuteNewsButton(markup?: ReplyMarkup) {
  const inline_keyboard = (markup?.inline_keyboard ?? [])
    .map((row) =>
      row.filter((button) => button.callback_data !== MUTE_BOT_NEWS_CALLBACK)
    )
    .filter((row) => row.length > 0);
  return { inline_keyboard };
}

export async function setupTelegramBot() {
  const url = appPublicUrl();

  await callTelegram("setMyCommands", {
    commands: [
      { command: "start", description: `شروع ${APP_NAME}` },
      { command: "app", description: "باز کردن مینی‌اپ" },
      { command: "help", description: "راهنما" },
      { command: "add", description: "افزودن همین شخص به برنامه (ادمین، ریپلی)" },
      { command: "photo", description: "بردن عکس گروه به برنامه (ادمین، ریپلی)" },
      { command: "addgroup", description: "ثبت گروه فعلی (سوپرادمین)" },
      { command: "removegroup", description: "غیرفعال‌سازی گروه (سوپرادمین)" },
      { command: "groupstatus", description: "وضعیت گروه (سوپرادمین)" }
    ]
  });

  await callTelegram("setMyCommands", {
    scope: { type: "all_group_chats" },
    commands: [
      { command: "add", description: "افزودن همین شخص به برنامه (ریپلی)" },
      { command: "photo", description: "بردن عکس گروه به برنامه (ریپلی)" },
      { command: "addgroup", description: "ثبت گروه فعلی (سوپرادمین)" },
      { command: "removegroup", description: "غیرفعال‌سازی گروه (سوپرادمین)" },
      { command: "groupstatus", description: "وضعیت گروه (سوپرادمین)" }
    ]
  });

  await callTelegram("setChatMenuButton", {
    menu_button: {
      type: "web_app",
      text: APP_NAME,
      web_app: { url }
    }
  });

  await callTelegram("setWebhook", {
    url: `${url}/api/telegram/webhook`,
    allowed_updates: ["message", "callback_query", "my_chat_member", "chat_member"]
  });

  return { appUrl: url, webhook: `${url}/api/telegram/webhook` };
}

export async function sendStartMessage(
  chatId: number | string | bigint,
  eventPath?: string | null
) {
  const id = chatId.toString();
  return callTelegram<TelegramMessage>("sendMessage", {
    chat_id: id,
    text: formatStartMessageHtml(),
    parse_mode: "HTML",
    disable_web_page_preview: true,
    reply_markup: buildAppKeyboard({
      chatId: id,
      eventPath: eventPath || undefined,
      buttonText: eventPath ? notifyButtons.signup : `باز کردن ${APP_NAME}`
    })
  });
}

export async function pinTelegramMessage(input: {
  chatId: number | string | bigint;
  messageId: number;
}) {
  try {
    await callTelegram("pinChatMessage", {
      chat_id: input.chatId.toString(),
      message_id: input.messageId,
      disable_notification: true
    });
    return true;
  } catch (error) {
    logger.warn("telegram_pin_failed", {
      chatId: input.chatId.toString(),
      reason: error instanceof Error ? error.message : "unknown"
    });
    return false;
  }
}

export async function deleteTelegramMessage(input: {
  chatId: number | string | bigint;
  messageId: number;
}) {
  try {
    await callTelegram("deleteMessage", {
      chat_id: input.chatId.toString(),
      message_id: input.messageId
    });
    return true;
  } catch (error) {
    logger.warn("telegram_delete_failed", {
      chatId: input.chatId.toString(),
      reason: error instanceof Error ? error.message : "unknown"
    });
    return false;
  }
}

export async function editTelegramPhoto(input: {
  chatId: number | string | bigint;
  messageId: number;
  photoFileId: string;
  caption: string;
  eventPath?: string;
  buttonText?: string;
}): Promise<TelegramSendResult> {
  const chatId = input.chatId.toString();
  try {
    await callTelegram("editMessageMedia", {
      chat_id: chatId,
      message_id: input.messageId,
      media: {
        type: "photo",
        media: input.photoFileId,
        caption: input.caption.slice(0, 1024),
        parse_mode: "HTML"
      },
      reply_markup: buildAppKeyboard({
        chatId,
        eventPath: input.eventPath,
        buttonText: input.buttonText
      })
    });
    return { ok: true, messageId: input.messageId };
  } catch (error) {
    const reason = error instanceof Error ? error.message : "unknown";
    if (/message is not modified/i.test(reason)) {
      return { ok: true, messageId: input.messageId };
    }
    logger.warn("telegram_edit_media_failed", { chatId, reason });
    return { ok: false, reason };
  }
}

export async function sendHelpMessage(chatId: number | string | bigint) {
  const id = chatId.toString();
  return callTelegram<TelegramMessage>("sendMessage", {
    chat_id: id,
    text: formatHelpMessageHtml(),
    parse_mode: "HTML",
    disable_web_page_preview: true,
    reply_markup: buildAppKeyboard({
      chatId: id,
      buttonText: `باز کردن ${APP_NAME}`
    })
  });
}

async function sendWithHtmlFallback(input: {
  method: "sendMessage" | "sendPhoto" | "editMessageText" | "editMessageCaption";
  body: Record<string, unknown>;
  htmlText: string;
  textField: "text" | "caption";
}): Promise<TelegramMessage> {
  try {
    return await callTelegram<TelegramMessage>(input.method, {
      ...input.body,
      [input.textField]: input.htmlText,
      parse_mode: "HTML"
    });
  } catch (error) {
    const reason = error instanceof Error ? error.message : "unknown";
    if (!/parse|entities|can't find end/i.test(reason)) {
      throw error;
    }
    logger.warn("telegram_html_fallback", { reason });
    return callTelegram<TelegramMessage>(input.method, {
      ...input.body,
      [input.textField]: stripHtml(input.htmlText)
    });
  }
}

function withReply<T extends Record<string, unknown>>(
  body: T,
  replyToMessageId?: number
): T {
  if (replyToMessageId && replyToMessageId > 0) {
    return { ...body, reply_to_message_id: replyToMessageId };
  }
  return body;
}

function withThread<T extends Record<string, unknown>>(
  body: T,
  threadId?: number | null
): T {
  if (threadId && threadId > 0) {
    return { ...body, message_thread_id: threadId };
  }
  return body;
}

export async function downloadTelegramFile(fileId: string) {
  const file = await callTelegram<{ file_path?: string }>("getFile", { file_id: fileId });
  if (!file.file_path) {
    throw new Error("Telegram file has no path");
  }
  const response = await fetch(
    `https://api.telegram.org/file/bot${config.TELEGRAM_BOT_TOKEN}/${file.file_path}`,
    { cache: "no-store" }
  );
  if (!response.ok) {
    throw new Error("Telegram file download failed");
  }
  const filename = file.file_path.split("/").pop() || "event-photo.jpg";
  const mimeType = filename.endsWith(".png")
    ? "image/png"
    : filename.endsWith(".webp")
      ? "image/webp"
      : "image/jpeg";
  return {
    buffer: Buffer.from(await response.arrayBuffer()),
    filename,
    mimeType
  };
}

export async function answerTelegramCallback(callbackId: string, text?: string) {
  try {
    await callTelegram("answerCallbackQuery", {
      callback_query_id: callbackId,
      text
    });
  } catch (error) {
    logger.warn("telegram_answer_callback_failed", {
      reason: error instanceof Error ? error.message : "unknown"
    });
  }
}

export async function editTelegramMessage(input: {
  chatId: number | string | bigint;
  messageId: number;
  text: string;
}) {
  try {
    await callTelegram("editMessageText", {
      chat_id: input.chatId.toString(),
      message_id: input.messageId,
      text: input.text.slice(0, 4096),
      parse_mode: "HTML",
      disable_web_page_preview: true,
      reply_markup: { inline_keyboard: [] }
    });
    return true;
  } catch (error) {
    logger.warn("telegram_edit_message_failed", {
      reason: error instanceof Error ? error.message : "unknown"
    });
    return false;
  }
}

export async function sendTelegramMessage(input: {
  chatId: number | string | bigint;
  text: string;
  openApp?: boolean;
  eventPath?: string;
  buttonText?: string;
  parseMode?: "HTML";
  threadId?: number | null;
  replyToMessageId?: number;
  muteNews?: boolean;
  inlineKeyboard?: {
    inline_keyboard: Array<Array<{ text: string; callback_data: string }>>;
  };
}): Promise<TelegramSendResult> {
  const chatId = input.chatId.toString();
  const html = input.parseMode === "HTML";
  const text = input.text.slice(0, 4096);
  const keyboard =
    input.inlineKeyboard ??
    (input.openApp
      ? buildAppKeyboard({
          chatId,
          eventPath: input.eventPath,
          buttonText: input.buttonText,
          muteNews: input.muteNews
        })
      : undefined);

  try {
    const result =
      html
        ? await sendWithHtmlFallback({
            method: "sendMessage",
            htmlText: text,
            textField: "text",
            body: withThread(
              withReply(
                {
                  chat_id: chatId,
                  disable_web_page_preview: true,
                  reply_markup: keyboard
                },
                input.replyToMessageId
              ),
              input.threadId
            )
          })
        : await callTelegram<TelegramMessage>(
            "sendMessage",
            withThread(
              withReply(
                {
                  chat_id: chatId,
                  text,
                  disable_web_page_preview: true,
                  reply_markup: keyboard
                },
                input.replyToMessageId
              ),
              input.threadId
            )
          );

    return { ok: true, messageId: result.message_id };
  } catch (error) {
    const reason = error instanceof Error ? error.message : "unknown";
    logger.warn("telegram_send_failed", { chatId, reason });
    return { ok: false, reason };
  }
}

export async function editTelegramAnnouncement(input: {
  chatId: number | string | bigint;
  messageId: number;
  text: string;
  eventPath?: string;
  buttonText?: string;
  keepKeyboard?: boolean;
}): Promise<TelegramSendResult> {
  const chatId = input.chatId.toString();
  const keyboard = input.keepKeyboard
    ? undefined
    : buildAppKeyboard({
        chatId,
        eventPath: input.eventPath,
        buttonText: input.buttonText
      });
  const shared = {
    chat_id: chatId,
    message_id: input.messageId,
    ...(keyboard ? { reply_markup: keyboard } : {})
  };
  const text = input.text.slice(0, 4096);
  const caption = text.slice(0, 1024);

  const textEdit = await editAnnouncementField({
    method: "editMessageText",
    textField: "text",
    htmlText: text,
    body: { ...shared, disable_web_page_preview: true }
  });
  if (textEdit.ok) return { ok: true, messageId: input.messageId };

  const captionEdit = await editAnnouncementField({
    method: "editMessageCaption",
    textField: "caption",
    htmlText: caption,
    body: shared
  });
  if (captionEdit.ok) return { ok: true, messageId: input.messageId };

  const reason = captionEdit.reason || textEdit.reason;
  logger.warn("telegram_edit_announce_failed", { chatId, reason });
  return { ok: false, reason };
}

async function editAnnouncementField(input: {
  method: "editMessageText" | "editMessageCaption";
  textField: "text" | "caption";
  htmlText: string;
  body: Record<string, unknown>;
}): Promise<{ ok: true } | { ok: false; reason: string }> {
  try {
    await sendWithHtmlFallback({
      method: input.method,
      htmlText: input.htmlText,
      textField: input.textField,
      body: input.body
    });
    return { ok: true };
  } catch (error) {
    const reason = error instanceof Error ? error.message : "unknown";
    if (/message is not modified/i.test(reason)) return { ok: true };
    return { ok: false, reason };
  }
}

export async function dropMuteNewsButton(input: {
  chatId: number | string | bigint;
  messageId: number;
  replyMarkup?: ReplyMarkup;
}) {
  try {
    await callTelegram("editMessageReplyMarkup", {
      chat_id: input.chatId.toString(),
      message_id: input.messageId,
      reply_markup: withoutMuteNewsButton(input.replyMarkup)
    });
    return true;
  } catch (error) {
    const reason = error instanceof Error ? error.message : "unknown";
    if (/message is not modified/i.test(reason)) return true;
    logger.warn("telegram_drop_mute_failed", { reason });
    return false;
  }
}

export async function editTelegramReplyMarkup(input: {
  chatId: number | string | bigint;
  messageId: number;
  eventPath?: string;
  buttonText?: string;
}): Promise<TelegramSendResult> {
  const chatId = input.chatId.toString();
  try {
    await callTelegram("editMessageReplyMarkup", {
      chat_id: chatId,
      message_id: input.messageId,
      reply_markup: buildAppKeyboard({
        chatId,
        eventPath: input.eventPath,
        buttonText: input.buttonText
      })
    });
    return { ok: true, messageId: input.messageId };
  } catch (error) {
    const reason = error instanceof Error ? error.message : "unknown";
    logger.warn("telegram_edit_markup_failed", { chatId, reason });
    return { ok: false, reason };
  }
}

export async function sendTelegramPhoto(input: {
  chatId: number | string | bigint;
  photoFileId: string;
  caption: string;
  openApp?: boolean;
  eventPath?: string;
  buttonText?: string;
  threadId?: number | null;
}): Promise<TelegramSendResult> {
  const chatId = input.chatId.toString();
  const keyboard = input.openApp
    ? buildAppKeyboard({
        chatId,
        eventPath: input.eventPath,
        buttonText: input.buttonText
      })
    : undefined;

  const caption = input.caption.slice(0, 1024);

  try {
    const result = await sendWithHtmlFallback({
      method: "sendPhoto",
      htmlText: caption,
      textField: "caption",
      body: withThread(
        {
          chat_id: chatId,
          photo: input.photoFileId,
          reply_markup: keyboard
        },
        input.threadId
      )
    });
    return { ok: true, messageId: result.message_id };
  } catch (error) {
    const reason = error instanceof Error ? error.message : "unknown";
    logger.warn("telegram_photo_failed", { chatId, reason });
    // Fall back to text-only announce if photo send fails.
    return sendTelegramMessage({
      chatId,
      text: input.caption,
      parseMode: "HTML",
      openApp: input.openApp,
      eventPath: input.eventPath,
      buttonText: input.buttonText,
      threadId: input.threadId
    });
  }
}

export async function sendTelegramPhotoBuffer(input: {
  chatId: number | string | bigint;
  photo: Buffer;
  filename?: string;
  contentType?: string;
  caption: string;
  openApp?: boolean;
  eventPath?: string;
  buttonText?: string;
  threadId?: number | null;
}): Promise<TelegramSendResult> {
  const chatId = input.chatId.toString();
  const contentType = input.contentType || "image/png";
  const filename = input.filename || "rooberah-share.png";
  const keyboard = input.openApp
    ? buildAppKeyboard({
        chatId,
        eventPath: input.eventPath,
        buttonText: input.buttonText
      })
    : undefined;
  const caption = input.caption.slice(0, 1024);

  const buildForm = (html: boolean, text: string) => {
    const form = new FormData();
    form.append("chat_id", chatId);
    form.append("caption", text);
    if (html) form.append("parse_mode", "HTML");
    if (keyboard) form.append("reply_markup", JSON.stringify(keyboard));
    if (input.threadId && input.threadId > 0) {
      form.append("message_thread_id", String(input.threadId));
    }
    form.append("photo", photoBlobFromBuffer(input.photo, contentType), filename);
    return form;
  };

  const useHtml = /<\/?[a-z][\s\S]*>/i.test(caption);

  try {
    try {
      const result = await callTelegramForm<TelegramMessage>(
        "sendPhoto",
        buildForm(useHtml, caption)
      );
      return { ok: true, messageId: result.message_id };
    } catch (error) {
      const reason = error instanceof Error ? error.message : "unknown";
      if (!/parse|entities|can't find end/i.test(reason)) {
        throw error;
      }
      logger.warn("telegram_html_fallback", { reason });
      const result = await callTelegramForm<TelegramMessage>(
        "sendPhoto",
        buildForm(false, stripHtml(caption))
      );
      return { ok: true, messageId: result.message_id };
    }
  } catch (error) {
    const reason = error instanceof Error ? error.message : "unknown";
    logger.warn("telegram_photo_buffer_failed", { chatId, reason });
    return { ok: false, reason };
  }
}

export async function savePreparedInlinePhoto(input: {
  telegramUserId: number | string | bigint;
  photoUrl: string;
  thumbnailUrl?: string;
  photoWidth?: number;
  photoHeight?: number;
  caption: string;
  buttonUrl?: string;
  buttonText?: string;
}): Promise<{ id: string; expirationDate: number }> {
  const caption = input.caption.slice(0, 1024);
  const keyboard = input.buttonUrl
    ? {
        inline_keyboard: [
          [
            {
              text: input.buttonText ?? "🥾 باز کردن برنامه",
              url: input.buttonUrl
            }
          ]
        ]
      }
    : undefined;
  const result = await callTelegram<{
    id: string;
    expiration_date: number;
  }>("savePreparedInlineMessage", {
    user_id: Number(input.telegramUserId.toString()),
    allow_user_chats: true,
    allow_group_chats: true,
    allow_channel_chats: true,
    result: {
      type: "photo",
      id: `share-${Date.now().toString(36)}`,
      photo_url: input.photoUrl,
      thumbnail_url: input.thumbnailUrl ?? input.photoUrl,
      photo_width: input.photoWidth,
      photo_height: input.photoHeight,
      caption,
      reply_markup: keyboard
    }
  });
  return { id: result.id, expirationDate: result.expiration_date };
}

export type TelegramChatMemberLookup =
  | { kind: "status"; status: string }
  | { kind: "not_member" }
  | { kind: "unverifiable"; reason: string };

export async function lookupTelegramChatMember(
  chatId: bigint | number | string,
  telegramUserId: bigint | number
): Promise<TelegramChatMemberLookup> {
  const response = await fetch(`${apiBase}/getChatMember`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      chat_id: String(chatId),
      user_id: Number(telegramUserId.toString())
    }),
    cache: "no-store"
  });
  const payload = (await response.json()) as {
    ok: boolean;
    description?: string;
    result?: { status?: string };
  };
  if (payload.ok && payload.result?.status) {
    return { kind: "status", status: payload.result.status };
  }

  const description = payload.description ?? "unknown";
  if (/user not found|PARTICIPANT_ID_INVALID|USER_ID_INVALID/i.test(description)) {
    return { kind: "not_member" };
  }
  return { kind: "unverifiable", reason: description };
}
