import type { Metadata } from "next";
import { privateRobots } from "@/shared/seo";

export const metadata: Metadata = {
  robots: privateRobots
};

export default function MembersLayout({ children }: { children: React.ReactNode }) {
  return children;
}
