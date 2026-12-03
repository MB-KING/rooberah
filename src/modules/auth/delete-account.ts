import { Prisma, RegistrationStatus, Role } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { logActivity } from "@/modules/activity/activity.service";
import {
  canDeleteOwnAccount,
  LAST_SUPER_ADMIN_DELETE_MESSAGE
} from "@/modules/auth/delete-account-policy";
import { releasedTelegramId } from "@/modules/auth/released-telegram-id";
import { RegistrationService } from "@/modules/registrations/registration.service";
import { AppError } from "@/shared/errors";

export async function deleteOwnAccount(userId: string) {
  const user = await prisma.user.findFirst({
    where: { id: userId, deletedAt: null },
    select: { id: true, roles: { select: { role: true } } }
  });
  if (!user) {
    throw new AppError("UNAUTHORIZED", "برای ادامه با تلگرام وارد شو.", 401);
  }

  const isSuperAdmin = user.roles.some((role) => role.role === Role.SUPER_ADMIN);
  if (isSuperAdmin) {
    const otherActiveSuperAdmins = await prisma.user.count({
      where: {
        id: { not: user.id },
        deletedAt: null,
        roles: { some: { role: Role.SUPER_ADMIN } }
      }
    });
    if (!canDeleteOwnAccount({ isSuperAdmin, otherActiveSuperAdmins })) {
      throw new AppError("FORBIDDEN", LAST_SUPER_ADMIN_DELETE_MESSAGE, 403);
    }
  }

  const registrations = await prisma.eventRegistration.findMany({
    where: {
      userId: user.id,
      status: { in: [RegistrationStatus.REGISTERED, RegistrationStatus.WAITLISTED] }
    },
    select: { eventId: true }
  });

  const registrationsApi = new RegistrationService();
  for (const registration of registrations) {
    try {
      await registrationsApi.cancel(user.id, registration.eventId, {
        notifySelf: false
      });
    } catch (error) {
      if (
        error instanceof AppError &&
        (error.code === "REGISTRATION_NOT_FOUND" || error.code === "EVENT_NOT_FOUND")
      ) {
        continue;
      }
      throw error;
    }
  }

  const freedTelegramId = await unusedReleasedTelegramId();
  await prisma.$transaction([
    prisma.user.update({
      where: { id: user.id },
      data: {
        deletedAt: new Date(),
        telegramId: freedTelegramId,
        firstName: null,
        lastName: null,
        username: null,
        photoUrl: null,
        telegramPhotoUrl: null,
        languageCode: null,
        workCategoryId: null
      }
    }),
    prisma.userProfile.updateMany({
      where: { userId: user.id },
      data: {
        bio: null,
        skills: null,
        businessName: null,
        socialLinks: Prisma.JsonNull,
        phoneNumber: null,
        birthDate: null,
        workStatus: null,
        showInMembersDirectory: false,
        showTelegramUsername: false,
        showBusiness: false,
        showAttendanceCount: false,
        showSkills: false,
        showSocialLinks: false,
        showWorkCategory: false,
        showWorkStatus: false,
        notifyBotNews: false
      }
    })
  ]);

  await logActivity({
    actorUserId: user.id,
    action: "ACCOUNT_DELETED",
    entityType: "User",
    entityId: user.id
  }).catch(() => undefined);
}

async function unusedReleasedTelegramId() {
  for (let attempt = 0; attempt < 5; attempt += 1) {
    const telegramId = releasedTelegramId();
    const taken = await prisma.user.findUnique({
      where: { telegramId },
      select: { id: true }
    });
    if (!taken) return telegramId;
  }
  throw new AppError("UNEXPECTED_ERROR", "حذف انجام نشد. یک‌بار دیگر تلاش کن.", 500);
}
