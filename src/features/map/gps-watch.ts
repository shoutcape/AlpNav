import {
  findNearestAnchor,
  resolveGpsAnchorMatch,
  type AnchorMatch,
  type GeoPosition,
} from "./gps-utils";
import type { AnchorPoint, GpsStatus } from "./map-shell-types";

type WatchOptions = {
  anchors: () => AnchorPoint[];
  onPosition: (position: GeoPosition, match: AnchorMatch | null) => void;
  onStatus: (status: GpsStatus) => void;
  onRecenter: (anchor: AnchorPoint) => void;
};

export function startGpsWatch(
  geo: Geolocation,
  { anchors, onPosition, onStatus, onRecenter }: WatchOptions,
) {
  let stopped = false;
  let previousAnchorId: string | null = null;
  let recenterRequest = 0;

  onStatus("requesting");
  const watchId = geo.watchPosition(
    ({ coords }) => {
      if (stopped) return;
      const position = { lat: coords.latitude, lng: coords.longitude };
      const match = resolveGpsAnchorMatch(position, anchors(), previousAnchorId);
      previousAnchorId = match?.anchor.id ?? null;
      onPosition(position, match);
      onStatus("active");
    },
    (error) => {
      if (stopped) return;
      if (error.code === error.PERMISSION_DENIED) onStatus("denied");
      else if (error.code === error.POSITION_UNAVAILABLE) onStatus("unavailable");
      else onStatus("error");
    },
    { enableHighAccuracy: true, maximumAge: 3000, timeout: 10000 },
  );

  return {
    recenter() {
      const request = ++recenterRequest;
      geo.getCurrentPosition(
        ({ coords }) => {
          if (stopped || request !== recenterRequest) return;
          const match = findNearestAnchor(
            { lat: coords.latitude, lng: coords.longitude },
            anchors(),
          );
          if (match) onRecenter(match.anchor);
        },
        null,
        { enableHighAccuracy: true, maximumAge: 0, timeout: 5000 },
      );
    },
    stop() {
      stopped = true;
      geo.clearWatch(watchId);
    },
  };
}
