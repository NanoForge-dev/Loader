import { type IManifest } from "./types/manifest.type";
import { setLoadingStatus } from "./window";

export const getManifest = async (): Promise<IManifest> => {
  setLoadingStatus("Fetching manifest");
  const res = await fetch(`/manifest`);
  if (!res.ok) {
    const body = await res.json().catch(() => null);
    const message = [body?.error, body?.details].filter(Boolean).join(" : ");
    throw new Error(message || `HTTP Error ${res.status}`);
  }
  return await res.json();
};
