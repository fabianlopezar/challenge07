export type RoutePoint = {
  lat: number;
  lng: number;
  t: number;
  speed?: number | null;
};

export type SavedRoute = {
  id: string;
  startedAt: string;
  endedAt: string;
  points: RoutePoint[];
};

export type RoutesFile = {
  version: 1;
  routes: SavedRoute[];
};

export type GeoSample = {
  latitude: number;
  longitude: number;
  accuracy?: number | null;
  heading?: number | null;
  speed?: number | null;
  timestamp: number;
};

export type NearbyPlace = {
  name: string;
  formatted: string;
  category?: string;
};
