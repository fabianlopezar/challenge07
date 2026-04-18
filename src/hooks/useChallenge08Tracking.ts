import { useCallback, useEffect, useRef, useState } from "react";
import { Motion } from "@capacitor/motion";
import { Device } from "@capacitor/device";
import type { PluginListenerHandle } from "@capacitor/core";
import type { GeoSample, NearbyPlace, RoutePoint, SavedRoute } from "../types/challenge08";
import { appendFinishedRoute } from "../services/routeStorage";
import { reverseGeocode, fetchNearbyPlaces } from "../services/openCage";
import { sendLocalAlert, shouldThrottle } from "../services/notify";
import { distanceMeters } from "../utils/geo";
import { useGeolocation } from "./useGeolocation";
import { useNetworkStatus } from "./useNetworkStatus";

const IDLE_MS = 120_000;
const IDLE_RADIUS_M = 14;
const SPEED_ALERT_MPS = 12;
const THROTTLE_OFFLINE_MS = 240_000;
const THROTTLE_IDLE_MS = 600_000;
const THROTTLE_SPEED_MS = 180_000;
const BATTERY_FRACTION = 0.22;

function newRouteId() {
  if (typeof crypto !== "undefined" && crypto.randomUUID) return crypto.randomUUID();
  return `r-${Date.now()}-${Math.floor(Math.random() * 1e6)}`;
}

