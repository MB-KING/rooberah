"use server";

import { cookies } from "next/headers";
import { redirect, unstable_rethrow } from "next/navigation";
import { logger } from "@/lib/logger";
import { deleteOwnAccount } from "@/modules/auth/delete-account";
import { isDeleteAccountConfirmation } from "@/modules/auth/delete-account-policy";
import { requireCurrentUserPage } from "@/modules/auth/session";
import {
  clearTelegramSessionCookie,
  markLoggedOutCookie
} from "@/modules/auth/telegram-cookie";
import { AppError } from "@/shared/errors";

export async function deleteAccountAction(formData: FormData) {
  const user = await requireCurrentUserPage();
  if (!isDeleteAccountConfirmation(String(formData.get("confirmation") ?? ""))) {
    return {
      ok: false as const,
      message: "برای حذف، عبارت «حذف حساب» را دقیق بنویس."
    };
  }

  try {
    await deleteOwnAccount(user.id);
  } catch (error) {
    unstable_rethrow(error);
    if (error instanceof AppError) {
      return { ok: false as const, message: error.message };
    }
    logger.warn("account_delete_failed", {
      reason: error instanceof Error ? error.message : "unknown"
    });
    return {
      ok: false as const,
      message: "حذف انجام نشد. اتصال را چک کن و یک‌بار دیگر تلاش کن."
    };
  }

  const jar = await cookies();
  clearTelegramSessionCookie(jar);
  markLoggedOutCookie(jar);
  redirect("/");
}
