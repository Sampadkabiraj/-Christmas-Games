import { randInt, shuffle } from './random.js';

/**
 * Akash (A) and Priya (P) always end up in the same team. Teams are a leader + 2 members.
 *   neither leads → A + P together in one random team
 *   one leads     → the other joins that leader's team
 *   both lead     → fully random
 * `leaders` is the list of leader ids in team order (index = team number).
 * Returns { forced: { id: teamIdx }, pair: [id, id] | null }.
 */
export function makePlan(leaders, { akash: A, priya: P }) {
  const plan = { forced: {}, pair: null };
  if (!A || !P) return plan;
  const tA = leaders.indexOf(A);
  const tP = leaders.indexOf(P);
  if (tA < 0 && tP < 0) plan.pair = [A, P];
  else if (tA >= 0 && tP < 0) plan.forced[P] = tA;
  else if (tP >= 0 && tA < 0) plan.forced[A] = tP;
  return plan;
}

/**
 * Randomly choose `k` members from `pool` for team `idx`, honouring the plan.
 * A pair lands in each remaining team with equal chance, so selection stays fair.
 */
export function pickMembers({ pool, k, idx, remainingTeams, plan }) {
  const inPool = new Set(pool);
  const forcedHere = Object.keys(plan.forced).filter((id) => plan.forced[id] === idx && inPool.has(id));
  const forcedAny = new Set(Object.keys(plan.forced));
  const pair = plan.pair && plan.pair.every((id) => inPool.has(id)) ? plan.pair : null;
  const rest = pool.filter((id) => !forcedAny.has(id) && !(pair && pair.includes(id)));

  const chosen = [...forcedHere];
  const room = k - chosen.length;
  if (pair && room >= 2 && (remainingTeams <= 1 || randInt(remainingTeams) === 0)) chosen.push(...pair);
  chosen.push(...shuffle(rest).slice(0, Math.max(0, k - chosen.length)));
  return shuffle(chosen);
}
