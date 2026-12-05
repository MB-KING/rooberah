import { describe, expect, it } from "vitest";
import { withoutMuteNewsButton } from "@/lib/telegram-bot";
import { APP_NAME } from "@/shared/brand";
import { MEETING_TIME_LABEL } from "@/shared/copy";
import {
  attendancePresentCopy,
  eventDayReminderCopy,
  eventTwoHourReminderCopy,
  feedbackInviteCopy,
  helpMessageLines,
  photoReviewedCopy,
  birthdayGroupCopy,
  groupSignupCopy,
  manualAddInviteCopy,
  registrationConfirmedCopy,
  registrationWaitlistedCopy,
  rewardRedeemedCopy,
  specialBadgeCopy,
  startMessageLines,
  TELEGRAM_CAPTION_LIMIT,
  TELEGRAM_MESSAGE_LIMIT
} from "@/shared/notify-copy";
import {
  formatBirthdayGroupHtml,
  formatEventAnnounceHtml,
  formatGroupSignupHtml,
  formatHelpMessageHtml,
  formatNotificationHtml as formatTelegramNotificationHtml,
  formatStartMessageHtml
} from "@/lib/telegram-format";

describe("notify copy", () => {
  it("greets a birthday with the past year count, or without it", () => {
    const attended = birthdayGroupCopy("رضا شیرازی", 6);
    expect(attended).toContain("رضا شیرازی عزیز");
    expect(attended).toContain("۶ بار همراه رو به راه بودی");
    expect(attended).toContain("همراه رو به راه باشی");
    const absent = birthdayGroupCopy("رضا شیرازی", 0);
    expect(absent).not.toContain("بار همراه");
    expect(absent).toContain("بیشتر همراه رو به راه باشی");
    expect(attended).not.toContain("شما");
    expect(absent).not.toContain("شما");
  });

  it("tags the birthday person and keeps a mixed-script name in place", () => {
    const html = formatBirthdayGroupHtml({
      name: "Ali Reza",
      telegramId: 4242n,
      presentCount: 2
    });
    expect(html).toContain('<a href="tg://user?id=4242">Ali Reza</a>');
    expect(html).toContain("\u200F\u2068");
    expect(html).toContain("۲ بار همراه رو به راه بودی");
    expect(html).not.toContain("شما");
  });

  it("asks a newly added person to finish their account", () => {
    const copy = manualAddInviteCopy("پیاده‌روی جمعه");
    expect(copy.body).toContain("«پیاده‌روی جمعه»");
    expect(copy.body).toContain("اطلاعاتت را کامل کن");
    expect(copy.body).not.toContain("شما");
  });

  it("announces a new group signup by name", () => {
    const copy = groupSignupCopy({
      name: "محمد باقری",
      eventTitle: "پیاده‌روی",
      eventNumber: 129
    });
    expect(copy.body).toContain("محمد باقری رو به راه شد.");
    expect(copy.body).toContain("«پیاده‌روی»");
    expect(copy.body).toContain(`برنامه 129 ${APP_NAME}`);
    expect(copy.body).not.toContain("شما");
  });

  it("keeps brand and informal tone", () => {
    const texts = [
      ...startMessageLines(),
      ...helpMessageLines(),
      registrationConfirmedCopy("پیاده جمعه").body,
      registrationWaitlistedCopy("پیاده جمعه").body,
      eventDayReminderCopy({
        title: "پیاده جمعه",
        meetingTimeLabel: "۱۹:۴۵",
        locationName: "آب و آتش"
      }).body,
      feedbackInviteCopy("پیاده جمعه").body,
      specialBadgeCopy("راهبر").body
    ].join("\n");

    expect(texts).toContain(APP_NAME);
    expect(texts).toContain("پیاده جمعه");
    expect(texts).not.toContain("هم مسیر");
    expect(texts).not.toContain("شما");
    expect(texts).not.toContain("Ham Masir");
  });

  it("uses shared time labels in reminders", () => {
    const day = eventDayReminderCopy({
      title: "تست",
      meetingTimeLabel: "۱۹:۴۵",
      locationName: "پردیسان"
    });
    const twoHours = eventTwoHourReminderCopy({
      title: "تست",
      dateLabel: "جمعه",
      meetingTimeLabel: "۱۹:۴۵",
      locationName: "پردیسان"
    });
    expect(day.body).toContain(MEETING_TIME_LABEL);
    expect(day.body).toContain("۱۹:۴۵");
    expect(twoHours.body).toContain(MEETING_TIME_LABEL);
    expect(twoHours.title).toContain("رو به راه‌مون کنیا");
    expect(twoHours.body).toContain("خیلی زود می‌بینمت");
  });

  it("mentions XP only when a photo actually earned it", () => {
    const withXp = photoReviewedCopy({
      eventTitle: "تست",
      approved: true,
      awardedXp: true
    });
    const withoutXp = photoReviewedCopy({
      eventTitle: "تست",
      approved: true,
      awardedXp: false
    });
    expect(withXp.body).toContain("امتیاز");
    expect(withoutXp.body).not.toContain("امتیاز");
  });

  it("includes reward codes when present", () => {
    expect(rewardRedeemedCopy("نوشیدنی", "ABC-1").body).toContain("ABC-1");
    expect(rewardRedeemedCopy("نوشیدنی").body).not.toContain("کد:");
  });

  it("tells present members they can send feedback after completion", () => {
    const done = attendancePresentCopy({
      eventTitle: "تست",
      eventCompleted: true
    });
    const live = attendancePresentCopy({
      eventTitle: "تست",
      eventCompleted: false
    });
    expect(done.body).toContain("حالا می‌توانی نظر و عکس");
    expect(live.body).toContain("بعد از اتمام برنامه");
  });
});

