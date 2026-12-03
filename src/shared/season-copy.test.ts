import { describe, expect, it } from "vitest";
import {
  isSeasonResetConfirmation,
  seasonCloseHtml
} from "@/shared/season-copy";

describe("season close message", () => {
  it("names the leaders and the season counts", () => {
    const html = seasonCloseHtml({
      communityName: "رو به راه",
      leaders: [{ name: "سارا محمدی", xp: 320 }],
      events: 4,
      attendances: 28,
      newcomers: 6
    });
    expect(html).toContain("سارا محمدی");
    expect(html).toContain("۳۲۰");
    expect(html).toContain("۴ برنامه برگزار شد");
    expect(html).toContain("۲۸ حضور تأیید شد");
    expect(html).toContain("۶ همراه تازه آمد");
    expect(html).toContain("فصل جدید از صفر شروع شد");
    expect(html).toContain("پاک نمی‌شود");
  });

  it("accepts only the exact confirmation phrase", () => {
    expect(isSeasonResetConfirmation("  ریست فصل ")).toBe(true);
    expect(isSeasonResetConfirmation("ریست")).toBe(false);
  });
});
