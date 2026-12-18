import type { ReactNode } from "react";
import { Link } from "@/i18n/navigation";
import LeadForm from "@/components/LeadForm";
import type { LeadPath } from "@/lib/leads";

/** Small label in capitals above a heading: "01 / BUILD AT HOME". */
export function Label({
  children,
  className = "",
}: {
  children: ReactNode;
  className?: string;
}) {
  return <span className={`label-mono ${className}`}>{children}</span>;
}

/** The same label on a yellow block ("NOT OPEN YET"). */
export function YellowTag({ children }: { children: ReactNode }) {
  return (
    <span className="inline-block bg-brand px-2.5 py-1.5 label-mono font-bold text-ink">
      {children}
    </span>
  );
}

/** Arrow after the text of an action link; not read out. */
export function Arrow() {
  return <span aria-hidden="true"> →</span>;
}

/** Action link with the yellow underline and an arrow. */
export function ArrowLink({
  href,
  children,
  className = "",
}: {
  href: string;
  children: ReactNode;
  className?: string;
}) {
  const external = /^(https?:|mailto:)/.test(href);
  const classes = `inline-flex min-h-11 items-center text-[16px] font-bold link-action ${className}`;
  if (external) {
    return (
      <a href={href} target="_blank" rel="noopener" className={classes}>
        <span>
          {children}
          <Arrow />
        </span>
      </a>
    );
  }
  return (
    <Link href={href} className={classes}>
      <span>
        {children}
        <Arrow />
      </span>
    </Link>
  );
}

/**
 * Plain grey area where a real photo is still missing. No stock or
 * generated picture goes here: swap it for a next/image once the photo is
 * in the repository.
 */
export function PhotoSlot({ className = "" }: { className?: string }) {
  return <div aria-hidden="true" className={`bg-sand ${className}`} />;
}

/**
 * The one yellow band of a page with the starter list form (same form,
 * consents and logic as on /start).
 */
export function StarterListBand({
  id,
  label,
  title,
  text,
  submitLabel,
  path,
}: {
  /** Makes the form a link target (#<id>). */
  id?: string;
  label: string;
  title: string;
  text: string;
  submitLabel: string;
  path: LeadPath;
}) {
  return (
    <section className="bg-brand">
      <div className="container-page section-px section-py grid gap-x-16 gap-y-8 nav:grid-cols-2 nav:items-center">
        <div className="flex flex-col items-start gap-4">
          <Label>{label}</Label>
          <h2>{title}</h2>
          <p className="text-[18px] leading-[1.5]">{text}</p>
        </div>
        <LeadForm
          id={id}
          source="starter-list"
          path={path}
          submitLabel={submitLabel}
        />
      </div>
    </section>
  );
}
