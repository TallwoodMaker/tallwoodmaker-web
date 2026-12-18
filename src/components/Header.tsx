"use client";

import { useEffect, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { Link, usePathname } from "@/i18n/navigation";
import { NAV_LINKS } from "@/lib/nav";
import { SHOP_ENABLED } from "@/lib/config";
import { useCart } from "@/lib/cart/CartContext";
import Logo from "./Logo";
import LanguageSwitcher from "./LanguageSwitcher";

/**
 * Where the menu moves from the full-screen panel into the header: 900px
 * (--breakpoint-nav in globals.css). With the cart icon in the header there
 * is less room, so it happens at 1000px instead.
 */
const SWITCH = {
  plain: {
    query: "(min-width: 900px)",
    show: "nav:flex",
    hide: "nav:hidden",
  },
  withCart: {
    query: "(min-width: 1000px)",
    show: "min-[1000px]:flex",
    hide: "min-[1000px]:hidden",
  },
};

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
  return pathname === href || pathname.startsWith(`${href}/`);
}

/**
 * Site header: logo, menu in capitals, language button.
 *
 * Below 900px the menu is replaced by a black square button that opens the
 * menu over the whole screen. The cart is shown only while something is in
 * it: it is how a buyer gets back to the checkout.
 */
export default function Header() {
  const t = useTranslations("nav");
  const pathname = usePathname();
  const { productIds } = useCart();
  const [menuOpen, setMenuOpen] = useState(false);
  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const cartCount = productIds.length;
  const showCart = SHOP_ENABLED && cartCount > 0;
  const at = showCart ? SWITCH.withCart : SWITCH.plain;

  function closeMenu({ refocus = true } = {}) {
    setMenuOpen(false);
    if (refocus) menuButtonRef.current?.focus();
  }

  return (
    <header className="relative z-40 border-b-2 border-ink bg-white">
      <div className="container-page section-px relative flex h-[72px] items-center justify-between gap-4">
        <Logo label={t("homeLink")} />

        <nav
          aria-label={t("mainLabel")}
          className={`hidden min-w-0 items-center gap-x-[clamp(10px,1.8vw,28px)] ${at.show}`}
        >
          {NAV_LINKS.map((link) => {
            const active = isActive(pathname, link.href);
            return (
              <Link
                key={link.href}
                href={link.href}
                aria-current={active ? "page" : undefined}
                className={`inline-flex min-h-11 items-center whitespace-nowrap text-[clamp(11px,1.19vw,13px)] font-bold uppercase tracking-[0.08em] text-ink underline-offset-[8px] hover:text-ink ${
                  active
                    ? "underline decoration-brand decoration-[3px]"
                    : "decoration-ink decoration-1 hover:underline"
                }`}
              >
                {t(link.key)}
              </Link>
            );
          })}
        </nav>

        <div className="flex flex-none items-center gap-2">
          {showCart && (
            <Link
              href="/cart"
              aria-label={t("cartAria", { count: cartCount })}
              className="relative inline-flex h-11 w-11 items-center justify-center text-ink hover:text-ink"
            >
              <CartIcon />
              <span className="absolute right-0 top-0 flex h-5 min-w-5 items-center justify-center bg-ink px-1 text-[11px] font-bold text-white">
                {cartCount}
              </span>
            </Link>
          )}
          <LanguageSwitcher />
          <button
            ref={menuButtonRef}
            type="button"
            aria-label={t("openMenu")}
            aria-expanded={menuOpen}
            aria-controls="mobile-menu"
            aria-haspopup="dialog"
            onClick={() => setMenuOpen(true)}
            className={`inline-flex h-11 w-11 cursor-pointer items-center justify-center bg-ink text-white ${at.hide}`}
          >
            <svg
              width="22"
              height="22"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.5"
              strokeLinecap="square"
              aria-hidden="true"
            >
              <path d="M4 6h16" />
              <path d="M4 12h16" />
              <path d="M4 18h16" />
            </svg>
          </button>
        </div>
      </div>

      {menuOpen && (
        <MobileMenu pathname={pathname} at={at} onClose={closeMenu} />
      )}
    </header>
  );
}

