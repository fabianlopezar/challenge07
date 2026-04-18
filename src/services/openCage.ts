import type { NearbyPlace } from "../types/challenge08";

const BASE = "https://api.opencagedata.com/geocode/v1/json";

function getKey(): string | undefined {
  const k = import.meta.env.VITE_OPENCAGE_API_KEY;
  return typeof k === "string" && k.trim().length > 0 ? k.trim() : undefined;
}

export async function reverseGeocode(lat: number, lng: number): Promise<string | null> {
  const key = getKey();
  if (!key) return null;
  const q = `${lat}+${lng}`;
  const url = `${BASE}?q=${encodeURIComponent(q)}&key=${encodeURIComponent(key)}&no_annotations=1`;
  const res = await fetch(url);
  if (!res.ok) return null;
  const data = (await res.json()) as {
    results?: { formatted?: string }[];
  };
  return data.results?.[0]?.formatted ?? null;
}

export async function fetchNearbyPlaces(
  lat: number,
  lng: number,
  limit = 6
): Promise<NearbyPlace[]> {
  const key = getKey();
  if (!key) return [];
  const proximity = `${lat},${lng}`;
  const q = "restaurant cafe bar hotel pharmacy";
  const url = `${BASE}?q=${encodeURIComponent(q)}&proximity=${encodeURIComponent(
    proximity
  )}&limit=${limit}&key=${encodeURIComponent(key)}&no_annotations=1`;
  const res = await fetch(url);
  if (!res.ok) return [];
  const data = (await res.json()) as {
    results?: { formatted?: string; components?: Record<string, string> }[];
  };
  const out: NearbyPlace[] = [];
  for (const r of data.results ?? []) {
    if (!r.formatted) continue;
    const head = r.formatted.split(",")[0]?.trim() ?? r.formatted;
    out.push({
      name: head,
      formatted: r.formatted,
      category: r.components?._type,
    });
  }
  return out;
}
