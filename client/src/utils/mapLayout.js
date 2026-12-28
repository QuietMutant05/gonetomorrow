// Works out where each service goes on the map. Services that need nothing are in the first
// column, and every other service is one column to the right of the last one it needs.

export const CARD = { width: 168, height: 80 };
const GAP = { x: 52, y: 20 };

export function layoutMap(services) {
  const columnOf = {};

  function findColumn(service) {
    if (columnOf[service.id] === undefined) {
      // Start at 0, so that a circle can't make this go round forever. The server refuses circles,
      // but two people saving at the same moment could still make one.
      columnOf[service.id] = 0;
      const needed = services.filter((other) => service.dependsOn.includes(other.id));
      columnOf[service.id] = needed.length === 0 ? 0 : Math.max(...needed.map(findColumn)) + 1;
    }
    return columnOf[service.id];
  }

  const rowsUsed = [];
  const positions = {};
  for (const service of services) {
    const column = findColumn(service);
    const row = rowsUsed[column] ?? 0;
    rowsUsed[column] = row + 1;
    positions[service.id] = {
      x: column * (CARD.width + GAP.x),
      y: row * (CARD.height + GAP.y),
    };
  }

  const lines = services.flatMap((service) =>
    service.dependsOn.map((neededId) => ({
      id: `${neededId}-${service.id}`,
      from: neededId,
      to: service.id,
      path: linePath(positions[neededId], positions[service.id]),
    })),
  );

  const columns = rowsUsed.length;
  const rows = Math.max(0, ...rowsUsed);
  return {
    positions,
    lines,
    width: columns * (CARD.width + GAP.x) - GAP.x,
    height: rows * (CARD.height + GAP.y),
  };
}

// A curve from the right edge of one card to the left edge of the other.
function linePath(from, to) {
  const start = { x: from.x + CARD.width, y: from.y + CARD.height / 2 };
  const end = { x: to.x, y: to.y + CARD.height / 2 };
  if (end.x - start.x <= GAP.x) return `M ${start.x} ${start.y} ${curve(start, end)}`;

  // There are other columns in between, so run below the cards, in the space between two rows.
  const laneY = Math.max(from.y, to.y) + CARD.height + GAP.y / 2;
  const laneStart = { x: start.x + GAP.x, y: laneY };
  const laneEnd = { x: end.x - GAP.x, y: laneY };
  return [
    `M ${start.x} ${start.y}`,
    curve(start, laneStart),
    `L ${laneEnd.x} ${laneEnd.y}`,
    curve(laneEnd, end),
  ].join(' ');
}

function curve(from, to) {
  const middleX = (from.x + to.x) / 2;
  return `C ${middleX} ${from.y}, ${middleX} ${to.y}, ${to.x} ${to.y}`;
}
