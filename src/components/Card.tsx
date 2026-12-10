/*
 * The pieces every card is built from: title, three lines of detail, and a footer.
 * Why: cards on different pages had different shapes and sizes. Sharing the parts keeps them the same.
 */

import type { ReactNode } from "react";

const dateFormat = new Intl.DateTimeFormat("en", { day: "numeric", month: "short", year: "numeric" });

/*
 * Every card in the archive (mixes, collections, recipes, projects, brands) has the same shape:
 * a picture band, the name with a count, three detail lines, and a footer with notes and a date.
 * The mix card fills these with its paints (see PaintList); the others use the pieces below.
 */

export interface CardLine {
  key: string;
  name: ReactNode;
  /** A colour shown before the name. Null shows an empty swatch (a colour that isn't known). */
  swatch?: string | null;
  /** A status dot class instead of a swatch, e.g. "status-dot-owned". */
  dot?: string;
  /** Quieter text after the name, such as a brand or a step's role. */
  meta?: ReactNode;
  /** A figure on the right, such as drops or a count. */
  value?: ReactNode;
}

/** The name and its count. */
export function CardTitle({ title, count }: { title: string; count: string }) {
  return (
    <div className="mix-card-title-row card-title-row">
      <h3>{title}</h3>
      <span className="paint-count">{count}</span>
    </div>
  );
}

/** Up to three lines of detail; the count beside the title says how many there are in all. */
export function CardLines({ lines, empty }: { lines: CardLine[]; empty: string }) {
  return (
    <ul className="card-lines">
      {lines.length ? lines.slice(0, 3).map((line) => (
        <li className="card-line" key={line.key}>
          {line.dot
            ? <i className={`card-line-dot ${line.dot}`} aria-hidden="true" />
            : line.swatch !== undefined && <i className={`card-line-swatch ${line.swatch ? "" : "unknown"}`} style={line.swatch ? { backgroundColor: line.swatch } : undefined} aria-hidden="true" />}
          <span className="card-line-name">{line.name}</span>
          {line.meta && <span className="card-line-meta">{line.meta}</span>}
          {line.value !== undefined && <strong className="card-line-value">{line.value}</strong>}
        </li>
      )) : <li className="card-line card-line-empty">{empty}</li>}
    </ul>
  );
}

/** Notes (or another short fact) and the date the thing was made. */
export function CardFooter({ text, date }: { text: ReactNode; date?: string }) {
  return (
    <div className="mix-card-footer card-footer">
      <span>{text}</span>
      {date && <time dateTime={date}>{dateFormat.format(new Date(date))}</time>}
    </div>
  );
}
