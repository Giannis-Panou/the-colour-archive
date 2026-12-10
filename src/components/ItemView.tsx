import { ArrowLeft } from "lucide-react";
import type { ReactNode } from "react";
import { Link } from "react-router";
import { useCameFromApp, useLeave } from "../hooks/useLeave";
import { PageBanners, PageHeading } from "./PageHeading";

/*
 * One mix, recipe or paint, given the whole page. All three share this layout: a way back, the
 * heading with its facts and buttons, the colour (or photo) beside the details, and the details
 * in sections below each other.
 */

/** What the parent passes in. */
interface ItemViewProps {
  /** Where the back link goes when the page was opened directly, and what it says then. */
  back: { to: string; label: string };
  /** What kind of thing this is: MIX, RECIPE, or a paint's brand and range. */
  kind: string;
  title: string;
  /** Counts, dates and the like, on one line under the title. */
  facts: ReactNode;
  /** The buttons that act on the thing shown. */
  actions: ReactNode;
  /** The colour band, the mix's photo, or a recipe's colours. */
  media: ReactNode;
  errors: string[];
  notice: string;
  children: ReactNode;
}

export function ItemView({ back, kind, title, facts, actions, media, errors, notice, children }: ItemViewProps) {
  return (
    <article className="item-view">
      <BackLink {...back} />
      <PageHeading eyebrow={kind} title={title} subtitle={facts} action={<div className="heading-actions item-actions">{actions}</div>} />
      <PageBanners errors={errors} notice={notice} />
      <div className="item-layout">
        <div className="item-media">{media}</div>
        <div className="item-sections">{children}</div>
      </div>
    </article>
  );
}

/** A titled part of an item's page, such as its paints, steps or where it's used. */
export function ItemSection({ title, count, children }: { title: string; count?: number; children: ReactNode }) {
  return (
    <section className="item-section">
      <div className="section-title-row">
        <div><h2>{title}{count !== undefined && <> <span className="mix-total">{count}</span></>}</h2></div>
      </div>
      {children}
    </section>
  );
}

/** Opened from elsewhere in the app, Back returns there; opened directly, it leads to the list. */
function BackLink({ to, label }: { to: string; label: string }) {
  const leave = useLeave(to);
  const cameFromApp = useCameFromApp();
  if (cameFromApp) {
    return <button type="button" className="back-link" onClick={leave}><ArrowLeft size={15} /> Back</button>;
  }
  return <Link className="back-link" to={to}><ArrowLeft size={15} /> {label}</Link>;
}
