import { AssistantCoach, CoachingRole, CoachingStaffOffer, CoachingTreeEntry, League, Team } from './types';
import { clamp, nextId, randInt, randomName } from './players';

export const COACHING_ROLES: CoachingRole[] = ['OC', 'DC', 'QB', 'RB', 'WR', 'OL', 'DL', 'LB', 'DB'];

export const COACHING_ROLE_LABELS: Record<CoachingRole, string> = {
  OC: 'Offensive Coordinator',
  DC: 'Defensive Coordinator',
  QB: 'Quarterbacks Coach',
  RB: 'Running Backs Coach',
  WR: 'Wide Receivers Coach',
  OL: 'Offensive Line Coach',
  DL: 'Defensive Line Coach',
  LB: 'Linebackers Coach',
  DB: 'Defensive Backs Coach',
};

export function createAssistantCoach(
  role: CoachingRole,
  teamAbbr: string | null,
  mentorCoachName: string,
  prestige: number,
  usedNames?: Set<string>,
): AssistantCoach {
  const prestigeBoost = Math.round((prestige - 50) / 12);
  const base = randInt(49, 76) + prestigeBoost;
  const offense = clamp(base + randInt(-10, 14), 35, 96);
  const defense = clamp(base + randInt(-10, 14), 35, 96);
  const development = clamp(base + randInt(-8, 16), 35, 97);
  const recruiting = clamp(base + randInt(-12, 15), 35, 97);
  const roleSkill = role === 'OC' ? offense : role === 'DC' ? defense : development;

  return {
    id: nextId('staff'),
    name: randomName(usedNames),
    role,
    teamAbbr,
    age: randInt(30, 61),
    overall: clamp(Math.round((roleSkill * 2 + development + recruiting) / 4), 40, 96),
    offense,
    defense,
    development,
    recruiting,
    potential: clamp(randInt(55, 92) + Math.round((prestige - 50) / 20), 45, 99),
    experience: randInt(1, 24),
    yearsAtSchool: 0,
    contractYear: 0,
    contractLength: randInt(2, 4),
    loyalty: randInt(50, 88),
    mentorCoachName,
    coachingTreeRoot: mentorCoachName,
    previousTeams: [],
    headCoachWins: 0,
    headCoachLosses: 0,
  };
}

export function createInitialCoachingStaff(
  team: Pick<Team, 'abbr' | 'teamPrestige' | 'coach'>,
  usedNames?: Set<string>,
): Partial<Record<CoachingRole, AssistantCoach>> {
  const staff: Partial<Record<CoachingRole, AssistantCoach>> = {};
  for (const role of COACHING_ROLES) {
    staff[role] = createAssistantCoach(role, team.abbr, team.coach.name, team.teamPrestige, usedNames);
  }
  return staff;
}

export function createCoachingStaffFreeAgents(
  count: number,
  usedNames?: Set<string>,
): AssistantCoach[] {
  return Array.from({ length: count }, (_, i) => {
    const role = COACHING_ROLES[i % COACHING_ROLES.length];
    const coach = createAssistantCoach(role, null, 'Independent Coaching Tree', 48, usedNames);
    coach.experience = randInt(0, 28);
    coach.loyalty = randInt(35, 75);
    coach.contractLength = 3;
    return coach;
  });
}

export function getStaffRating(team: Team, role: CoachingRole, rating: 'offense' | 'defense' | 'development' | 'recruiting'): number {
  return team.coachingStaff?.[role]?.[rating] ?? 70;
}

export function getPositionCoachRating(team: Team, position: string): number {
  const role: CoachingRole | undefined =
    position === 'QB' ? 'QB' :
    position === 'RB' ? 'RB' :
    position === 'WR' || position === 'TE' ? 'WR' :
    position === 'OL' ? 'OL' :
    position === 'DL' ? 'DL' :
    position === 'LB' ? 'LB' :
    position === 'CB' || position === 'S' ? 'DB' : undefined;
  return role ? getStaffRating(team, role, 'development') : 70;
}

