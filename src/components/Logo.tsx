import { Link } from "@/i18n/navigation";

/**
 * Wordmark: black "TallWoodMaker" on a square-cornered yellow block. Use
 * <LogoMark> where it shouldn't be a link.
 */
export function LogoMark({ className = "" }: { className?: string }) {
  return (
    <span
      className={`inline-block bg-brand px-[11px] py-[6px] text-[20px] font-black leading-none tracking-[-0.02em] text-ink min-[1100px]:px-[13px] min-[1100px]:py-[7px] min-[1100px]:text-[24px] ${className}`}
    >
      TallWoodMaker
    </span>
  );
}

/** The wordmark, linking home. */
export default function Logo({
  label,
  onClick,
}: {
  label: string;
  onClick?: () => void;
}) {
  return (
    <Link
      href="/"
      aria-label={label}
      onClick={onClick}
      className="flex min-h-11 flex-none items-center text-ink hover:text-ink"
    >
      <LogoMark />
    </Link>
  );
}
