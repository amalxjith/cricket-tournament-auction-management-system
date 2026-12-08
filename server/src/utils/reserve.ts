export const MIN_PLAYER_RESERVE_POINTS = 1_000;

export interface TeamBidLimitInfo {
  maxAuctionSlots: number;
  remainingAuctionSlots: number;
  remainingSlotsAfterPurchase: number;
  requiredReserve: number;
  maxAllowedBid: number;
}

/**
 * Calculates the maximum permitted bid for a team while reserving at least
 * `1,000` points for every remaining auction-player slot after the current purchase.
 * Icon players count toward `maxSquadSize` but do not consume the auction purse.
 */
export function calculateTeamBidLimit(params: {
  remainingPurse: number;
  maxSquadSize: number;
  purchasedPlayersCount: number;
  hasIconPlayer: boolean;
  minReservePerSlot?: number;
}): TeamBidLimitInfo {
  const reservePerSlot = params.minReservePerSlot ?? MIN_PLAYER_RESERVE_POINTS;
  const maxAuctionSlots = Math.max(0, params.maxSquadSize - (params.hasIconPlayer ? 1 : 0));
  const remainingAuctionSlots = Math.max(0, maxAuctionSlots - params.purchasedPlayersCount);

  if (remainingAuctionSlots <= 0) {
    return {
      maxAuctionSlots,
      remainingAuctionSlots: 0,
      remainingSlotsAfterPurchase: 0,
      requiredReserve: 0,
      maxAllowedBid: 0,
    };
  }

  const remainingSlotsAfterPurchase = remainingAuctionSlots - 1;
  const requiredReserve = remainingSlotsAfterPurchase * reservePerSlot;
  const maxAllowedBid = Math.max(0, params.remainingPurse - requiredReserve);

  return {
    maxAuctionSlots,
    remainingAuctionSlots,
    remainingSlotsAfterPurchase,
    requiredReserve,
    maxAllowedBid,
  };
}
