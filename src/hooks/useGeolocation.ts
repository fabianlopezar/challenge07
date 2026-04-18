import { useCallback, useRef, useState } from "react";
import { Geolocation } from "@capacitor/geolocation";
import { Haptics, ImpactStyle } from "@capacitor/haptics";
import type { GeoSample } from "../types/challenge08";

export type StartTrackingOptions = {
  onSample?: (sample: GeoSample) => void;
};

export const useGeolocation = () => {
  const [position, setPosition] = useState<any>(null);
  const [error, setError] = useState<any>(null);
  const [watchId, setWatchId] = useState<string | null>(null);
  const watchIdRef = useRef<string | null>(null);
  const trackingOptsRef = useRef<StartTrackingOptions>({});

  const getCurrentLocation = useCallback(async () => {
    try {
      const pos = await Geolocation.getCurrentPosition();
      setPosition(pos.coords);
    } catch (err) {
      setError(err);
    }
  }, []);

  const startTracking = useCallback(async (opts?: StartTrackingOptions) => {
    if (watchIdRef.current) return;
    trackingOptsRef.current = opts ?? {};
    try {
      const id = await Geolocation.watchPosition(
        { enableHighAccuracy: true },
        (pos, err) => {
          if (err) {
            setError(err);
            return;
          }
          if (!pos) return;
          setPosition(pos.coords);
          const c = pos.coords;
          const sample: GeoSample = {
            latitude: c.latitude,
            longitude: c.longitude,
            accuracy: c.accuracy,
            heading: c.heading,
            speed: c.speed,
            timestamp: pos.timestamp,
          };
          trackingOptsRef.current.onSample?.(sample);
        }
      );
      watchIdRef.current = id;
      setWatchId(id);
      try {
        await Haptics.impact({ style: ImpactStyle.Medium });
      } catch {
        /* optional */
      }
    } catch (err) {
      setError(err);
    }
  }, []);

  const stopTracking = useCallback(async () => {
    const id = watchIdRef.current;
    if (!id) return;
    try {
      await Geolocation.clearWatch({ id });
    } finally {
      watchIdRef.current = null;
      setWatchId(null);
      trackingOptsRef.current = {};
    }
  }, []);

  return {
    position,
    error,
    getCurrentLocation,
    startTracking,
    stopTracking,
    isTracking: watchId !== null,
  };
};
