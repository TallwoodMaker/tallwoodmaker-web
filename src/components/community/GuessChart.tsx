import { formatPrice } from "@/lib/format";

/**
 * How the members' guesses were spread, as a plain bar chart: a handful of
 * price ranges, the number of guesses in each. No names. One series, so
 * the bars are the text colour; the range holding the real price is
 * yellow and labelled, and the member's own guess is named in words.
 */
export default function GuessChart({
  guesses,
  asked,
  mine,
  locale,
  labels,
}: {
  guesses: number[];
  asked: number;
  mine: number | null;
  locale: string;
  labels: {
    title: string;
    realPrice: string;
    yourGuess: string;
    count: (count: number) => string;
    range: (from: string, to: string) => string;
  };
}) {
  if (!guesses.length) return null;
  const low = Math.min(...guesses, asked);
  const high = Math.max(...guesses, asked);
  const bins = Math.min(6, Math.max(3, Math.ceil(Math.sqrt(guesses.length))));
  // Round the step up to a tidy number so the ranges read easily.
  const rawStep = Math.max(1, (high - low) / bins);
  const magnitude = 10 ** Math.floor(Math.log10(rawStep));
  const step = Math.ceil(rawStep / magnitude) * magnitude;
  const start = Math.floor(low / step) * step;
  const count = Math.max(1, Math.ceil((high - start + 1) / step));
  const indexOf = (value: number) =>
    Math.min(count - 1, Math.max(0, Math.floor((value - start) / step)));
  const rows = Array.from({ length: count }, (_, index) => ({
    from: start + index * step,
    to: start + (index + 1) * step,
    total: 0,
  }));
  for (const guess of guesses) rows[indexOf(guess)].total += 1;
  const max = Math.max(...rows.map((row) => row.total), 1);
  const askedRow = indexOf(asked);
  const mineRow = mine === null ? -1 : indexOf(mine);
  const money = (value: number) => formatPrice(locale, value);

  return (
    <figure className="flex flex-col gap-3">
      <figcaption className="text-[15px] font-bold">{labels.title}</figcaption>
      <ul className="flex flex-col gap-2">
        {rows.map((row, index) => (
          <li
            key={row.from}
            className="grid grid-cols-[minmax(0,9.5rem)_minmax(0,1fr)] items-center gap-3 text-[14px]"
            title={`${labels.range(money(row.from), money(row.to))}: ${labels.count(row.total)}`}
          >
            <span className="leading-[1.3] tabular-nums">
              {labels.range(money(row.from), money(row.to))}
            </span>
            <span className="flex min-w-0 items-center gap-2">
              <span
                aria-hidden="true"
                className={`block h-6 ${index === askedRow ? "bg-brand outline outline-2 -outline-offset-2 outline-ink" : "bg-ink"}`}
                style={{
                  width: row.total ? `${Math.max(4, (row.total / max) * 100)}%` : "2px",
                }}
              />
              <span className="flex-none font-bold tabular-nums">
                {row.total}
                <span className="sr-only"> {labels.count(row.total)}</span>
              </span>
            </span>
            {(index === askedRow || index === mineRow) && (
              <span className="col-start-2 -mt-1 text-[13px] font-bold leading-[1.3]">
                {[
                  index === askedRow ? `${labels.realPrice}: ${money(asked)}` : null,
                  index === mineRow && mine !== null
                    ? `${labels.yourGuess}: ${money(mine)}`
                    : null,
                ]
                  .filter(Boolean)
                  .join(" · ")}
              </span>
            )}
          </li>
        ))}
      </ul>
    </figure>
  );
}
