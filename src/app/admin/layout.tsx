import { redirect } from "next/navigation";
import type { Metadata } from "next";

/** Sitenin yönetimi Wesoco CRM'e taşındı: /admin altındaki her sayfa CRM'deki site sayfasına gider. */
export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  robots: { index: false, follow: false, nocache: true },
};

const CRM_URL = process.env.CRM_SITE_URL || "https://crm.wesoco.com/siteler/samsun-sosyal-medya";

export default function AdminRootLayout(): never {
  redirect(CRM_URL);
}
