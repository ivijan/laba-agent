"use client";

import { useCallback, useEffect, useState } from "react";
import {
  PRODUCT_NAME,
  PRODUCT_REEL_FEATURES,
  PRODUCT_REEL_PROBLEM,
  PRODUCT_TAGLINE,
} from "@/lib/product";

const BOUNDARIES = [3000, 5333, 7667, 10000, 15000] as const;

function cleanSiteUrl(value: string) {
  try {
    const url = new URL(value);
    if (url.protocol !== "https:" && url.protocol !== "http:") return "";
    return `${url.host}${url.pathname.replace(/\/+$/, "")}`;
  } catch {
    return "";
  }
}

function ReelScreen({ siteUrl, onReplay }: { siteUrl: string; onReplay: () => void }) {
  const [stage, setStage] = useState(0);
  const [finished, setFinished] = useState(false);

  useEffect(() => {
    const startedAt = performance.now();
    let timer: number | undefined;

    const update = () => {
      const elapsed = performance.now() - startedAt;
      if (elapsed >= 15000) {
        setStage(4);
        setFinished(true);
        return;
      }

      const nextStage = elapsed < 3000
        ? 0
        : elapsed < 5333
          ? 1
          : elapsed < 7667
            ? 2
            : elapsed < 10000
              ? 3
              : 4;
      setStage(nextStage);
      const nextBoundary = BOUNDARIES.find((boundary) => boundary > elapsed) ?? 15000;
      timer = window.setTimeout(update, Math.max(0, nextBoundary - elapsed));
    };

    update();
    return () => { if (timer !== undefined) window.clearTimeout(timer); };
  }, []);

  const feature = PRODUCT_REEL_FEATURES[stage - 1];
  return (
    <button className="reel-screen" type="button" onClick={onReplay} aria-label="Odtwórz rolkę od początku" data-finished={finished}>
      <span className="reel-grid" aria-hidden="true" />
      <span className="reel-orbit reel-orbit-one" aria-hidden="true" />
      <span className="reel-orbit reel-orbit-two" aria-hidden="true" />
      <span className="reel-topline"><span className="reel-mark" aria-hidden="true"><i /><i /><i /></span><span>15 SEKUND · DORADCA GIER</span></span>

      <span className="reel-content" key={stage}>
        {stage === 0 && <span className="reel-scene reel-problem">
          <span className="reel-kicker">TRUDNO PODJĄĆ DECYZJĘ?</span>
          <span className="reel-problem-copy">{PRODUCT_REEL_PROBLEM}</span>
          <span className="reel-scene-index">01 <i /> 05</span>
        </span>}

        {stage > 0 && stage < 4 && feature && <span className="reel-scene reel-feature">
          <span className="reel-kicker">CO POTRAFI AGENT</span>
          <span className="reel-feature-number">0{stage}</span>
          <span className="reel-feature-title">{feature.title}</span>
          <span className="reel-feature-copy">{feature.text}</span>
          <span className="reel-scene-index">0{stage + 1} <i /> 05</span>
        </span>}

        {stage === 4 && <span className="reel-scene reel-final">
          <span className="reel-final-name">{PRODUCT_NAME}</span>
          {siteUrl && <>
            <span className="reel-kicker">TWÓJ POMOCNIK PRZY WYBORZE</span>
            <span className="reel-final-tagline">{PRODUCT_TAGLINE}</span>
            <span className="reel-final-url">{siteUrl}</span>
            <span className="reel-scene-index">05 <i /> 05</span>
          </>}
        </span>}
      </span>

      <span className="reel-bottomline"><span>PRZYKŁAD · BEZ DŹWIĘKU</span><span>R · ODTWÓRZ OD NOWA</span></span>
      <span className="reel-progress" aria-hidden="true"><span /></span>
    </button>
  );
}

export default function Reel({ siteUrl }: { siteUrl: string }) {
  const [runId, setRunId] = useState(0);
  const replay = useCallback(() => setRunId((current) => current + 1), []);
  const publicSiteUrl = cleanSiteUrl(siteUrl);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key.toLowerCase() !== "r" || event.altKey || event.ctrlKey || event.metaKey) return;
      event.preventDefault();
      replay();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [replay]);

  return (
    <main className="reel-page" aria-labelledby="reel-page-title">
      <h1 className="visually-hidden" id="reel-page-title">15-sekundowa prezentacja Doradcy sklepu z grami</h1>
      <ReelScreen key={runId} siteUrl={publicSiteUrl} onReplay={replay} />
    </main>
  );
}
