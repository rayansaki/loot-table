import { useCallback, useEffect, useState } from "react";
import { api } from "./api";
import { BoardProvider, DrawerCtx } from "./board";
import AccountButton from "./components/AccountButton";
import WorkDrawer from "./components/WorkDrawer";
import CommunityPage from "./pages/CommunityPage";
import SharedPage from "./pages/SharedPage";
import ForYouPage from "./pages/ForYouPage";
import LibraryPage from "./pages/LibraryPage";
import TierListPage from "./pages/TierListPage";
import { isShareHash } from "./share";

// The first page is the top bar's first link
const PAGES = {
  library: { label: "Library", Component: LibraryPage },
  tierlist: { label: "Tier list", Component: TierListPage },
  foryou: { label: "For you", Component: ForYouPage },
  community: { label: "Community", Component: CommunityPage },
} as const;
type PageId = keyof typeof PAGES;

const pageFromHash = (): PageId => {
  const id = window.location.hash.replace("#/", "").split("/")[0] as PageId; // #/library/stats is the Library
  return id in PAGES ? id : "library"; // opening the app with no page shows the Library
};

/** How fresh the data is */
function DataDate() {
  const [built, setBuilt] = useState<string | null>(null);
  useEffect(() => {
    api.builtAt().then(setBuilt, () => setBuilt(null));
  }, []);
  if (!built) return null;
  const date = new Date(built).toLocaleDateString("en-GB", { month: "short", year: "numeric" });
  return <span className="save-state" title="When the Reddit and Audible data was collected">Data: {date}</span>;
}

export default function App() {
  const [page, setPage] = useState<PageId>(pageFromHash);
  // A share link (#s=...) shows that list instead of a page
  const [shared, setShared] = useState(() => (isShareHash(window.location.hash) ? window.location.hash : null));
  const [drawer, setDrawer] = useState<string | null>(null);

  useEffect(() => {
    const onHash = () => {
      setPage(pageFromHash());
      setShared(isShareHash(window.location.hash) ? window.location.hash : null);
      window.scrollTo(0, 0);
    };
    window.addEventListener("hashchange", onHash);
    return () => window.removeEventListener("hashchange", onHash);
  }, []);

  const close = useCallback(() => setDrawer(null), []);
  const { Component } = PAGES[page];

  return (
    <BoardProvider>
      <DrawerCtx.Provider value={setDrawer}>
        <header className="top">
          <a className="brand" href="#/library">
            <img src={`${import.meta.env.BASE_URL}icon.svg`} alt="" width={22} height={22} />
            Loot Table
          </a>
          <nav>
            {(Object.keys(PAGES) as PageId[]).map((id) => (
              <a key={id} href={`#/${id}`} className={!shared && page === id ? "active" : ""}>
                {PAGES[id].label}
              </a>
            ))}
          </nav>
          <DataDate />
          <AccountButton />
        </header>
        <main>
          {shared ? <SharedPage fragment={shared} /> : <Component />}
        </main>
        <WorkDrawer workKey={drawer} onClose={close} />
      </DrawerCtx.Provider>
    </BoardProvider>
  );
}
