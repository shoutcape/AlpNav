import { describe, expect, it, vi } from "vitest";
import { startGpsWatch } from "./gps-watch";

const anchor = {
  id: "lift",
  name: "Lift",
  type: "lift",
  snapRadius: 100,
  geo: { lat: 47, lng: 11 },
  panorama: { x: 10, y: 20 },
};

function fix(latitude = 47): GeolocationPosition {
  return { coords: { latitude, longitude: 11 } } as GeolocationPosition;
}

function setup() {
  const geo = {
    watchPosition: vi.fn<Geolocation["watchPosition"]>().mockReturnValue(7),
    getCurrentPosition: vi.fn<Geolocation["getCurrentPosition"]>(),
    clearWatch: vi.fn<Geolocation["clearWatch"]>(),
  };
  const handlers = {
    anchors: () => [anchor],
    onPosition: vi.fn(),
    onStatus: vi.fn(),
    onRecenter: vi.fn(),
  };
  const watch = startGpsWatch(geo, handlers);
  return { watch, geo, ...handlers };
}

describe("GPS watch", () => {
  it("starts tracking without recentering and preserves a watch fix when a recenter times out", () => {
    const { watch, geo, onStatus, onRecenter } = setup();
    expect(geo.getCurrentPosition).not.toHaveBeenCalled();
    watch.recenter();
    geo.watchPosition.mock.calls[0][0](fix());
    geo.getCurrentPosition.mock.calls[0][1]?.({ code: 3 } as GeolocationPositionError);
    expect(onStatus.mock.calls).toEqual([["requesting"], ["active"]]);
    expect(onRecenter).not.toHaveBeenCalled();
  });

  it("recenters only on a fresh matching fix from the latest request", () => {
    const { watch, geo, onRecenter } = setup();
    geo.watchPosition.mock.calls[0][0](fix());
    watch.recenter();
    watch.recenter();
    geo.getCurrentPosition.mock.calls[1][0](fix(48));
    geo.getCurrentPosition.mock.calls[0][0](fix());
    expect(onRecenter).not.toHaveBeenCalled();
    watch.recenter();
    geo.getCurrentPosition.mock.calls[2][0](fix());
    expect(onRecenter.mock.calls).toEqual([[anchor]]);
  });

  it("ignores callbacks from the old resort after switching watches", () => {
    const old = setup();
    old.watch.recenter();
    old.watch.stop();
    const current = setup();
    old.geo.getCurrentPosition.mock.calls[0][0](fix());
    old.geo.watchPosition.mock.calls[0][0](fix());
    current.geo.watchPosition.mock.calls[0][0](fix());
    expect(old.geo.clearWatch).toHaveBeenCalledWith(7);
    expect(old.onPosition).not.toHaveBeenCalled();
    expect(old.onRecenter).not.toHaveBeenCalled();
    expect(current.onPosition).toHaveBeenCalledOnce();
  });
});
