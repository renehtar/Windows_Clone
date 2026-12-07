export const ICON_WIDTH = 64;
export const ICON_HEIGHT = 108;
export const ICON_GAP = 7;
export const DESKTOP_PADDING = 2;

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

/**
 * Calcula a grade de ícones da área de trabalho em pixels.
 * A grade é preenchida em colunas (de cima para baixo, depois à direita).
 */
export function getGridMetrics({ width, height }) {
  const safeWidth = Number.isFinite(width) ? width : 0;
  const safeHeight = Number.isFinite(height) ? height : 0;
  const columns = Math.max(
    1,
    Math.floor((safeWidth - DESKTOP_PADDING * 2 + ICON_GAP) / (ICON_WIDTH + ICON_GAP))
  );
  const rows = Math.max(
    1,
    Math.floor((safeHeight - DESKTOP_PADDING * 2) / ICON_HEIGHT)
  );

  return { columns, rows, slotCount: columns * rows };
}

export function getSlotPosition(slot, { columns, rows }) {
  const safeSlot = Math.max(0, Math.floor(Number(slot)) || 0);
  const column = clamp(Math.floor(safeSlot / rows), 0, Math.max(0, columns - 1));
  const row = safeSlot % rows;

  return {
    left: DESKTOP_PADDING + column * (ICON_WIDTH + ICON_GAP),
    top: DESKTOP_PADDING + row * ICON_HEIGHT,
  };
}

export function getSlotFromPoint(x, y, { columns, rows }) {
  const column = clamp(
    Math.round((x - DESKTOP_PADDING) / (ICON_WIDTH + ICON_GAP)),
    0,
    columns - 1
  );
  const row = clamp(
    Math.round((y - DESKTOP_PADDING) / ICON_HEIGHT),
    0,
    rows - 1
  );

  return column * rows + row;
}

export function findFreeSlot(preferredSlot, occupiedSlots, slotCount) {
  if (slotCount <= 0) {
    return 0;
  }

  const start = clamp(
    Math.floor(Number(preferredSlot)) || 0,
    0,
    slotCount - 1
  );

  for (let offset = 0; offset < slotCount; offset += 1) {
    const candidate = (start + offset) % slotCount;

    if (!occupiedSlots.has(candidate)) {
      return candidate;
    }
  }

  return start;
}

/**
 * Distribui os ícones em slots livres. `overrides` guarda a posição
 * escolhida manualmente pelo usuário (id do app -> índice do slot).
 */
export function layoutDesktopIcons(apps, overrides, metrics) {
  const occupiedSlots = new Set();
  const slotsByAppId = new Map();

  // Posições escolhidas manualmente têm prioridade sobre a ordem padrão.
  apps.forEach((app) => {
    if (overrides[app.id] === undefined) {
      return;
    }

    const slot = findFreeSlot(
      overrides[app.id],
      occupiedSlots,
      metrics.slotCount
    );
    slotsByAppId.set(app.id, slot);
    occupiedSlots.add(slot);
  });

  apps.forEach((app, index) => {
    if (slotsByAppId.has(app.id)) {
      return;
    }

    const slot = findFreeSlot(index, occupiedSlots, metrics.slotCount);
    slotsByAppId.set(app.id, slot);
    occupiedSlots.add(slot);
  });

  return apps.map((app) => {
    const slot = slotsByAppId.get(app.id);

    return {
      app,
      slot,
      position: getSlotPosition(slot, metrics),
    };
  });
}