export function useChallenge08Tracking() {
  const network = useNetworkStatus();
  const {
    position,
    error,
    getCurrentLocation,
    startTracking,
    stopTracking,
    isTracking,
  } = useGeolocation();

  const [address, setAddress] = useState<string | null>(null);
  const [addressBusy, setAddressBusy] = useState(false);
  const [nearbyPlaces, setNearbyPlaces] = useState<NearbyPlace[]>([]);
  const [nearbyBusy, setNearbyBusy] = useState(false);
  const [autoMotion, setAutoMotion] = useState(false);
  const [routePointCount, setRoutePointCount] = useState(0);

  const connectedRef = useRef(network.connected);
  const isTrackingRef = useRef(isTracking);
  connectedRef.current = network.connected;
  isTrackingRef.current = isTracking;

  const activeRouteRef = useRef<{
    id: string;
    startedAt: number;
    points: RoutePoint[];
  } | null>(null);

  const idleAnchorRef = useRef<{ lat: number; lng: number; t: number } | null>(null);
  const lastSampleRef = useRef<{ lat: number; lng: number; t: number } | null>(null);
  const geoDebounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const thrOff = useRef({ last: 0 });
  const thrIdle = useRef({ last: 0 });
  const thrSpeed = useRef({ last: 0 });
  const prevConnected = useRef(network.connected);

  const startingRouteRef = useRef(false);
  const nearbyLoadedForSessionRef = useRef(false);

  const onSample = useCallback((sample: GeoSample) => {
    const route = activeRouteRef.current;
    if (!route) return;

    route.points.push({
      lat: sample.latitude,
      lng: sample.longitude,
      t: sample.timestamp,
      speed: sample.speed,
    });
    setRoutePointCount(route.points.length);

    if (!connectedRef.current) {
      if (!shouldThrottle(thrOff.current, THROTTLE_OFFLINE_MS)) {
        void sendLocalAlert(
          "Sin conexión",
          "Sin datos. Los puntos se siguen guardando en el historial local."
        );
      }
    }

    if (!idleAnchorRef.current) {
      idleAnchorRef.current = {
        lat: sample.latitude,
        lng: sample.longitude,
        t: sample.timestamp,
      };
    } else {
      const d = distanceMeters(
        { lat: idleAnchorRef.current.lat, lng: idleAnchorRef.current.lng },
        { lat: sample.latitude, lng: sample.longitude }
      );
      if (d > IDLE_RADIUS_M) {
        idleAnchorRef.current = {
          lat: sample.latitude,
          lng: sample.longitude,
          t: sample.timestamp,
        };
      } else if (
        isTrackingRef.current &&
        sample.timestamp - idleAnchorRef.current.t > IDLE_MS
      ) {
        if (!shouldThrottle(thrIdle.current, THROTTLE_IDLE_MS)) {
          void sendLocalAlert(
            "Llevas quieto un rato",
            "No se detecta desplazamiento significativo desde hace varios minutos."
          );
          idleAnchorRef.current = {
            lat: sample.latitude,
            lng: sample.longitude,
            t: sample.timestamp,
          };
        }
      }
    }

    let speedMps = sample.speed;
    if (
      (speedMps === null || speedMps === undefined || Number.isNaN(speedMps)) &&
      lastSampleRef.current
    ) {
      const dt = (sample.timestamp - lastSampleRef.current.t) / 1000;
      if (dt > 0.25) {
        speedMps =
          distanceMeters(
            { lat: lastSampleRef.current.lat, lng: lastSampleRef.current.lng },
            { lat: sample.latitude, lng: sample.longitude }
          ) / dt;
      }
    }
    if (
      speedMps !== null &&
      speedMps !== undefined &&
      !Number.isNaN(speedMps) &&
      speedMps > SPEED_ALERT_MPS
    ) {
      if (!shouldThrottle(thrSpeed.current, THROTTLE_SPEED_MS)) {
        void sendLocalAlert(
          "Movimiento muy rápido",
          "La velocidad estimada supera el umbral configurado para este reto."
        );
      }
    }

    lastSampleRef.current = {
      lat: sample.latitude,
      lng: sample.longitude,
      t: sample.timestamp,
    };

    if (connectedRef.current) {
      if (geoDebounceRef.current) clearTimeout(geoDebounceRef.current);
      geoDebounceRef.current = setTimeout(() => {
        void (async () => {
          setAddressBusy(true);
          try {
            const a = await reverseGeocode(sample.latitude, sample.longitude);
            setAddress(a);
          } finally {
            setAddressBusy(false);
          }
        })();
      }, 2200);
    } else {
      setAddress(null);
    }
  }, []);

  useEffect(() => {
    return () => {
      if (geoDebounceRef.current) clearTimeout(geoDebounceRef.current);
    };
  }, []);

  useEffect(() => {
    if (prevConnected.current && !network.connected) {
      if (!shouldThrottle(thrOff.current, THROTTLE_OFFLINE_MS)) {
        void sendLocalAlert(
          "Red desconectada",
          "Se perdió la conexión Wi‑Fi o de datos."
        );
      }
    }
    prevConnected.current = network.connected;
  }, [network.connected]);

  const stopAndSaveRoute = useCallback(async () => {
    nearbyLoadedForSessionRef.current = false;
    await stopTracking();
    const r = activeRouteRef.current;
    activeRouteRef.current = null;
    idleAnchorRef.current = null;
    lastSampleRef.current = null;
    setRoutePointCount(0);
    if (r && r.points.length >= 2) {
      const saved: SavedRoute = {
        id: r.id,
        startedAt: new Date(r.startedAt).toISOString(),
        endedAt: new Date().toISOString(),
        points: r.points,
      };
      await appendFinishedRoute(saved);
    }
  }, [stopTracking]);

  const startRoute = useCallback(async () => {
    if (isTracking || startingRouteRef.current) return;
    startingRouteRef.current = true;
    try {
      activeRouteRef.current = {
        id: newRouteId(),
        startedAt: Date.now(),
        points: [],
      };
      await startTracking({
        onSample,
      });
    } finally {
      startingRouteRef.current = false;
    }
  }, [isTracking, startTracking, onSample]);

  const [isMoving, setIsMoving] = useState(false);

  useEffect(() => {
    if (!autoMotion) {
      setIsMoving(false);
      return;
    }
    let h: PluginListenerHandle | undefined;
    const prev = { x: 0, y: 0, z: 0 };
    let primed = false;
    let lastActive = 0;
    (async () => {
      try {
        h = await Motion.addListener("accel", (e) => {
          const g = e.accelerationIncludingGravity;
          if (!primed) {
            primed = true;
            prev.x = g.x;
            prev.y = g.y;
            prev.z = g.z;
            return;
          }
          const jerk = Math.hypot(g.x - prev.x, g.y - prev.y, g.z - prev.z);
          prev.x = g.x;
          prev.y = g.y;
          prev.z = g.z;
          if (jerk > 1.05) lastActive = Date.now();
          setIsMoving(Date.now() - lastActive < 3200);
        });
      } catch {
        setIsMoving(false);
      }
    })();
    return () => {
      void h?.remove();
    };
  }, [autoMotion]);

  useEffect(() => {
    let startT: ReturnType<typeof setTimeout> | undefined;
    let stopT: ReturnType<typeof setTimeout> | undefined;

    if (!autoMotion) {
      return () => {
        clearTimeout(startT);
        clearTimeout(stopT);
      };
    }

    if (isMoving) {
      clearTimeout(stopT);
      if (!isTrackingRef.current) {
        clearTimeout(startT);
        startT = setTimeout(() => {
          void startRoute();
        }, 1600);
      }
    } else {
      clearTimeout(startT);
      if (isTrackingRef.current) {
        stopT = setTimeout(() => {
          void stopAndSaveRoute();
        }, 9000);
      }
    }
    return () => {
      clearTimeout(startT);
      clearTimeout(stopT);
    };
  }, [isMoving, autoMotion, startRoute, stopAndSaveRoute]);

  useEffect(() => {
    if (!isTracking) return;
    const id = window.setInterval(() => {
      void (async () => {
        try {
          const b = await Device.getBatteryInfo();
          const level = b.batteryLevel;
          if (level !== undefined && level > 0 && level < BATTERY_FRACTION && !b.isCharging) {
            void sendLocalAlert(
              "Batería baja",
              "Se pausa el seguimiento automáticamente."
            );
            await stopAndSaveRoute();
          }
        } catch {
          /* web may not expose battery */
        }
      })();
    }, 40000);
    return () => clearInterval(id);
  }, [isTracking, stopAndSaveRoute]);

  const loadNearby = useCallback(async () => {
    if (!position) return;
    setNearbyBusy(true);
    try {
      const list = await fetchNearbyPlaces(position.latitude, position.longitude, 8);
      setNearbyPlaces(list);
    } finally {
      setNearbyBusy(false);
    }
  }, [position]);

  useEffect(() => {
    if (!isTracking) {
      nearbyLoadedForSessionRef.current = false;
      return;
    }
    if (
      network.connected &&
      position &&
      !nearbyLoadedForSessionRef.current
    ) {
      nearbyLoadedForSessionRef.current = true;
      void loadNearby();
    }
  }, [isTracking, position, network.connected, loadNearby]);

  return {
    position,
    error,
    getCurrentLocation,
    network,
    address,
    addressBusy,
    nearbyPlaces,
    nearbyBusy,
    loadNearby,
    autoMotion,
    setAutoMotion,
    isMoving,
    isTracking,
    routePointCount,
    startRoute,
    stopAndSaveRoute,
  };
}
