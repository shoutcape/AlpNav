import type { Container } from "pixi.js";
import type { PanoramaLevel } from "./types";

export function applyLevelBlend(
  levels: PanoramaLevel[],
  containers: Map<number, Container>,
  loadedLevels: Set<number>,
  projectedWidth: number,
) {
  const available = levels.filter((level) => loadedLevels.has(level.remoteZoom));

  if (available.length === 0) {
    return;
  }

  const backdropZoom = available[0].remoteZoom;
  for (const level of levels) {
    const container = containers.get(level.remoteZoom);
    if (!container) continue;

    if (level.remoteZoom === backdropZoom) {
      container.alpha = 1;
      container.visible = true;
    } else {
      container.alpha = 0;
      container.visible = false;
    }
  }

  if (available.length === 1) {
    return;
  }

  for (let index = 0; index < available.length - 1; index += 1) {
    const lower = available[index];
    const upper = available[index + 1];
    const fadeStart = lower.width * 0.75;
    const fadeEnd = lower.width;

    if (projectedWidth <= fadeStart) {
      const lowerContainer = containers.get(lower.remoteZoom);

      if (lowerContainer) {
        lowerContainer.alpha = 1;
        lowerContainer.visible = true;
      }

      return;
    }

    if (projectedWidth <= fadeEnd) {
      const mix = clamp((projectedWidth - fadeStart) / Math.max(fadeEnd - fadeStart, 1), 0, 1);
      const lowerContainer = containers.get(lower.remoteZoom);
      const upperContainer = containers.get(upper.remoteZoom);

      if (lowerContainer) {
        lowerContainer.alpha = 1;
        lowerContainer.visible = true;
      }

      if (upperContainer) {
        upperContainer.alpha = mix;
        upperContainer.visible = mix > 0;
      }

      return;
    }
  }

  const last = containers.get(available[available.length - 1].remoteZoom);

  if (last) {
    last.alpha = 1;
    last.visible = true;
  }
}

export function computeMinScale(
  screenWidth: number,
  screenHeight: number,
  worldWidth: number,
  worldHeight: number,
) {
  return Math.min(screenWidth / worldWidth, screenHeight / worldHeight) * 0.92;
}

export function clamp(value: number, minimum: number, maximum: number) {
  return Math.min(Math.max(value, minimum), maximum);
}

export function getDominantLevel(levels: PanoramaLevel[], containers: Map<number, Container>) {
  let dominant: { level: PanoramaLevel; alpha: number } | null = null;

  let remaining = 1;
  for (let index = levels.length - 1; index >= 0 && remaining > 0; index--) {
    const level = levels[index];
    const container = containers.get(level.remoteZoom);

    if (!container?.visible) {
      continue;
    }

    const contribution = remaining * container.alpha;
    remaining -= contribution;
    if (contribution > (dominant?.alpha ?? 0)) {
      dominant = { level, alpha: contribution };
    }
  }

  return dominant;
}
