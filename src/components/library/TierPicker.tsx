import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { TIERS, type Bucket } from "../../api";
import { useBoard } from "../../board";
import type { LibSeries } from "../../library/model";
import { placement, tierWork } from "../../library/tier";
import { useTierNotes } from "../../tierNotes";

/** A series' tier, and a popup to change it without leaving the page */
export default function TierPicker({ s }: { s: LibSeries }) {
  const { board, loaded, place, remove } = useBoard();
  const { notes } = useTierNotes();
  const [open, setOpen] = useState(false);
  const [shift, setShift] = useState(0);
  const [failed, setFailed] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const popup = useRef<HTMLDivElement>(null);

  const at = placement(s, board);
  const bucket = at?.bucket ?? null;

  const close = () => {
    setOpen(false);
    button.current?.focus();
  };

  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => !root.current?.contains(e.target as Node) && setOpen(false);
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && close();
    document.addEventListener("pointerdown", onDown);
    window.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onDown);
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  // Lined up with the button, but never off the right of a narrow screen
  useLayoutEffect(() => {
    if (!open || !root.current || !popup.current) return;
    const fit = () => {
      const room = document.documentElement.clientWidth - 12 - root.current!.getBoundingClientRect().left;
      setShift(Math.min(0, room - popup.current!.offsetWidth));
    };
    fit();
    window.addEventListener("resize", fit);
    return () => window.removeEventListener("resize", fit);
  }, [open]);

  const pick = async (to: Bucket) => {
    setFailed(false);
    try {
      if (to !== bucket) place(at?.work ?? (await tierWork(s)), to);
      close();
    } catch {
      setFailed(true);
    }
  };

  const label = bucket === "unplaced" ? "listened, not ranked" : bucket ?? "none";
  return (
    <div className="lib-tierpick" ref={root}>
      <button
        ref={button}
        type="button"
        className="lib-btn"
        disabled={!loaded}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-label={`Tier: ${label}. Change`}
        onClick={() => {
          setFailed(false);
          setOpen(!open);
        }}
      >
        Tier
        <span className={`lib-tier ${bucket ? `tier-${bucket}` : "none"}`}>{bucket === "unplaced" ? "✓" : bucket ?? "–"}</span>
      </button>
      {open && (
        <div className="lib-tierpop" ref={popup} role="dialog" aria-label={`Tier for ${s.title}`} style={{ left: shift }}>
          <div className="lib-tierpop-row">
            {TIERS.map((t) => (
              <button
                key={t}
                type="button"
                className={`tier-${t} ${bucket === t ? "on" : ""}`}
                aria-pressed={bucket === t}
                aria-label={`${t} tier`}
                title={notes[t] ? `${t}: ${notes[t]}` : `Put in ${t} tier`}
                onClick={() => pick(t)}
              >
                {t}
              </button>
            ))}
          </div>
          <button type="button" className="lib-tierpop-item" aria-pressed={bucket === "unplaced"} onClick={() => pick("unplaced")}>
            Listened, rank later
            {bucket === "unplaced" && <span aria-hidden="true">✓</span>}
          </button>
          {at && (
            <button
              type="button"
              className="lib-tierpop-item"
              onClick={() => {
                remove(at.work.key);
                close();
              }}
            >
              Take off tier list
            </button>
          )}
          {failed && <div className="lib-error small">Couldn't add it. Check your connection and try again.</div>}
        </div>
      )}
    </div>
  );
}
