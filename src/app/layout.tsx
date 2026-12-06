import type { Metadata, Viewport } from "next";
import "@fontsource-variable/vazirmatn";
import { TelegramProvider } from "@/components/telegram/telegram-provider";
import { AppToaster } from "@/components/ui/app-toaster";
import { ReferralCapture } from "@/components/user/referral-capture";
import { APP_NAME, APP_TITLE, BRAND_ICON_SRC, brandColors } from "@/shared/brand";
import { SITE_DESCRIPTION } from "@/shared/seo";
import { publicAppUrl } from "@/shared/share";
import "./globals.css";

const googleSiteVerification = process.env.GOOGLE_SITE_VERIFICATION?.trim();

export const metadata: Metadata = {
  metadataBase: new URL(publicAppUrl()),
  title: {
    default: APP_TITLE,
    template: `%s | ${APP_NAME}`
  },
  description: SITE_DESCRIPTION,
  applicationName: APP_NAME,
  authors: [{ name: APP_NAME, url: publicAppUrl() }],
  creator: APP_NAME,
  publisher: APP_NAME,
  category: "community",
  openGraph: {
    type: "website",
    locale: "fa_IR",
    siteName: APP_NAME,
    title: APP_TITLE,
    description: SITE_DESCRIPTION,
    images: [{ url: BRAND_ICON_SRC, alt: APP_NAME }]
  },
  twitter: {
    card: "summary",
    title: APP_TITLE,
    description: SITE_DESCRIPTION,
    images: [BRAND_ICON_SRC]
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-image-preview": "large",
      "max-snippet": -1
    }
  },
  ...(googleSiteVerification
    ? { verification: { google: googleSiteVerification } }
    : {}),
  icons: {
    icon: BRAND_ICON_SRC,
    apple: BRAND_ICON_SRC
  }
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: brandColors.ember
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="fa" dir="rtl" suppressHydrationWarning>
      <body suppressHydrationWarning>
        <TelegramProvider>
          <ReferralCapture />
          {children}
          <AppToaster />
        </TelegramProvider>
      </body>
    </html>
  );
}
