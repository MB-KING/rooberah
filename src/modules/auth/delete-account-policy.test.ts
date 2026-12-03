import { describe, expect, it } from "vitest";
import {
  canDeleteOwnAccount,
  isDeleteAccountConfirmation
} from "@/modules/auth/delete-account-policy";

describe("delete account confirmation", () => {
  it("accepts the exact phrase with surrounding space", () => {
    expect(isDeleteAccountConfirmation("  حذف حساب  ")).toBe(true);
    expect(isDeleteAccountConfirmation("حذف   حساب")).toBe(true);
    expect(isDeleteAccountConfirmation("حذف\u200cحساب")).toBe(true);
  });

  it("rejects a short or different phrase", () => {
    expect(isDeleteAccountConfirmation("")).toBe(false);
    expect(isDeleteAccountConfirmation("حذف")).toBe(false);
    expect(isDeleteAccountConfirmation("حذف حساب.")).toBe(false);
  });
});

describe("delete account guard", () => {
  it("lets a member delete their account", () => {
    expect(
      canDeleteOwnAccount({ isSuperAdmin: false, otherActiveSuperAdmins: 0 })
    ).toBe(true);
  });

  it("keeps the last super admin", () => {
    expect(
      canDeleteOwnAccount({ isSuperAdmin: true, otherActiveSuperAdmins: 0 })
    ).toBe(false);
  });

  it("lets a super admin leave when another one remains", () => {
    expect(
      canDeleteOwnAccount({ isSuperAdmin: true, otherActiveSuperAdmins: 1 })
    ).toBe(true);
  });
});
