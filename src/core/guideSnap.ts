import type { Vec } from '../types/document';

/**
 * 与 CanvasGuides.radialLines 一致的射线方向集合：
 * 可见射线按 2π/count 均分，方向是无向的，取半圆 count 个即可。
 * 吸附方向量化到这些角度，笔迹就能贴合画布上真实存在的射线。
 */
export function guideRayDirections(density: number): Vec[] {
  const count = Math.max(8, Math.min(48, Math.round(density)));
  return Array.from({ length: count }, (_, index) => {
    const angle = (index * Math.PI) / count;
    return { x: Math.cos(angle), y: Math.sin(angle) };
  });
}

/** 等大参考网格：从页面中线向两侧按固定间距排线，带数量上限。 */
export function equalGridOffsets(size: number, spacing: number, cap = 60): number[] {
  const step = Math.max(8, spacing);
  const center = size / 2;
  const offsets: number[] = [];
  for (let distance = step; distance < size; distance += step) {
    if (offsets.length >= cap) break;
    for (const value of [center + distance, center - distance]) {
      if (value > 0 && value < size) offsets.push(value);
    }
  }
  return offsets.sort((a, b) => a - b);
}

/**
 * 旋转吸附步长：15° 网格覆盖 15 / 30 / 45 / 90 等常用角度。
 * 角度按对象的绝对角度对齐；开启吸附时只在靠近网格时磁吸，按住 Shift 强制步进。
 */
export const ROTATE_SNAP_STEP = 15;
/** 磁吸范围（度）：超过这个偏差就保留自由角度。 */
export const ROTATE_SNAP_TOLERANCE = 4;

export function snapRotationDelta(
  baseRotation: number,
  delta: number,
  enabled: boolean,
  shift: boolean
): { delta: number; snapped: boolean } {
  if (!enabled && !shift) return { delta, snapped: false };
  const absolute = baseRotation + delta;
  const target = Math.round(absolute / ROTATE_SNAP_STEP) * ROTATE_SNAP_STEP;
  const diff = target - absolute;
  if (shift || Math.abs(diff) <= ROTATE_SNAP_TOLERANCE) {
    return { delta: delta + diff, snapped: true };
  }
  return { delta, snapped: false };
}