/**
 * The menu over the whole screen (below 900px). While it is open the page
 * under it doesn't scroll and Tab stays inside it. It closes with the
 * yellow button, Esc, a tap on an item, or when the window gets wide enough
 * for the menu in the header.
 */
function MobileMenu({
  pathname,
  at,
  onClose,
}: {
  pathname: string;
  at: (typeof SWITCH)[keyof typeof SWITCH];
  onClose: (options?: { refocus?: boolean }) => void;
}) {
  const t = useTranslations("nav");
  const rootRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    closeRef.current?.focus();

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        onClose();
        return;
      }
      if (e.key !== "Tab") return;
      const focusable = [
        ...(rootRef.current?.querySelectorAll<HTMLElement>("a, button") ?? []),
      ];
      if (!focusable.length) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      const current = document.activeElement;
      if (e.shiftKey && (current === first || !rootRef.current?.contains(current))) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && (current === last || !rootRef.current?.contains(current))) {
        e.preventDefault();
        first.focus();
      }
    }
    const wide = window.matchMedia(at.query);
    const onWide = () => {
      if (wide.matches) onClose({ refocus: false });
    };

    document.addEventListener("keydown", onKeyDown);
    wide.addEventListener("change", onWide);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", onKeyDown);
      wide.removeEventListener("change", onWide);
    };
    // onClose only closes the menu and `at` can't change while the menu
    // covers the page; listing them would re-run this on every render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div
      id="mobile-menu"
      ref={rootRef}
      role="dialog"
      aria-modal="true"
      aria-label={t("menuLabel")}
      className={`fixed inset-0 z-[60] flex flex-col overflow-y-auto overscroll-contain bg-white ${at.hide}`}
    >
      <div className="flex-none border-b-2 border-ink">
        <div className="container-page section-px flex h-[72px] items-center justify-between gap-4">
          <Logo
            label={t("homeLink")}
            onClick={() => onClose({ refocus: false })}
          />
          <button
            ref={closeRef}
            type="button"
            aria-label={t("closeMenu")}
            onClick={() => onClose()}
            className="inline-flex h-11 w-11 flex-none cursor-pointer items-center justify-center bg-brand text-ink"
          >
            <svg
              width="22"
              height="22"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.5"
              strokeLinecap="square"
              aria-hidden="true"
            >
              <path d="M18 6 6 18" />
              <path d="m6 6 12 12" />
            </svg>
          </button>
        </div>
      </div>

      <nav aria-label={t("mainLabel")} className="container-page section-px w-full">
        <ul>
          {NAV_LINKS.map((link) => {
            const active = isActive(pathname, link.href);
            return (
              <li key={link.href} className="border-b border-ink">
                <Link
                  href={link.href}
                  aria-current={active ? "page" : undefined}
                  onClick={() => onClose({ refocus: false })}
                  className="flex min-h-[68px] items-center justify-between gap-4 py-3 text-[24px] font-extrabold uppercase leading-[1.15] tracking-[0.01em] text-ink hover:text-ink"
                >
                  <span
                    className={
                      active
                        ? "underline decoration-brand decoration-[3px] underline-offset-[8px]"
                        : ""
                    }
                  >
                    {t(link.key)}
                  </span>
                  <svg
                    width="24"
                    height="24"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.5"
                    strokeLinecap="square"
                    aria-hidden="true"
                    className="flex-none"
                  >
                    <path d="M4 12h15" />
                    <path d="m13 6 6 6-6 6" />
                  </svg>
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>

      <div className="container-page section-px mt-auto flex w-full flex-wrap items-center justify-between gap-x-6 gap-y-2 pb-8 pt-10">
        <span className="text-[15px] font-bold">{t("tagline")}</span>
        <Link
          href="/contact"
          onClick={() => onClose({ refocus: false })}
          className="inline-flex min-h-11 items-center text-[15px] font-bold link-action"
        >
          {t("contact")}
        </Link>
      </div>
    </div>
  );
}
