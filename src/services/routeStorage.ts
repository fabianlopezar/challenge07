import { Capacitor } from "@capacitor/core";
import { Filesystem, Directory, Encoding } from "@capacitor/filesystem";
import type { RoutesFile, SavedRoute } from "../types/challenge08";

const LS_KEY = "challenge08_routes_v1";
const FILE_SUBPATH = "challenge08/routes.json";

const emptyDb = (): RoutesFile => ({ version: 1, routes: [] });

async function readFromFilesystem(): Promise<RoutesFile> {
  try {
    const res = await Filesystem.readFile({
      path: FILE_SUBPATH,
      directory: Directory.Data,
      encoding: Encoding.UTF8,
    });
    const raw = typeof res.data === "string" ? res.data : "";
    const parsed = JSON.parse(raw) as RoutesFile;
    if (!parsed.routes) return emptyDb();
    return parsed;
  } catch {
    return emptyDb();
  }
}

function readFromLocalStorage(): RoutesFile {
  try {
    const raw = localStorage.getItem(LS_KEY);
    if (!raw) return emptyDb();
    const parsed = JSON.parse(raw) as RoutesFile;
    if (!parsed.routes) return emptyDb();
    return parsed;
  } catch {
    return emptyDb();
  }
}

export async function loadRoutesFile(): Promise<RoutesFile> {
  if (Capacitor.isNativePlatform()) {
    return readFromFilesystem();
  }
  return readFromLocalStorage();
}

async function writeFilesystem(data: string) {
  await Filesystem.writeFile({
    path: FILE_SUBPATH,
    data,
    directory: Directory.Data,
    encoding: Encoding.UTF8,
    recursive: true,
  });
}

export async function saveRoutesFile(db: RoutesFile): Promise<void> {
  const data = JSON.stringify(db, null, 2);
  if (Capacitor.isNativePlatform()) {
    await writeFilesystem(data);
    return;
  }
  localStorage.setItem(LS_KEY, data);
}

export async function appendFinishedRoute(route: SavedRoute): Promise<void> {
  const db = await loadRoutesFile();
  db.routes.unshift(route);
  await saveRoutesFile(db);
}

export function groupRoutesByDay(routes: SavedRoute[]): Map<string, SavedRoute[]> {
  const map = new Map<string, SavedRoute[]>();
  for (const r of routes) {
    const d = new Date(r.startedAt);
    const key = d.toLocaleDateString(undefined, {
      year: "numeric",
      month: "long",
      day: "numeric",
    });
    const list = map.get(key) ?? [];
    list.push(r);
    map.set(key, list);
  }
  return map;
}
