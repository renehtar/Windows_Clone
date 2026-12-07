import { describe, expect, it } from 'vitest';
import {
  findFreeSlot,
  getGridMetrics,
  getSlotFromPoint,
  getSlotPosition,
  layoutDesktopIcons,
} from './desktopLayout';

describe('desktopLayout', () => {
  const metrics = getGridMetrics({ width: 1920, height: 1080 });

  it('calcula colunas, linhas e slots', () => {
    expect(metrics.columns).toBe(27);
    expect(metrics.rows).toBe(9);
    expect(metrics.slotCount).toBe(243);
  });

  it('mantém uma grade válida em telas pequenas', () => {
    expect(getGridMetrics({ width: 0, height: 0 })).toEqual({
      columns: 1,
      rows: 1,
      slotCount: 1,
    });
  });

  it('preenche a grade por coluna', () => {
    expect(getSlotPosition(0, metrics)).toEqual({ left: 2, top: 2 });
    expect(getSlotPosition(9, metrics)).toEqual({ left: 73, top: 2 });
    expect(getSlotPosition(10, metrics)).toEqual({ left: 73, top: 110 });
  });

  it('converte um ponto da tela no slot mais próximo', () => {
    expect(getSlotFromPoint(73, 2, metrics)).toBe(9);
    expect(getSlotFromPoint(-200, -200, metrics)).toBe(0);
  });

  it('encontra o próximo slot livre', () => {
    expect(findFreeSlot(0, new Set([0, 1, 2]), 10)).toBe(3);
    expect(findFreeSlot(9, new Set([9]), 10)).toBe(0);
  });

  it('distribui ícones sem sobrepor e respeita overrides', () => {
    const apps = [{ id: 'a' }, { id: 'b' }, { id: 'c' }];
    const layout = layoutDesktopIcons(apps, { b: 0 }, metrics);

    expect(layout.map((item) => item.slot)).toEqual([1, 0, 2]);
    expect(layout[0].position).toEqual(getSlotPosition(1, metrics));
  });
});
