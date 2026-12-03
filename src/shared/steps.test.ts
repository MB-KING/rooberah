import { XPTransactionType } from "@prisma/client";
import { describe, expect, it } from "vitest";
import { visibleEarnPaths } from "@/shared/steps";

describe("visible earn paths", () => {
  it("lists the ways a member can earn points", () => {
    const labels = visibleEarnPaths().map((path) => path.label);
    expect(labels).toEqual([
      "حضور در برنامه",
      "تکمیل پروفایل",
      "دعوت دوست",
      "عکس برنامه"
    ]);
    expect(labels).not.toContain("ایجاد مزیت");
  });

  it("hides a path whose amount is zero", () => {
    const labels = visibleEarnPaths([
      { type: XPTransactionType.COMPLETE_PROFILE, amount: 0 }
    ]).map((path) => path.label);
    expect(labels).not.toContain("تکمیل پروفایل");
  });
});
