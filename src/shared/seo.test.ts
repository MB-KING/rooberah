import { describe, expect, it } from "vitest";
import {
  eventJsonLd,
  eventMetaDescription,
  isIndexablePath,
  organizationJsonLd,
  publicSitemapEntries,
  SITE_DESCRIPTION
} from "@/shared/seo";
import { publicAppUrl } from "@/shared/share";

describe("search indexing", () => {
  it("names رو به راه in the home description", () => {
    expect(SITE_DESCRIPTION.startsWith("رو به راه")).toBe(true);
  });

  it("keeps public event pages indexable and hides account pages", () => {
    expect(isIndexablePath("/")).toBe(true);
    expect(isIndexablePath("/events")).toBe(true);
    expect(isIndexablePath("/events/11111111-1111-1111-1111-111111111111")).toBe(
      true
    );
    expect(isIndexablePath("/community")).toBe(true);
    expect(isIndexablePath("/admin")).toBe(false);
    expect(isIndexablePath("/admin/events")).toBe(false);
    expect(isIndexablePath("/me/settings")).toBe(false);
    expect(isIndexablePath("/members/someone")).toBe(false);
    expect(isIndexablePath("/notifications")).toBe(false);
    expect(
      isIndexablePath("/events/11111111-1111-1111-1111-111111111111/participants")
    ).toBe(false);
  });

  it("uses one canonical event address without the referral parameter", () => {
    const data = eventJsonLd({
      id: "event-1",
      title: "پیاده‌روی عصر",
      description: "کنار بوستان",
      startTime: new Date("2026-05-01T16:30:00.000Z"),
      endTime: null,
      locationName: "بوستان آب و آتش",
      locationAddress: null,
      latitude: 35.74,
      longitude: 51.41,
      imageUrl: "https://rooberah.net/card.jpg"
    });
    expect(data.url).toBe(`${publicAppUrl()}/events/event-1`);
    expect(data.url).not.toContain("ref=");
    expect(data.organizer).toMatchObject({ name: "رو به راه" });
  });

  it("lists only public addresses in the sitemap", () => {
    const entries = publicSitemapEntries({
      now: new Date("2026-06-01T00:00:00.000Z"),
      events: [
        {
          id: "soon",
          updatedAt: new Date("2026-05-01T00:00:00.000Z"),
          date: new Date("2026-07-01T00:00:00.000Z"),
          status: "PUBLISHED"
        }
      ]
    });
    const urls = entries.map((entry) => entry.url);
    expect(urls.some((url) => url.endsWith("/admin"))).toBe(false);
    expect(urls.some((url) => url.endsWith("/events/soon"))).toBe(true);
    expect(urls.some((url) => url.endsWith("/"))).toBe(true);
  });

  it("shortens a long event description for the search snippet", () => {
    const snippet = eventMetaDescription("برنامه", "ن".repeat(200));
    expect(Array.from(snippet)).toHaveLength(160);
  });

  it("publishes the community name on the home graph", () => {
    const graph = organizationJsonLd()["@graph"] as Array<{ name: string }>;
    expect(graph.every((node) => node.name === "رو به راه")).toBe(true);
  });
});
