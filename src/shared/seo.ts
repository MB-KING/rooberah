import { APP_NAME, APP_SLOGAN } from "@/shared/brand";
import { publicAppUrl } from "@/shared/share";

/** Shown in search results for the home page. Leads with the community name. */
export const SITE_DESCRIPTION = `${APP_NAME}؛ ${APP_SLOGAN}. برنامه‌های پیاده‌روی گروهی را ببین، ثبت‌نام کن و با همراهان هم‌قدم شو.`;

export const EVENTS_PAGE_TITLE = "برنامه‌های پیاده‌روی";
export const EVENTS_PAGE_DESCRIPTION = `برنامه‌های پیاده‌روی ${APP_NAME}. زمان، محل قرار و ثبت‌نام هر برنامه این‌جاست.`;

export const COMMUNITY_PAGE_TITLE = "گروه و کانال";
export const COMMUNITY_PAGE_DESCRIPTION = `گروه و کانال رسمی ${APP_NAME}.`;

/** Paths that must not be indexed. Event pages stay public. */
export const privatePathPrefixes = [
  "/admin",
  "/me",
  "/members",
  "/notifications",
  "/open-in-telegram",
  "/api"
] as const;

export const privateRobots = {
  index: false,
  follow: false
} as const;

export function absoluteUrl(path = "/") {
  const base = publicAppUrl();
  if (path === "/" || path === "") return `${base}/`;
  return `${base}${path.startsWith("/") ? path : `/${path}`}`;
}

export function isIndexablePath(pathname: string) {
  const path = (pathname.split("?")[0] || "/").replace(/\/+$/, "") || "/";
  if (path.includes("/participants")) return false;
  return !privatePathPrefixes.some(
    (prefix) => path === prefix || path.startsWith(`${prefix}/`)
  );
}

export function eventMetaDescription(title: string, description: string | null) {
  const trimmed = description?.replace(/\s+/g, " ").trim();
  if (trimmed) return Array.from(trimmed).slice(0, 160).join("");
  return `برنامهٔ «${title}» در ${APP_NAME}. زمان، محل قرار و ثبت‌نام.`;
}

export function organizationJsonLd() {
  const url = absoluteUrl("/");
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Organization",
        name: APP_NAME,
        url,
        slogan: APP_SLOGAN,
        logo: absoluteUrl("/brand/roobeh-rah-icon.jpg")
      },
      {
        "@type": "WebSite",
        name: APP_NAME,
        url,
        inLanguage: "fa",
        description: SITE_DESCRIPTION,
        publisher: { "@type": "Organization", name: APP_NAME, url }
      }
    ]
  };
}

export function eventsItemListJsonLd(
  events: Array<{ id: string; title: string }>
) {
  return {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name: `${EVENTS_PAGE_TITLE} ${APP_NAME}`,
    itemListElement: events.map((event, index) => ({
      "@type": "ListItem",
      position: index + 1,
      url: absoluteUrl(`/events/${event.id}`),
      name: event.title
    }))
  };
}

export function eventJsonLd(event: {
  id: string;
  title: string;
  description: string | null;
  startTime: Date;
  endTime: Date | null;
  locationName: string;
  locationAddress: string | null;
  latitude: number | null;
  longitude: number | null;
  imageUrl: string;
}) {
  const location: Record<string, unknown> = {
    "@type": "Place",
    name: event.locationName
  };
  if (event.locationAddress?.trim()) {
    location.address = event.locationAddress.trim();
  }
  if (event.latitude != null && event.longitude != null) {
    location.geo = {
      "@type": "GeoCoordinates",
      latitude: event.latitude,
      longitude: event.longitude
    };
  }

  return {
    "@context": "https://schema.org",
    "@type": "Event",
    name: event.title,
    description: eventMetaDescription(event.title, event.description),
    startDate: event.startTime.toISOString(),
    ...(event.endTime ? { endDate: event.endTime.toISOString() } : {}),
    eventAttendanceMode: "https://schema.org/OfflineEventAttendanceMode",
    eventStatus: "https://schema.org/EventScheduled",
    inLanguage: "fa",
    image: [event.imageUrl],
    url: absoluteUrl(`/events/${event.id}`),
    location,
    organizer: {
      "@type": "Organization",
      name: APP_NAME,
      url: absoluteUrl("/")
    }
  };
}

export function publicSitemapEntries(input: {
  now: Date;
  events: Array<{ id: string; updatedAt: Date; date: Date; status: string }>;
}) {
  const pages = [
    { path: "/", priority: 1, changeFrequency: "daily" as const },
    { path: "/events", priority: 0.9, changeFrequency: "daily" as const },
    { path: "/community", priority: 0.6, changeFrequency: "weekly" as const }
  ];

  return [
    ...pages.map((page) => ({
      url: absoluteUrl(page.path),
      lastModified: input.now,
      changeFrequency: page.changeFrequency,
      priority: page.priority
    })),
    ...input.events.filter((event) => isIndexablePath(`/events/${event.id}`)).map((event) => ({
      url: absoluteUrl(`/events/${event.id}`),
      lastModified: event.updatedAt,
      changeFrequency: (event.status === "COMPLETED" ? "yearly" : "weekly") as
        | "yearly"
        | "weekly",
      priority: event.date.getTime() >= input.now.getTime() ? 0.8 : 0.4
    }))
  ];
}
