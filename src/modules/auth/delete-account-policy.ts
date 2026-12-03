export const DELETE_ACCOUNT_CONFIRMATION = "حذف حساب";

export const LAST_SUPER_ADMIN_DELETE_MESSAGE =
  "این حساب تنها مدیر اصلی جامعه است و از اینجا حذف نمی‌شود.";

export function isDeleteAccountConfirmation(value: string) {
  const normalized = value
    .replace(/[\u200c\u00a0]/g, " ")
    .trim()
    .replace(/\s+/g, " ");
  return normalized === DELETE_ACCOUNT_CONFIRMATION;
}

export function canDeleteOwnAccount(input: {
  isSuperAdmin: boolean;
  otherActiveSuperAdmins: number;
}) {
  if (!input.isSuperAdmin) return true;
  return input.otherActiveSuperAdmins > 0;
}
