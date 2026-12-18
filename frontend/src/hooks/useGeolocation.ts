import { useCallback, useState } from "react";

interface GeolocationState {
  latitude: number | null;
  longitude: number | null;
  loading: boolean;
  error: string | null;
}

/** Reusable browser geolocation hook with explicit loading and error states. */
export function useGeolocation() {
  const [state, setState] = useState<GeolocationState>({
    latitude: null,
    longitude: null,
    loading: false,
    error: null,
  });

  const detect = useCallback((onSuccess?: (lat: number, lon: number) => void) => {
    if (!navigator.geolocation) {
      setState((prev) => ({ ...prev, error: "Geolocation is not supported by this browser." }));
      return;
    }
    setState((prev) => ({ ...prev, loading: true, error: null }));
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const lat = Number(pos.coords.latitude.toFixed(6));
        const lon = Number(pos.coords.longitude.toFixed(6));
        setState({ latitude: lat, longitude: lon, loading: false, error: null });
        onSuccess?.(lat, lon);
      },
      (err) => {
        setState((prev) => ({ ...prev, loading: false, error: err.message || "Unable to access GPS." }));
      }
    );
  }, []);

  return { ...state, detect };
}