export function ensureCoachingStaff(league: League, forceCreateFreeAgents = false): void {
  const usedNames = new Set<string>();
  for (const team of Object.values(league.teams)) {
    usedNames.add(team.coach.name);
    team.roster?.forEach((player) => usedNames.add(player.name));
    const staff = team.coachingStaff || {};
    for (const role of COACHING_ROLES) {
      const current = staff[role];
      if (current) {
        usedNames.add(current.name);
        current.teamAbbr = team.abbr;
        current.role = role;
      } else {
        staff[role] = createAssistantCoach(role, team.abbr, team.coach.name, team.teamPrestige, usedNames);
      }
    }
    team.coachingStaff = staff;
  }

  if (!Array.isArray(league.coachingStaffFreeAgents) || forceCreateFreeAgents) {
    league.coachingStaffFreeAgents = createCoachingStaffFreeAgents(36, usedNames);
  }
  if (!Array.isArray(league.coachingStaffOffers)) league.coachingStaffOffers = [];
  if (!Array.isArray(league.coachingTree)) league.coachingTree = [];
  if (!Array.isArray(league.coachingStaffNews)) league.coachingStaffNews = [];
}

export function hireAssistantCoach(league: League, role: CoachingRole, coachId: string): { ok: boolean; message: string } {
  const team = league.teams[league.userTeamAbbr];
  const idx = league.coachingStaffFreeAgents.findIndex((coach) => coach.id === coachId && coach.role === role);
  if (idx < 0) return { ok: false, message: 'That coach is no longer available.' };
  const candidate = league.coachingStaffFreeAgents[idx];
  const current = team.coachingStaff?.[role];
  if (current) {
    current.teamAbbr = null;
    current.contractYear = 0;
    current.loyalty = clamp(current.loyalty - 8, 20, 99);
    league.coachingStaffFreeAgents.push(current);
  }
  league.coachingStaffFreeAgents.splice(idx, 1);
  candidate.teamAbbr = team.abbr;
  candidate.yearsAtSchool = 0;
  candidate.contractYear = 0;
  candidate.contractLength = randInt(2, 4);
  candidate.mentorCoachName = team.coach.name;
  candidate.coachingTreeRoot = candidate.coachingTreeRoot || team.coach.name;
  candidate.previousTeams = candidate.previousTeams || [];
  team.coachingStaff = team.coachingStaff || {};
  team.coachingStaff[role] = candidate;
  league.coachingStaffNews.unshift(`${league.year}: ${team.name} hired ${candidate.name} as ${COACHING_ROLE_LABELS[role]}.`);
  return { ok: true, message: `${candidate.name} hired as ${COACHING_ROLE_LABELS[role]}.` };
}

export function resolveCoachingStaffOffer(league: League, offerId: string, accept: boolean): { ok: boolean; message: string } {
  const offerIndex = league.coachingStaffOffers.findIndex((offer) => offer.id === offerId);
  if (offerIndex < 0) return { ok: false, message: 'This offer is no longer available.' };
  const offer = league.coachingStaffOffers[offerIndex];
  const source = league.teams[offer.fromTeamAbbr];
  const target = league.teams[offer.targetTeamAbbr];
  const coach = source?.coachingStaff?.[offer.role];
  league.coachingStaffOffers.splice(offerIndex, 1);
  if (!source || !target || !coach || coach.id !== offer.coachId) {
    return { ok: false, message: 'The coaching staff has changed since this offer was made.' };
  }

  if (!accept) {
    coach.loyalty = clamp(coach.loyalty + 8, 20, 99);
    coach.contractYear = 0;
    league.coachingStaffNews.unshift(`${league.year}: ${coach.name} turned down an offer from ${target.name} and will remain at ${source.name}.`);
    return { ok: true, message: `${coach.name} declined the offer and will stay.` };
  }

  const targetCurrent = target.coachingStaff?.[offer.role];
  if (targetCurrent) {
    targetCurrent.teamAbbr = null;
    targetCurrent.contractYear = 0;
    league.coachingStaffFreeAgents.push(targetCurrent);
  }
  source.coachingStaff[offer.role] = undefined;
  coach.previousTeams = [...(coach.previousTeams || []), source.abbr];
  coach.teamAbbr = target.abbr;
  coach.yearsAtSchool = 0;
  coach.contractYear = 0;
  coach.contractLength = offer.contractLength;
  coach.loyalty = clamp(coach.loyalty + 4, 20, 99);
  target.coachingStaff = target.coachingStaff || {};
  target.coachingStaff[offer.role] = coach;
  league.coachingStaffNews.unshift(`${league.year}: ${coach.name} left ${source.name} to join ${target.name} as ${COACHING_ROLE_LABELS[offer.role]}.`);
  return { ok: true, message: `${coach.name} accepted the offer from ${target.name}.` };
}

