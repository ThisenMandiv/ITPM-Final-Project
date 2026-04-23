/**
 * Stable room id for buyer ↔ seller chat about one product.
 */
export function buildRoomId(productId, userIdA, userIdB) {
  const a = String(userIdA);
  const b = String(userIdB);
  const [x, y] = a < b ? [a, b] : [b, a];
  return `chat:${String(productId)}:${x}:${y}`;
}
