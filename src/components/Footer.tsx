"use client";
import { useApp } from "./AppProvider";

export function Footer() {
  const { t } = useApp();
  return <footer className="border-t border-line px-6 py-6 text-center text-xs text-muted">{t("footer.privacy")}</footer>;
}
