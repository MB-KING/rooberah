import { describe, expect, it } from "vitest";
import { getDisplayName } from "@/shared/privacy";

describe("display name", () => {
  it("keeps a given name and a distinct family name", () => {
    expect(getDisplayName({ firstName: "رضا", lastName: "شیرازی" })).toBe(
      "رضا شیرازی"
    );
  });

  it("does not repeat a family name already written in the given name", () => {
    expect(
      getDisplayName({ firstName: "سارا محمدی", lastName: "محمدی" })
    ).toBe("سارا محمدی");
    expect(getDisplayName({ firstName: "سارا", lastName: "سارا محمدی" })).toBe(
      "سارا محمدی"
    );
    expect(getDisplayName({ firstName: "علی", lastName: "علی" })).toBe("علی");
  });
});