export function makeCoachingTreeEntry(
  coach: AssistantCoach,
  fromTeam: Team,
  toTeam: Team,
  year: number,
): CoachingTreeEntry {
  return {
    id: nextId('tree'),
    coachId: coach.id,
    coachName: coach.name,
    formerRole: coach.role,
    formerTeamAbbr: fromTeam.abbr,
    formerTeamName: fromTeam.name,
    headCoachTeamAbbr: toTeam.abbr,
    headCoachTeamName: toTeam.name,
    mentorCoachName: coach.mentorCoachName,
    coachingTreeRoot: coach.coachingTreeRoot || coach.mentorCoachName,
    year,
    headCoachWins: coach.headCoachWins || 0,
    headCoachLosses: coach.headCoachLosses || 0,
  };
}

export function getBestPromotionCandidate(team: Team): AssistantCoach | undefined {
  const candidates = [team.coachingStaff?.OC, team.coachingStaff?.DC].filter(Boolean) as AssistantCoach[];
  return candidates.sort((a, b) => b.overall - a.overall)[0];
}

export function makeStaffPoachingOffers(league: League): void {
  league.coachingStaffOffers = [];
  const userTeam = league.teams[league.userTeamAbbr];
  if (!userTeam?.coachingStaff) return;

  for (const role of COACHING_ROLES) {
    const coach = userTeam.coachingStaff[role];
    if (!coach) continue;
    const demand = coach.overall >= 88 ? 0.72 : coach.overall >= 82 ? 0.48 : coach.overall >= 76 ? 0.22 : 0.06;
    if (Math.random() > demand) continue;
    const targets = Object.values(league.teams)
      .filter((team) => team.abbr !== userTeam.abbr)
      .filter((team) => (team.coachingStaff?.[role]?.overall ?? 0) < coach.overall + 8)
      .filter((team) => team.teamPrestige >= userTeam.teamPrestige - 5)
      .sort((a, b) => b.teamPrestige - a.teamPrestige);
    const target = targets[0] || Object.values(league.teams).find((team) => team.abbr !== userTeam.abbr);
    if (!target) continue;
    const offer: CoachingStaffOffer = {
      id: nextId('offer'),
      coachId: coach.id,
      coachName: coach.name,
      role,
      fromTeamAbbr: userTeam.abbr,
      fromTeamName: userTeam.name,
      targetTeamAbbr: target.abbr,
      targetTeamName: target.name,
      overall: coach.overall,
      contractLength: randInt(2, 4),
    };
    league.coachingStaffOffers.push(offer);
  }
}

export function advanceCoachingStaffSeason(league: League): void {
  const usedNames = new Set<string>();
  Object.values(league.teams).forEach((team) => {
    usedNames.add(team.coach.name);
    COACHING_ROLES.forEach((role) => {
      const coach = team.coachingStaff?.[role];
      if (!coach) return;
      coach.age += 1;
      coach.experience += 1;
      coach.yearsAtSchool += 1;
      coach.contractYear += 1;
      coach.overall = clamp(Math.round(coach.overall + (coach.potential - coach.overall) * 0.05 + randInt(-1, 1)), 35, 98);
      coach.development = clamp(Math.round(coach.development + (coach.potential - coach.development) * 0.04 + randInt(-1, 1)), 35, 99);
      coach.offense = clamp(coach.offense + randInt(-1, 1), 35, 99);
      coach.defense = clamp(coach.defense + randInt(-1, 1), 35, 99);
      coach.recruiting = clamp(coach.recruiting + randInt(-1, 1), 35, 99);
      usedNames.add(coach.name);
    });
  });

  makeStaffPoachingOffers(league);

  // CPU schools periodically make staff changes; the user's staff moves only after the user accepts an offer.
  const userAbbr = league.userTeamAbbr;
  for (const team of Object.values(league.teams)) {
    if (team.abbr === userAbbr || !team.coachingStaff) continue;
    for (const role of COACHING_ROLES) {
      const coach = team.coachingStaff[role];
      if (!coach) continue;
      const leaving = coach.contractYear >= coach.contractLength && Math.random() < 0.24;
      if (!leaving) continue;
      coach.teamAbbr = null;
      league.coachingStaffFreeAgents.push(coach);
      const replacement = createAssistantCoach(role, team.abbr, team.coach.name, team.teamPrestige, usedNames);
      team.coachingStaff[role] = replacement;
      league.coachingStaffNews.unshift(`${league.year}: ${team.name} made a change at ${COACHING_ROLE_LABELS[role]}.`);
    }
  }

  // Replenish the available coaching market after staff movement.
  while (league.coachingStaffFreeAgents.length < 36) {
    const role = COACHING_ROLES[league.coachingStaffFreeAgents.length % COACHING_ROLES.length];
    league.coachingStaffFreeAgents.push(createAssistantCoach(role, null, 'Independent Coaching Tree', 48, usedNames));
  }
}
