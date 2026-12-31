import { estimateShare, tierForShare, type TierId } from "./tiers";

export interface LockEvent {
  key: string;
  answerId: string;
  prior: number;
  at: string;
}

export interface Scored {
  tier: TierId;
  points: number;
  share: number;
}

export function scoreChronologically(events: readonly LockEvent[]): Map<string, Scored> {
  const sorted = [...events].sort((a, b) => a.at.localeCompare(b.at));
  const counts = new Map<string, number>();
  const out = new Map<string, Scored>();
  sorted.forEach((e, index) => {
    const share = estimateShare(counts.get(e.answerId) ?? 0, index, e.prior);
    const tier = tierForShare(share);
    out.set(e.key, { tier: tier.id, points: tier.points, share });
    counts.set(e.answerId, (counts.get(e.answerId) ?? 0) + 1);
  });
  return out;
}