describe("telegram html formatters", () => {
  const event = {
    title: "۱۱۹امین برنامه پیاده روی گروهی",
    eventNumber: 119,
    date: new Date("2026-09-20T16:15:00.000Z"),
    meetingTime: new Date("2026-09-20T16:15:00.000Z"),
    startTime: new Date("2026-09-20T16:30:00.000Z"),
    locationName: "بوستان آب و آتش",
    description: "مسیر عصرگاهی برای دیدار و حرکت جمعی."
  };

  it("builds a group announce under the photo caption limit", () => {
    const html = formatEventAnnounceHtml(event);
    expect(html).toContain("همراهمون باش برای رشد");
    expect(html).toContain(`برنامه ${event.eventNumber} ${APP_NAME}`);
    expect(html).toContain(event.title);
    expect(html).toContain(MEETING_TIME_LABEL);
    expect(html).toContain("ساعت شروع مسیر");
    expect(html).toContain("۲۰:۰۰");
    expect(html).toContain("۱۹:۴۵");
    expect(html).toContain("<b>");
    expect(html).toContain("rooberah.net");
    expect(html).toContain("VPN");
    expect(html).not.toContain("شرکت کننده ها:");
    expect(html.length).toBeLessThanOrEqual(TELEGRAM_CAPTION_LIMIT);
    expect(html).not.toMatch(/<b>[^<]*$/);
  });

  it("shows the whole description instead of cutting it after 160 characters", () => {
    const description = `${"این هفته رقابت دوستانه و بازی داریم. ".repeat(6)}بازی تخته‌نرد تا آخر ادامه دارد.`;
    expect(description.length).toBeGreaterThan(160);
    const html = formatEventAnnounceHtml(
      { ...event, description },
      { participantNames: ["Reza Shirazi", "کیومرث فراهانی"] }
    );
    expect(html).toContain("بازی تخته‌نرد تا آخر ادامه دارد.");
    expect(html).toContain("۱. Reza Shirazi");
    expect(html).not.toContain("…");
  });

  it("keeps every participant when a very long description has to fit a caption", () => {
    const html = formatEventAnnounceHtml(
      { ...event, description: "توضیح کامل برنامه. ".repeat(200) },
      { participantNames: ["سارا حی"], maxLength: TELEGRAM_CAPTION_LIMIT }
    );
    expect(html.length).toBeLessThanOrEqual(TELEGRAM_CAPTION_LIMIT);
    expect(html).toContain("۱. سارا حی");
    expect(html).toContain("برای جزئیات و ثبت‌نام");
    expect(html).toContain("…");
  });

  it("appends numbered participant names at the end", () => {
    const html = formatEventAnnounceHtml(event, {
      participantNames: ["سارا حی", "فاطیما بستانی", "ترانه"]
    });
    expect(html).toContain("شرکت کننده ها:");
    expect(html).toContain("۱. سارا حی");
    expect(html).toContain("۲. فاطیما بستانی");
    expect(html).toContain("۳. ترانه");
    expect(html.indexOf("شرکت کننده ها:")).toBeGreaterThan(
      html.indexOf("برای جزئیات و ثبت‌نام")
    );
  });

  it("writes every participant name instead of summarizing the rest", () => {
    const names = [
      "علی <تست>",
      ...Array.from({ length: 80 }, (_, index) => `همراه ${index + 2}`)
    ];
    const html = formatEventAnnounceHtml(event, { participantNames: names });
    expect(html).toContain("۱. علی &lt;تست&gt;");
    expect(html).not.toContain("<تست>");
    expect(html).not.toContain("نفر دیگر");
    expect(html).toContain("۸۱. همراه 81");
    expect(html.length).toBeGreaterThan(TELEGRAM_CAPTION_LIMIT);
    expect(html.length).toBeLessThanOrEqual(TELEGRAM_MESSAGE_LIMIT);
  });

  it("escapes html in notification bodies", () => {
    const html = formatTelegramNotificationHtml(
      "ثبت‌نام <تست>",
      'متن با <script> و "نقل"'
    );
    expect(html).toContain("&lt;تست&gt;");
    expect(html).toContain("&lt;script&gt;");
    expect(html).not.toContain("<script>");
    expect(html.length).toBeLessThan(TELEGRAM_MESSAGE_LIMIT);
  });

  it("keeps the signup line right-to-left when the name is Latin", () => {
    const html = formatGroupSignupHtml({
      name: "Reza Shirazi",
      eventTitle: "پیاده‌روی عصر",
      eventNumber: 12
    });
    expect(html.startsWith("\u200F")).toBe(true);
    expect(html).toContain("<b>Reza Shirazi</b> رو به راه شد.");
    expect(html).not.toContain("rooberah.net");
    expect(html).not.toContain("VPN");
  });

  it("keeps start and help as valid html with the current brand", () => {
    const start = formatStartMessageHtml();
    const help = formatHelpMessageHtml();
    expect(start).toContain(`<b>به ${APP_NAME} خوش آمدی</b>`);
    expect(help).toContain(`<b>راهنمای ${APP_NAME}</b>`);
    expect(help).toContain("پروفایل و نشان");
    expect(start).not.toContain("هم مسیر");
    expect(help).not.toContain("هم مسیر");
    expect(start).not.toContain("rooberah.net");
    expect(help).not.toContain("VPN");
  });

  it("keeps the signup button when the news mute button is removed", () => {
    const markup = withoutMuteNewsButton({
      inline_keyboard: [
        [{ text: "مشاهده و ثبت‌نام", web_app: { url: "https://example.com" } }],
        [{ text: "دیگر این پیام‌ها نیاید", callback_data: "news:off" }]
      ]
    });
    expect(markup.inline_keyboard).toEqual([
      [{ text: "مشاهده و ثبت‌نام", web_app: { url: "https://example.com" } }]
    ]);
  });
});
