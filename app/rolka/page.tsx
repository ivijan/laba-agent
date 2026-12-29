import type { Metadata } from "next";
import Reel from "./reel";

export const metadata: Metadata = {
  title: "Rolka — Doradca sklepu z grami",
  description: "15-sekundowa prezentacja Doradcy sklepu z grami.",
};

export default function ReelPage() {
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL?.trim() ?? "";
  return <Reel siteUrl={siteUrl} />;
}
