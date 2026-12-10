/*
 * The title at the top of every page, and the messages under it.
 * Why: shared so each page starts the same way and shows errors in the same place.
 */

import { Check } from "lucide-react";
import type { ReactNode } from "react";

/** What the parent passes in. */
interface PageHeadingProps {
  /** What kind of thing the page is, when the title alone doesn't say (a project's name, say). */
  eyebrow?: string;
  title: string;
  /** Facts about what's shown, such as a project's notes. Never a description of the page. */
  subtitle?: ReactNode;
  /** The page's main button. */
  action?: ReactNode;
}

/** The big heading every page starts with. */
export function PageHeading({ eyebrow, title, subtitle, action }: PageHeadingProps) {
  return (
    <div className="page-heading">
      <div>
        {eyebrow && <div className="eyebrow"><span className="eyebrow-line" /> {eyebrow}</div>}
        <h1>{title}<span className="heading-period">.</span></h1>
        {subtitle && <p className="heading-subtitle">{subtitle}</p>}
      </div>
      {action}
    </div>
  );
}

/** Errors and the latest success message, shown above a page's content. */
export function PageBanners({ errors, notice }: { errors: string[]; notice: string }) {
  return (
    <>
      {errors.filter(Boolean).map((message) => <div className="error-banner" role="alert" key={message}>{message}</div>)}
      {notice && <div className="success-banner" role="status"><Check size={16} />{notice}</div>}
    </>
  );
}
