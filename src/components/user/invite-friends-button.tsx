"use client";

import { Share2 } from "lucide-react";
import { secondaryActionClass } from "@/components/user/user-action-styles";
import { openTelegramShare } from "@/lib/open-external";
import { telegramShareUrl } from "@/shared/share";

export function InviteFriendsButton({
  shareUrl,
  shareText
}: {
  shareUrl: string;
  shareText: string;
}) {
  function share() {
    openTelegramShare(telegramShareUrl(shareUrl, shareText));
  }

  return (
    <button type="button" onClick={share} className={`${secondaryActionClass} mt-4`}>
      <Share2 size={16} aria-hidden="true" />
      دعوت از دوستان
    </button>
  );
}
