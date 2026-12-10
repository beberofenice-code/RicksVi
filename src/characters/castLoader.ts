// Deterministic Remotion SVG asset preloader for the RicksVi 10-character animal cast.
// Uses delayRender / continueRender so all SVG parts are fully decoded before frame 0 renders.
import { useEffect, useState } from "react";
import { continueRender, delayRender, staticFile } from "remotion";
import { AnimalView, CastId, CharacterRigMeta } from "./types";

export interface LoadedCastRig {
  meta: CharacterRigMeta;
  images: Map<string, HTMLImageElement>;
}

const rigCache = new Map<CastId, LoadedCastRig>();
const inflightCache = new Map<CastId, Promise<LoadedCastRig>>();

function loadImage(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = (err) => reject(new Error(`Failed to load cast SVG: ${url} (${String(err)})`));
    img.src = url;
  });
}

export async function loadCastRig(cid: CastId): Promise<LoadedCastRig> {
  const cached = rigCache.get(cid);
  if (cached) return cached;

  const existing = inflightCache.get(cid);
  if (existing) return existing;

  const promise = (async () => {
    const metaUrl = staticFile(`cast/${cid}/rig.json`);
    const resp = await fetch(metaUrl);
    if (!resp.ok) {
      throw new Error(`Missing rig.json for "${cid}" (${resp.status}). Run "npm run build:cast" first.`);
    }
    const meta = (await resp.json()) as CharacterRigMeta;
    const files = new Set<string>();
    const views: AnimalView[] = ["front", "tq", "side"];
    for (const v of views) {
      const vm = meta.views[v];
      if (!vm) continue;
      for (const p of vm.parts) files.add(p.file);
      for (const hf of Object.values(vm.heads)) files.add(hf);
    }

    const images = new Map<string, HTMLImageElement>();
    await Promise.all(
      Array.from(files).map(async (file) => {
        const img = await loadImage(staticFile(`cast/${cid}/${file}`));
        images.set(file, img);
      })
    );

    const loaded: LoadedCastRig = { meta, images };
    rigCache.set(cid, loaded);
    return loaded;
  })();

  inflightCache.set(cid, promise);
  return promise;
}

export function getLoadedCastRig(cid: CastId): LoadedCastRig | undefined {
  return rigCache.get(cid);
}

/**
 * React hook that blocks Remotion frame capture until all requested cast members'
 * SVG rig parts and 16 expression heads are loaded into memory.
 */
export function useCastAssets(castIds: CastId[]): boolean {
  const key = [...castIds].sort().join(",");
  const allReady = castIds.every((id) => rigCache.has(id));
  const [ready, setReady] = useState(allReady);

  useEffect(() => {
    if (castIds.every((id) => rigCache.has(id))) {
      setReady(true);
      return;
    }
    let cancelled = false;
    const handle = delayRender(`Loading RicksVi cast rigs: ${key}`);
    Promise.all(castIds.map((id) => loadCastRig(id)))
      .then(() => {
        if (!cancelled) setReady(true);
        continueRender(handle);
      })
      .catch((err) => {
        console.error(err);
        continueRender(handle);
      });
    return () => {
      cancelled = true;
    };
  }, [key]);

  return ready;
}
