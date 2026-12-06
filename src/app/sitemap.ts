import type { MetadataRoute } from "next";
import { prisma } from "@/lib/prisma";
import { publicEventStatuses } from "@/modules/events/event.repository";
import { publicSitemapEntries } from "@/shared/seo";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const events = await prisma.event.findMany({
    where: { deletedAt: null, status: { in: publicEventStatuses } },
    select: { id: true, updatedAt: true, date: true, status: true },
    orderBy: { date: "desc" }
  });

  return publicSitemapEntries({ now: new Date(), events });
}
