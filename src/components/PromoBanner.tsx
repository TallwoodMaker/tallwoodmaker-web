import { Link } from "@/i18n/navigation";

type PromoBannerProps = {
  title: string;
  description: string;
  linkHref?: string;
  linkLabel?: string;
};

export default function PromoBanner({
  title,
  description,
  linkHref,
  linkLabel,
}: PromoBannerProps) {
  return (
    <div className="border-t border-border pt-[clamp(40px,6vw,64px)]">
      <div className="container-page section-px flex flex-wrap items-baseline justify-between gap-3">
        <div>
          <h2 className="mb-2 text-[clamp(24px,3vw,32px)] font-bold tracking-[-0.02em]">
            {title}
          </h2>
          <p className="m-0 text-ink-muted">{description}</p>
        </div>
        {linkHref && linkLabel && (
          <Link href={linkHref} className="text-[15px] font-bold underline underline-offset-4 hover:decoration-2">
            {linkLabel}
          </Link>
        )}
      </div>
    </div>
  );
}
