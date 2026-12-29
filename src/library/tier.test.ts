import { beforeEach, describe, expect, it, vi } from "vitest";
import type { Board, Work } from "../api";
import { customWork, readCustom } from "../custom";
import type { LibSeries } from "./model";

const known = { key: "series:B0KNOWN001", title: "Known Series", authors: ["Ann Author"], firstAsin: "B0BOOK0001" } as Work;
vi.mock("../api", () => ({
  TIERS: ["S", "A", "B", "C", "D", "F"],
  api: { findWork: async (pick: (w: Work[]) => Work | null) => pick([known]) },
}));
import { matchSeries, placement, tierWork } from "./tier";

const series = (over: Partial<LibSeries>): LibSeries => ({
  key: "series:B0OTHER001", asin: null, kind: "series", title: "Other", authors: ["Someone"], image: null, books: [], added: "2026-01-01", ...over,
});
const board = (over: Partial<Board>): Board => ({ S: [], A: [], B: [], C: [], D: [], F: [], unplaced: [], ...over });

beforeEach(() => {
  const store = new Map<string, string>();
  vi.stubGlobal("localStorage", { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => store.set(k, v) });
});

describe("a Library series on the tier list", () => {
  it("is found by key, first book, or title and author, and not by title alone", () => {
    expect(matchSeries(series({ key: known.key }), [known])).toBe(known);
    const books = [{ id: "x", asin: "B0BOOK0001", n: "1", title: "One", minutes: null }];
    expect(matchSeries(series({ books }), [known])).toBe(known);
    expect(matchSeries(series({ title: "known series", authors: ["Ann Author"] }), [known])).toBe(known);
    expect(matchSeries(series({ title: "Known Series" }), [known])).toBeNull();
  });

  it("says which tier it's in", () => {
    expect(placement(series({ key: known.key }), board({ B: [known] }))?.bucket).toBe("B");
    expect(placement(series({}), board({ B: [known] }))).toBeNull();
  });

  it("uses Loot Table's entry when there is one", async () => {
    expect((await tierWork(series({ key: known.key }))).key).toBe(known.key);
    expect(readCustom()).toEqual({});
  });

  it("adds one of your own when there isn't, once", async () => {
    const s = series({ key: "manual:abc", kind: "manual", title: "My Own" });
    const work = await tierWork(s);
    expect(work).toMatchObject({ key: "custom:manual:abc", title: "My Own", custom: true });
    await tierWork(s);
    expect(Object.values(readCustom())).toHaveLength(1);
    // and it's still found after the board is read back from storage
    expect(placement(s, board({ S: [customWork(readCustom()[work.key], "S")] }))?.bucket).toBe("S");
  });
});
