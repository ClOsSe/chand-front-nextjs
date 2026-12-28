import { arrayMove } from "@dnd-kit/sortable";
import type { Token } from "@/types/price";
import { getTokenKey } from "./token-key";

/** Tokens the saved order doesn't know yet (e.g. newly added ones) go last. */
export function sortTokens(tokens: Token[], tokenOrder: string[]) {
  const positions = new Map(tokenOrder.map((key, index) => [key, index]));
  const getPosition = (token: Token) =>
    positions.get(getTokenKey(token)) ?? tokenOrder.length;

  return [...tokens].sort((a, b) => getPosition(a) - getPosition(b));
}

/**
 * Moves a token within the full order, not just the visible cards, so tokens
 * that are filtered out or missing from the latest response keep their place.
 */
export function moveToken(
  tokens: Token[],
  tokenOrder: string[],
  fromKey: string,
  toKey: string,
) {
  const fullOrder = [...new Set([...tokenOrder, ...tokens.map(getTokenKey)])];

  return arrayMove(
    fullOrder,
    fullOrder.indexOf(fromKey),
    fullOrder.indexOf(toKey),
  );
}
