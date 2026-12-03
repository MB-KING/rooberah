import { EventStatus, TelegramResourceType } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { logger } from "@/lib/logger";
import { sendTelegramMessage } from "@/lib/telegram-bot";
import { logActivity } from "@/modules/activity/activity.service";
import { seasonCloseHtml } from "@/shared/season-copy";
import { getDisplayName } from "@/shared/privacy";

const LEADER_LIMIT = 10;

export async function resetSeason(input: {
  communityId: string;
  actorUserId: string;
}) {
  const community = await prisma.community.findUnique({
    where: { id: input.communityId },
    select: { id: true, name: true, seasonStartedAt: true }
  });
  if (!community) {
    return { ok: false as const, reason: "missing" as const };
  }

  const since = community.seasonStartedAt ?? new Date(0);
  const [leaders, events, attendances, newcomers, targets] = await Promise.all([
    prisma.user.findMany({
      where: { communityId: community.id, deletedAt: null, xp: { gt: 0 } },
      orderBy: [{ xp: "desc" }, { joinedAt: "asc" }],
      take: LEADER_LIMIT,
      select: {
        xp: true,
        firstName: true,
        lastName: true,
        username: true
      }
    }),
    prisma.event.count({
      where: {
        communityId: community.id,
        deletedAt: null,
        status: EventStatus.COMPLETED,
        date: { gte: since }
      }
    }),
    prisma.attendance.count({
      where: {
        status: "PRESENT",
        event: {
          communityId: community.id,
          deletedAt: null,
          status: EventStatus.COMPLETED,
          date: { gte: since }
        }
      }
    }),
    prisma.user.count({
      where: {
        communityId: community.id,
        deletedAt: null,
        joinedAt: { gte: since }
      }
    }),
    prisma.telegramResource.findMany({
      where: {
        communityId: community.id,
        isActive: true,
        telegramChatId: { not: null },
        type: { in: [TelegramResourceType.GROUP, TelegramResourceType.CHANNEL] }
      },
      select: {
        type: true,
        telegramChatId: true,
        telegramThreadId: true
      }
    })
  ]);

  if (targets.length === 0) {
    return { ok: false as const, reason: "no-targets" as const };
  }

  const text = seasonCloseHtml({
    communityName: community.name,
    leaders: leaders.map((user) => ({
      name: getDisplayName(user),
      xp: user.xp
    })),
    events,
    attendances,
    newcomers
  });

  let sent = 0;
  for (const target of targets) {
    if (!target.telegramChatId) continue;
    const result = await sendTelegramMessage({
      chatId: target.telegramChatId,
      text,
      parseMode: "HTML",
      threadId:
        target.type === TelegramResourceType.GROUP
          ? target.telegramThreadId
          : null
    });
    if (result.ok) {
      sent += 1;
    } else {
      logger.warn("season_close_announce_failed", {
        reason: result.reason
      });
    }
  }

  if (sent === 0) {
    return { ok: false as const, reason: "announce-failed" as const };
  }

  const endedAt = new Date();
  await prisma.$transaction([
    prisma.season.create({
      data: {
        communityId: community.id,
        startedAt: since,
        endedAt,
        events,
        attendances,
        newcomers,
        leaders: leaders.map((user) => ({
          name: getDisplayName(user),
          xp: user.xp
        }))
      }
    }),
    prisma.user.updateMany({
      where: { communityId: community.id },
      data: { xp: 0, level: 1 }
    }),
    prisma.community.update({
      where: { id: community.id },
      data: { seasonStartedAt: endedAt }
    })
  ]);

  await logActivity({
    actorUserId: input.actorUserId,
    action: "SEASON_RESET",
    entityType: "Community",
    entityId: community.id,
    metadata: { sent, events, attendances, newcomers }
  }).catch(() => undefined);

  return { ok: true as const, sent };
}
