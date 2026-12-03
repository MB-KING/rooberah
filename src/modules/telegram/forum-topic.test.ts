import { describe, expect, it } from "vitest";
import {
  chosenTopicTitle,
  forumTopicOptionLabel
} from "@/modules/telegram/forum-topic";

describe("forum topic titles", () => {
  it("keeps a learned category name instead of the numeric id", () => {
    expect(
      chosenTopicTitle({
        learned: "پیاده‌روی",
        threadId: 42,
        current: "تاپیک 42"
      })
    ).toBe("پیاده‌روی");
  });

  it("does not replace a saved name with the numeric placeholder", () => {
    expect(
      chosenTopicTitle({
        threadId: 42,
        current: "برنامه‌های آزاد"
      })
    ).toBe("برنامه‌های آزاد");
  });

  it("shows the category name in the admin list", () => {
    expect(
      forumTopicOptionLabel({
        groupName: "رو به راه",
        title: "پیاده‌روی",
        threadId: 42
      })
    ).toBe("رو به راه — پیاده‌روی");
    expect(
      forumTopicOptionLabel({
        groupName: "رو به راه",
        title: "تاپیک 42",
        threadId: 42
      })
    ).toBe("رو به راه — دسته بدون نام");
  });
});
