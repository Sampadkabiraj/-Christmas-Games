import { randInt, shuffle } from './random.js';

/**
 * Special group (Akash, Priya, Ankita) always ends up in the same team where possible.
 *   none of them leads   → all of them together in one random team (any team with room)
 *   one of them leads    → the others join that leader's team
 *   two of them lead     → the one left joins one of those two teams, picked fairly
 *   all of them lead     → fully random
 * Names missing from the roster are ignored, so the rule still works with two of them.
 *
 * `leaders` is the list of leader ids in team order (index = team number).
 * Returns { free: ids still to place, homes: team indices they may go to (empty = any team) }.
 */
export function makePlan(leaders, groupIds) {
  const ids = groupIds.filter(Boolean);
  const homes = ids.map((id) => leaders.indexOf(id)).filter((t) => t >= 0);
  const free = ids.filter((id) => !leaders.includes(id));
  return { free: ids.length >= 2 ? free : [], homes };
}

/**
 * How many of the teams still to be revealed will have at least `g` places, when the
 * `pool` players are shared out one reveal at a time (each reveal takes ceil(pool / teams left)).
 */
function teamsWithRoom(pool, teams, g) {
  let p = pool;
  let n = 0;
  for (let r = teams; r >= 1; r -= 1) {
    const k = Math.ceil(p / r);
    if (k >= g) n += 1;
    p -= k;
  }
  return n;
}

/**
 * Randomly choose `k` members from `pool` for team `idx`, honouring the plan.
 * `openTeams` = indices of teams not revealed yet (this one included).
 * The group lands in each eligible team with equal chance, so selection stays fair.
 */
export function pickMembers({ pool, k, idx, openTeams, plan }) {
  const inPool = new Set(pool);
  const free = plan.free.filter((id) => inPool.has(id));
  const rest = pool.filter((id) => !free.includes(id));
  let takeGroup = false;

  if (free.length) {
    if (plan.homes.length) {
      // Group leader(s): the others go to one of their teams. Decide fairly, one reveal at a time.
      const homesLeft = plan.homes.filter((t) => openTeams.includes(t));
      if (homesLeft.includes(idx)) takeGroup = homesLeft.length <= 1 || randInt(homesLeft.length) === 0;
      else if (!homesLeft.length) takeGroup = openTeams.length <= 1 || randInt(openTeams.length) === 0; // safety
    } else {
      // Nobody from the group leads: they travel together to one team that has room for all of them.
      const eligible = teamsWithRoom(pool.length, openTeams.length, free.length);
      if (eligible === 0) takeGroup = openTeams.length <= 1 || randInt(openTeams.length) === 0; // teams too small: keep as many together as fit
      else if (k >= free.length) takeGroup = eligible <= 1 || randInt(eligible) === 0;
    }
  }

  const chosen = takeGroup ? shuffle(free).slice(0, k) : [];
  chosen.push(...shuffle(rest).slice(0, Math.max(0, k - chosen.length)));
  // Never leave a place empty: if the others ran out, top up from the group.
  if (chosen.length < k) chosen.push(...free.filter((id) => !chosen.includes(id)).slice(0, k - chosen.length));
  return shuffle(chosen);
}
