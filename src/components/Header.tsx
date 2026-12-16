"use client";

import { useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Link, usePathname } from "@/i18n/navigation";
import { NAV_LINKS, STARTER_FORM_HREF } from "@/lib/nav";
import { SHOP_ENABLED } from "@/lib/config";
import { useCart } from "@/lib/cart/CartContext";
import Logo from "./Logo";
import LanguageSwitcher from "./LanguageSwitcher";

function CartIcon() {
  return (
    <svg
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="square"
      strokeLinejoin="miter"
      aria-hidden="true"
    >
      <path d="M6 6h15l-1.5 9h-12z" />
      <path d="m6 6-1-3H2" />
      <circle cx="9" cy="20" r="1" />
      <circle cx="18" cy="20" r="1" />
    </svg>
  );
}

function isActive(pathname: string, href: string) {
  if (href === "/") return pathname === "/";
  return pathname === href || pathname.startsWith(`${href}/`);
}

// Menu text: capitals come from CSS, the translations stay as written.
const MENU_TEXT = "text-[13px] font-bold uppercase tracking-[0.06em]";

/**
 * Languages in which the "free list" button fits in the row next to the
 * menu, measured with the real texts (the row is at most 1280px wide, and a
 * window that is 1280px wide loses about 15px to the scrollbar). In the
 * other languages the menu alone fills the row; the top bar carries the
 * same link everywhere.
 */
const BUTTON_FROM: Record<string, string> = {
  en: "xl:inline-flex",
  sk: "xl:inline-flex",
  cs: "xl:inline-flex",
};

export default function Header() {
  const t = useTranslations("nav");
  const pathname = usePathname();
  const locale = useLocale();
  const buttonFrom = BUTTON_FROM[locale];
  const { productIds } = useCart();
  const [mobileOpen, setMobileOpen] = useState(false);
  const cartCount = productIds.length;

  const cartLink = SHOP_ENABLED && (
    <Link
      href="/cart"
      aria-label={t("cartAria", { count: cartCount })}
      className="relative inline-flex h-11 w-10 items-center justify-center text-ink hover:text-ink"
    >
      <CartIcon />
      {cartCount > 0 && (
        <span className="absolute -right-0.5 top-0 flex h-5 min-w-5 items-center justify-center rounded-full bg-ink px-1 text-[11px] font-bold text-brand">
          {cartCount}
        </span>
      )}
    </Link>
  );

  return (
    <header className="border-b border-border bg-cream">
      <div className="container-page section-px flex h-[71px] items-center justify-between gap-4">
        <Logo label={t("homeLink")} />

        {/* Desktop menu, from xl up. Below xl the links move into the
            collapsible panel. */}
        <nav
          aria-label={t("mainLabel")}
          className={`hidden items-center gap-x-7 xl:flex ${MENU_TEXT}`}
        >
          {NAV_LINKS.map((link) => {
            const active = isActive(pathname, link.href);
            return (
              <Link
                key={link.href}
                href={link.href}
                aria-current={active ? "page" : undefined}
                className={`inline-flex min-h-11 items-center whitespace-nowrap text-ink underline-offset-[8px] hover:text-ink ${
                  active
                    ? "underline decoration-brand decoration-[3px]"
                    : "decoration-1 hover:underline"
                }`}
              >
                {t(link.key)}
              </Link>
            );
          })}
        </nav>

        {/* Right group, set apart from the menu by a line: language, cart,
            button. */}
        <div className="flex flex-none items-center gap-1 xl:h-7 xl:border-l xl:border-border xl:pl-2">
          <div className="hidden xl:block">
            <LanguageSwitcher />
          </div>
          {cartLink}
          {buttonFrom && (
            <Link
              href={STARTER_FORM_HREF}
              className={`ml-1 hidden min-h-11 items-center whitespace-nowrap bg-brand px-3.5 text-ink hover:bg-ink hover:text-cream ${buttonFrom} ${MENU_TEXT}`}
            >
              {t("getFreeList")}
            </Link>
          )}
          <button
            type="button"
            aria-label={mobileOpen ? t("closeMenu") : t("openMenu")}
            aria-expanded={mobileOpen}
            aria-controls="mobile-menu"
            onClick={() => setMobileOpen((open) => !open)}
            className="-mr-2.5 inline-flex h-11 w-11 cursor-pointer items-center justify-center text-ink xl:hidden"
          >
            <svg
              width="22"
              height="22"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="square"
              aria-hidden="true"
            >
              {mobileOpen ? (
                <>
                  <path d="M18 6 6 18" />
                  <path d="m6 6 12 12" />
                </>
              ) : (
                <>
                  <path d="M4 7h16" />
                  <path d="M4 12h16" />
                  <path d="M4 17h16" />
                </>
              )}
            </svg>
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div id="mobile-menu" className="border-t border-border xl:hidden">
          <nav
            aria-label={t("mainLabel")}
            className="container-page section-px flex flex-col gap-6 pb-6"
          >
            <div className="flex flex-col divide-y divide-border border-b border-border">
              {NAV_LINKS.map((link) => {
                const active = isActive(pathname, link.href);
                return (
                  <Link
                    key={link.href}
                    href={link.href}
                    aria-current={active ? "page" : undefined}
                    onClick={() => setMobileOpen(false)}
                    className={`flex h-[52px] items-center text-[15px] font-bold uppercase tracking-[0.06em] text-ink underline-offset-[8px] hover:text-ink ${
                      active
                        ? "underline decoration-brand decoration-[3px]"
                        : ""
                    }`}
                  >
                    {t(link.key)}
                  </Link>
                );
              })}
            </div>
            <LanguageSwitcher
              variant="list"
              onNavigate={() => setMobileOpen(false)}
            />
            <Link
              href={STARTER_FORM_HREF}
              onClick={() => setMobileOpen(false)}
              className={`flex min-h-[52px] items-center justify-center bg-brand px-5 text-center text-ink hover:bg-ink hover:text-cream ${MENU_TEXT}`}
            >
              {t("getFreeList")}
            </Link>
          </nav>
        </div>
      )}
    </header>
  );
}
