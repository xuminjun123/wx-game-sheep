import { ICard, CardState, GAME_CONFIG } from '../utils/types';

/**
 * 判断两个矩形是否相交
 * @param ax 矩形A的x坐标
 * @param ay 矩形A的y坐标
 * @param aw 矩形A的宽度
 * @param ah 矩形A的高度
 * @param bx 矩形B的x坐标
 * @param by 矩形B的y坐标
 * @param bw 矩形B的宽度
 * @param bh 矩形B的高度
 * @returns 是否相交
 */
export function isRectOverlap(
  ax: number, ay: number, aw: number, ah: number,
  bx: number, by: number, bw: number, bh: number
): boolean {
  const aLeft = ax;
  const aRight = ax + aw;
  const aTop = ay;
  const aBottom = ay + ah;

  const bLeft = bx;
  const bRight = bx + bw;
  const bTop = by;
  const bBottom = by + bh;

  return aLeft < bRight && aRight > bLeft && aTop < bBottom && aBottom > bTop;
}

/**
 * 判断指定卡牌是否被更高层级的卡牌遮挡
 * @param target 目标卡牌
 * @param allCards 场上所有卡牌数组
 * @returns 是否被遮挡
 */
export function isCardCovered(target: ICard, allCards: ICard[]): boolean {
  if (target.state !== CardState.MAP) {
    return false;
  }

  for (const card of allCards) {
    if (card.uuid === target.uuid) continue;
    if (card.state !== CardState.MAP) continue;
    if (card.layer <= target.layer) continue;

    if (isRectOverlap(
      target.x, target.y, target.width, target.height,
      card.x, card.y, card.width, card.height
    )) {
      return true;
    }
  }

  return false;
}

/**
 * 批量更新所有地图上卡牌的遮挡状态
 * 按层级分组后仅与更高层级比较，降低比较次数
 * @param cards 场上所有卡牌数组
 */
export function updateCoverStatus(cards: ICard[]): void {
  const layerMap = new Map<number, ICard[]>();
  for (const card of cards) {
    if (card.state !== CardState.MAP) continue;
    if (!layerMap.has(card.layer)) layerMap.set(card.layer, []);
    layerMap.get(card.layer)!.push(card);
  }

  const maxLayer = Math.max(...layerMap.keys(), 0);

  for (const card of cards) {
    if (card.state !== CardState.MAP) continue;
    card.isCovered = false;

    for (let l = card.layer + 1; l <= maxLayer; l++) {
      const upperCards = layerMap.get(l);
      if (!upperCards) continue;

      for (const upper of upperCards) {
        if (isRectOverlap(
          card.x, card.y, card.width, card.height,
          upper.x, upper.y, upper.width, upper.height
        )) {
          card.isCovered = true;
          break;
        }
      }

      if (card.isCovered) break;
    }
  }
}

/**
 * 获取场上所有可点击（未被遮挡且在地图上）的卡牌
 * @param cards 场上所有卡牌数组
 * @returns 可点击卡牌数组
 */
export function getClickableCards(cards: ICard[]): ICard[] {
  return cards.filter(c => c.state === CardState.MAP && !c.isCovered);
}
