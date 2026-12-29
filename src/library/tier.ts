/** Where a Library series sits on the tier list, and putting it there.
 *
 * The two mostly share keys. They differ for a series Loot Table's data doesn't have: that goes on
 * the tier list as one of your own (custom.ts), under a key made from its Library key. */

import { api, TIERS, type Board, type Bucket, type Work } from "../api";
import { customWork, readCustom, saveCustom } from "../custom";
import { norm } from "../engine/text";
import { mainBooks, type LibSeries } from "./model";

type Listed = Pick<Work, "key" | "title" | "authors" | "firstAsin">;

export const customKeyFor = (s: Pick<LibSeries, "key">) => `custom:${s.key}`;

const firstAsin = (s: LibSeries) => mainBooks(s)[0]?.asin ?? (s.kind === "book" ? s.asin : null);

/** The entry that is this series: by key, else the same first book, else the same title and author */
export function matchSeries<T extends Listed>(s: LibSeries, works: T[]): T | null {
  const first = firstAsin(s);
  const title = norm(s.title);
  const authors = new Set(s.authors.map(norm));
  return (
    works.find((w) => w.key === s.key) ??
    works.find((w) => w.key === customKeyFor(s)) ??
    (first ? works.find((w) => w.firstAsin === first) : undefined) ??
    (title ? works.find((w) => norm(w.title) === title && w.authors.some((a) => authors.has(norm(a)))) : undefined) ??
    null
  );
}

/** Its entry on the board and the tier that's in, or null when it isn't on the tier list */
export function placement(s: LibSeries, board: Board): { work: Work; bucket: Bucket } | null {
  const buckets: Bucket[] = [...TIERS, "unplaced"];
  const work = matchSeries(s, buckets.flatMap((b) => board[b]));
  return work && { work, bucket: buckets.find((b) => board[b].includes(work))! };
}

/** What to put on the tier list for a series that isn't on it: Loot Table's entry, else one you
 * added yourself before, else a new one of your own made from the Library's details */
export async function tierWork(s: LibSeries): Promise<Work> {
  const known = await api.findWork((works) => matchSeries(s, works));
  if (known) return known;
  const mine = matchSeries(s, Object.values(readCustom()).map((c) => customWork(c)));
  if (mine) return mine;
  return customWork(saveCustom({ key: customKeyFor(s), title: s.title, authors: s.authors, image: s.image, asin: firstAsin(s) }));
}
