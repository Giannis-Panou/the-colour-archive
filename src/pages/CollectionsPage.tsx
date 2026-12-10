/*
 * The Collections page (/collections).
 * Why one open collection isn't here: it needs the same search, filters and grid as all mixes, so MixesPage
 * shows it.
 */

import { Folder, LoaderCircle, Plus } from "lucide-react";
import { useMemo } from "react";
import { Link } from "react-router";
import type { Collection, Mix } from "../types";
import { CardFooter, CardLines, CardTitle } from "../components/Card";
import { PageBanners, PageHeading } from "../components/PageHeading";
import { plural } from "../lib/validation";

/** What the parent passes in. */
interface CollectionsPageProps {
  collections: Collection[];
  mixes: Mix[];
  loading: boolean;
  errors: string[];
  notice: string;
  onNewCollection: () => void;
}

/** Every collection as a card; each opens its own page with the mixes in it. */
export function CollectionsPage({ collections, mixes, loading, errors, notice, onNewCollection }: CollectionsPageProps) {
  // Collections hold only ids; this finds each mix quickly.
  const mixesById = useMemo(() => new Map(mixes.map((mix) => [mix.id, mix])), [mixes]);

  return (
    <>
      <PageHeading
        title="Collections"
        action={<button className="primary-button" onClick={onNewCollection} disabled={loading}><Plus size={18} strokeWidth={2.4} /> New collection</button>}
      />

      <section className="collection-section">
        <div className="section-title-row">
          <div>
            <h2>Your collections <span className="mix-total">{collections.length}</span></h2>
          </div>
        </div>

        <PageBanners errors={errors} notice={notice} />

        {loading ? (
          <div className="archive-loading" role="status"><LoaderCircle size={22} className="spin" /><span>Loading your collections…</span></div>
        ) : collections.length > 0 ? (
          <div className="card-grid">
            {collections.map((collection) => {
              const inside = collection.mixIds.flatMap((id) => mixesById.get(id) ?? []);
              const paints = new Set(inside.flatMap((mix) => mix.paints.map((paint) => `${paint.brand}|${paint.name}`.toLowerCase()))).size;
              return (
                <Link className="archive-card collection-card" to={`/collections/${collection.id}`} key={collection.id}>
                  <span className="card-media">
                    {inside.length ? (
                      <span className="project-colors" aria-hidden="true">
                        {inside.slice(0, 8).map((mix) => <i key={mix.id} style={{ backgroundColor: mix.color }} />)}
                      </span>
                    ) : <Folder size={26} />}
                  </span>
                  <span className="card-body">
                    <CardTitle title={collection.name} count={plural(inside.length, "mix", "mixes")} />
                    <CardLines
                      empty="No mixes yet"
                      lines={inside.map((mix) => ({ key: mix.id, swatch: mix.color, name: mix.name, meta: mix.paints[0]?.brand, value: plural(mix.paints.length, "paint") }))}
                    />
                    <CardFooter text={plural(paints, "paint")} date={collection.createdAt} />
                  </span>
                </Link>
              );
            })}
          </div>
        ) : (
          <div className="empty-search page-empty">
            <Folder size={23} />
            <h3>Start your first collection</h3>
            <p>Put the mixes for one army, scheme or commission together, then share them as one link.</p>
            <button className="primary-button" onClick={onNewCollection}><Plus size={16} /> New collection</button>
          </div>
        )}
      </section>
    </>
  );
}
