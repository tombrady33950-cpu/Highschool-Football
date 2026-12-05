import { DEFENSE_PLAYBOOKS, OFFENSE_PLAYBOOKS } from './data';
import { getStaffRating } from './coachingStaff';
import { clamp, getPlayerAtPos, getPlayersAtPos, randInt } from './players';
import { Game, GamePlayerStatLine, League, Player, Position, Team } from './types';

export function getCompositeOLPass(team: Team): number {
  let sum = 0;
  for (let i = 0; i < 5; i++) {
    const ol = getPlayerAtPos(team, 'OL', i);
    sum += (ol.attr1 * 2 + ol.attr3 * 2 + ol.attr4) / 5;
  }
  const sub = (getPlayerAtPos(team, 'OL', 5).ratOvr + getPlayerAtPos(team, 'OL', 6).ratOvr) / 2;
  return (9 * (sum / 5) + sub + 3 * team.coach.ratOff) / 13;
}

export function getCompositeOLRush(team: Team): number {
  let sum = 0;
  for (let i = 0; i < 5; i++) {
    const ol = getPlayerAtPos(team, 'OL', i);
    sum += (ol.attr1 * 2 + ol.attr2 * 2 + ol.attr4) / 5;
  }
  const te0 = getPlayerAtPos(team, 'TE', 0).attr3;
  const te1 = getPlayerAtPos(team, 'TE', 1).attr3;
  const sub = (2 * getPlayerAtPos(team, 'OL', 5).ratOvr + 2 * getPlayerAtPos(team, 'OL', 6).ratOvr + te1) / 5;
  return (9 * (sum / 5) + 2 * te0 + 3 * team.coach.ratOff + sub) / 15;
}

export function getCompositeDLPass(team: Team): number {
  let sum = 0;
  for (let i = 0; i < 4; i++) {
    const dl = getPlayerAtPos(team, 'DL', i);
    sum += (dl.attr1 + dl.attr3) / 2;
  }
  const sub = (getPlayerAtPos(team, 'DL', 4).ratOvr + getPlayerAtPos(team, 'DL', 5).ratOvr) / 2;
  return (5 * (sum / 4) + 2 * team.coach.ratDef + sub * 2) / 8;
}

export function getCompositeDLRush(team: Team): number {
  let dlSum = 0;
  for (let i = 0; i < 4; i++) {
    const dl = getPlayerAtPos(team, 'DL', i);
    dlSum += (dl.attr1 + dl.attr2) / 2;
  }
  let lbSum = 0;
  for (let i = 0; i < 3; i++) {
    lbSum += getPlayerAtPos(team, 'LB', i).attr2;
  }
  const sSum = (getPlayerAtPos(team, 'S', 0).attr4 + getPlayerAtPos(team, 'S', 1).attr4) / 2;
  const sub =
    (2 * getPlayerAtPos(team, 'DL', 4).ratOvr +
      2 * getPlayerAtPos(team, 'DL', 5).ratOvr +
      getPlayerAtPos(team, 'LB', 3).attr2 +
      getPlayerAtPos(team, 'S', 2).attr4) /
    6;
  return (4 * (dlSum / 4) + 2 * (lbSum / 3) + 2 * sSum + 2 * team.coach.ratDef + sub) / 11;
}

export function getPassProf(team: Team): number {
  const wr0 = getPlayerAtPos(team, 'WR', 0).ratOvr;
  const wr1 = getPlayerAtPos(team, 'WR', 1).ratOvr;
  const wr2 = getPlayerAtPos(team, 'WR', 2).ratOvr;
  const te0 = getPlayerAtPos(team, 'TE', 0).attr1;
  const avgWR = (wr0 + wr1 + wr2 + te0) / 4;
  const avgSubs =
    (2 * getPlayerAtPos(team, 'WR', 3).attr1 +
      getPlayerAtPos(team, 'TE', 1).attr1 +
      getPlayerAtPos(team, 'RB', 0).attr4 +
      getPlayerAtPos(team, 'RB', 1).attr4 +
      getPlayerAtPos(team, 'RB', 2).attr4) /
    6;
  return (2 * getCompositeOLPass(team) + getPlayerAtPos(team, 'QB', 0).ratOvr * 5 + avgWR * 4 + team.coach.ratOff * 2 + avgSubs) / 14 + (getStaffRating(team, 'OC', 'offense') - 70) * 0.035;
}

export function getRushProf(team: Team): number {
  const avgRB = (getPlayerAtPos(team, 'RB', 0).ratOvr + getPlayerAtPos(team, 'RB', 1).ratOvr) / 2;
  const qbSpd = getPlayerAtPos(team, 'QB', 0).attr4;
  const subRB = getPlayerAtPos(team, 'RB', 2).ratOvr;
  return (3 * getCompositeOLRush(team) + 4 * avgRB + qbSpd + 2 * team.coach.ratOff + subRB) / 11 + (getStaffRating(team, 'OC', 'offense') - 70) * 0.035;
}

export function getPassDef(team: Team): number {
  const avgCB = (getPlayerAtPos(team, 'CB', 0).ratOvr + getPlayerAtPos(team, 'CB', 1).ratOvr + getPlayerAtPos(team, 'CB', 2).ratOvr) / 3;
  const avgLB = (getPlayerAtPos(team, 'LB', 0).attr1 + getPlayerAtPos(team, 'LB', 1).attr1 + getPlayerAtPos(team, 'LB', 2).attr1) / 3;
  const avgS = (getPlayerAtPos(team, 'S', 0).attr1 + getPlayerAtPos(team, 'S', 1).attr1) / 2;
  const def = (3 * avgCB + avgLB + avgS) / 5;
  const avgSub = (getPlayerAtPos(team, 'LB', 3).attr1 + getPlayerAtPos(team, 'CB', 3).ratOvr * 2 + getPlayerAtPos(team, 'S', 2).attr1) / 4;
  return (def * 4 + getPlayerAtPos(team, 'S', 0).ratOvr + getCompositeDLPass(team) * 2 + 2 * team.coach.ratDef + avgSub) / 10 + (getStaffRating(team, 'DC', 'defense') - 70) * 0.035;
}

export function getRushDef(team: Team): number {
  return getCompositeDLRush(team) + (getStaffRating(team, 'DC', 'defense') - 70) * 0.035;
}

export function updateTeamTalentRatings(team: Team): void {
  team.teamOffTalent = Math.round(((getPassProf(team) + getRushProf(team)) / 2) * 10) / 10;
  team.teamDefTalent = Math.round(((getPassDef(team) + getRushDef(team)) / 2) * 10) / 10;
  if (team.roster.length > 0) {
    const chem =
      team.roster.reduce((acc, p) => acc + p.personality + p.ratFootIQ, 0) / (2 * team.roster.length);
    team.teamChemistry = Math.round(chem * 10) / 10;
  }
}

function formatClock(sec: number): string {
  const s = Math.max(0, sec % 900);
  const mins = Math.floor(s / 60);
  const rem = s % 60;
  return `${mins}:${rem < 10 ? '0' : ''}${rem}`;
}

function getQuarter(sec: number): number {
  if (sec > 2700) return 1;
  if (sec > 1800) return 2;
  if (sec > 900) return 3;
  return 4;
}

function ensureBoxLine(map: Map<string, GamePlayerStatLine>, p: Player): GamePlayerStatLine {
  let line = map.get(p.id);
  if (!line) {
    line = { playerId: p.id, name: p.name, position: p.position };
    map.set(p.id, line);
  }
  return line;
}

function pickDefenderForTackle(def: Team, playType: 'TFL' | 'SHORT_RUN' | 'LONG_RUN' | 'PASS'): Player {
  const r = Math.random();
  if (playType === 'TFL') {
    if (r < 0.56) return getPlayerAtPos(def, 'DL', randInt(0, 3));
    if (r < 0.92) return getPlayerAtPos(def, 'LB', randInt(0, 2));
    return getPlayerAtPos(def, 'S', randInt(0, 1));
  }
  if (playType === 'SHORT_RUN') {
    if (r < 0.24) return getPlayerAtPos(def, 'DL', randInt(0, 3));
    if (r < 0.76) return getPlayerAtPos(def, 'LB', randInt(0, 2));
    if (r < 0.94) return getPlayerAtPos(def, 'S', randInt(0, 1));
    return getPlayerAtPos(def, 'CB', randInt(0, 2));
  }
  if (playType === 'LONG_RUN') {
    if (r < 0.08) return getPlayerAtPos(def, 'DL', randInt(0, 3));
    if (r < 0.34) return getPlayerAtPos(def, 'LB', randInt(0, 2));
    if (r < 0.72) return getPlayerAtPos(def, 'S', randInt(0, 1));
    return getPlayerAtPos(def, 'CB', randInt(0, 2));
  }
  // PASS
  if (r < 0.06) return getPlayerAtPos(def, 'DL', randInt(0, 3));
  if (r < 0.32) return getPlayerAtPos(def, 'LB', randInt(0, 2));
  if (r < 0.68) return getPlayerAtPos(def, 'CB', randInt(0, 2));
  return getPlayerAtPos(def, 'S', randInt(0, 1));
}

function pickReturner(team: Team): Player {
  const candidates = [
    getPlayerAtPos(team, 'WR', 1),
    getPlayerAtPos(team, 'WR', 2),
    getPlayerAtPos(team, 'RB', 1),
    getPlayerAtPos(team, 'CB', 1),
  ];
  candidates.sort((a, b) => b.attr2 - a.attr2);
  return candidates[0];
}

function getSpecialTeamsCoverage(team: Team): number {
  const lb = getPlayerAtPos(team, 'LB', 2);
  const cb = getPlayerAtPos(team, 'CB', 2);
  const s = getPlayerAtPos(team, 'S', 1);
  return (lb.attr3 + lb.attr4 + cb.attr2 + cb.attr3 + s.attr2 + s.attr3) / 6;
}

export function simulateGame(game: Game, league: League): void {
  if (game.hasPlayed) return;
  const home = league.teams[game.homeAbbr];
  const away = league.teams[game.awayAbbr];

  if (!home || !away || game.gameName === 'BYE WEEK') {
    game.hasPlayed = true;
    return;
  }

  game.homePollRankAtGame = home.rankTeamPollScore;
  game.awayPollRankAtGame = away.rankTeamPollScore;

  // Determine playbooks (with tactical HC counter adjustments)
  let hOffId = home.playbookOffNum;
  let hDefId = home.playbookDefNum;
  let aOffId = away.playbookOffNum;
  let aDefId = away.playbookDefNum;

  const tacticalThreshold = 83;
  if (!home.userControlled && home.coach.ratDef > tacticalThreshold && Math.random() < 0.35) {
    if (aOffId === 3) hDefId = 4;
    else if (aOffId === 1 || aOffId === 4) hDefId = 1;
  }
  if (!away.userControlled && away.coach.ratDef > tacticalThreshold && Math.random() < 0.35) {
    if (hOffId === 3) aDefId = 4;
    else if (hOffId === 1 || hOffId === 4) aDefId = 1;
  }

  const hOff = OFFENSE_PLAYBOOKS[hOffId] || OFFENSE_PLAYBOOKS[0];
  const hDef = DEFENSE_PLAYBOOKS[hDefId] || DEFENSE_PLAYBOOKS[0];
  const aOff = OFFENSE_PLAYBOOKS[aOffId] || OFFENSE_PLAYBOOKS[0];
  const aDef = DEFENSE_PLAYBOOKS[aDefId] || DEFENSE_PLAYBOOKS[0];

  const isNeutral =
    game.gameName.includes('Bowl') ||
    game.gameName.includes('Semi-Final') ||
    game.gameName.includes('National Championship') ||
    game.gameName.includes('Championship');

  const homeBoxMap = new Map<string, GamePlayerStatLine>();
  const awayBoxMap = new Map<string, GamePlayerStatLine>();

  const logs: string[] = [];
  logs.push(
    `#${away.rankTeamPollScore} ${away.abbr} (${away.wins}-${away.losses}) @ #${home.rankTeamPollScore} ${home.abbr} (${home.wins}-${home.losses}) — ${game.gameName}`
  );
  logs.push(`${away.abbr}: ${aOff.name} / ${aDef.name} | ${home.abbr}: ${hOff.name} / ${hDef.name}`);
  logs.push('-- 1st QUARTER --');

  const homeReceivedOpening = Math.random() < 0.5;
  // Subtle per-game tempo & defensive intensity variance (allows both 13-10 slugfests and 48-45 shootouts)
  const paceMod = randInt(-3, 4); // seconds delta per running-clock play
  const gameBigPlayMod = (Math.random() - 0.5) * 0.025;
  let gameTime = 3600;
  let possHome = homeReceivedOpening;
  let yardLine = 25; // 0..100 from offense's own goal line
  let down = 1;
  let yardsNeed = 10;
  let lastQ = 1;
  let otIsBottomTurn = false;

  const homeQ = [0, 0, 0, 0, 0];
  const awayQ = [0, 0, 0, 0, 0];
  let homeScore = 0;
  let awayScore = 0;
  let homePassYards = 0;
  let awayPassYards = 0;
  let homeRushYards = 0;
  let awayRushYards = 0;
  let homeTOs = 0;
  let awayTOs = 0;

  const addPoints = (isHome: boolean, pts: number, qIdx: number) => {
    const idx = clamp(qIdx, 0, 4);
    if (isHome) {
      homeScore += pts;
      homeQ[idx] += pts;
    } else {
      awayScore += pts;
      awayQ[idx] += pts;
    }
  };

  const logPlay = (text: string, isScoring = false) => {
    if (league.fullGameLog || isScoring) {
      logs.push(text);
    }
  };

  const getScoreDiff = (isHome: boolean) => (isHome ? homeScore - awayScore : awayScore - homeScore);

  const attemptPAT = (
    off: Team,
    def: Team,
    offBox: Map<string, GamePlayerStatLine>,
    isHome: boolean,
    qIdx: number,
    otMode: boolean,
    forceTwoPoint: boolean
  ): string => {
    const scoreDiffAfterTD = getScoreDiff(isHome); // includes the 6 pts just added
    if (otMode && otIsBottomTurn && scoreDiffAfterTD > 0) {
      return 'Walk-off TD!';
    }
    const goForTwo =
      forceTwoPoint ||
      (!otMode &&
        gameTime < 480 &&
        (scoreDiffAfterTD === -2 || scoreDiffAfterTD === -5 || scoreDiffAfterTD === -8 || scoreDiffAfterTD === -11 || scoreDiffAfterTD === 1));

    if (goForTwo) {
      const qb = getPlayerAtPos(off, 'QB', 0);
      const wr = getPlayerAtPos(off, 'WR', 0);
      const rb = getPlayerAtPos(off, 'RB', 0);
      const passChoice = Math.random() < 0.58;
      if (passChoice) {
        const cb = getPlayerAtPos(def, 'CB', 0);
        const convProb = clamp(
          0.46 + (qb.attr2 - cb.attr1) * 0.004 + (wr.attr1 - 70) * 0.002,
          0.28,
          0.66
        );
        if (Math.random() < convProb) {
          addPoints(isHome, 2, qIdx);
          return `2pt pass to ${wr.name} GOOD`;
        }
        return `2pt pass to ${wr.name} NO GOOD`;
      } else {
        const olRush = getCompositeOLRush(off);
        const dlRush = getCompositeDLRush(def);
        const convProb = clamp(
          0.48 + (olRush - dlRush) * 0.004 + (rb.attr1 - 70) * 0.003,
          0.30,
          0.68
        );
        if (Math.random() < convProb) {
          addPoints(isHome, 2, qIdx);
          return `2pt rush by ${rb.name} GOOD`;
        }
        return `2pt rush by ${rb.name} STOPPED`;
      }
    }

    const k = getPlayerAtPos(off, 'K', 0);
    k.seasonStats.xpAtt += 1;
    const xpGood = Math.random() < clamp(0.965 + (k.attr2 - 70) * 0.0014, 0.91, 0.995);
    if (xpGood) {
      k.seasonStats.xpMade += 1;
      addPoints(isHome, 1, qIdx);
      return 'XP good';
    }
    return 'XP missed';
  };

  const doKickoff = (kickingHome: boolean, isSafetyKick = false) => {
    if (gameTime <= 0) return;
    const kickingTeam = kickingHome ? home : away;
    const receivingTeam = kickingHome ? away : home;
    const kickingScoreDiff = getScoreDiff(kickingHome);

    // Late-game onside kick check when trailing in Q4
    const tryOnside =
      !isSafetyKick &&
      gameTime < 180 &&
      ((kickingScoreDiff < 0 && kickingScoreDiff >= -8) || (gameTime < 105 && kickingScoreDiff < -8 && kickingScoreDiff >= -16));

    if (tryOnside) {
      const k = getPlayerAtPos(kickingTeam, 'K', 0);
      const recoverProb = clamp(0.11 + (k.attr2 - 70) * 0.0015, 0.08, 0.18);
      gameTime = Math.max(0, gameTime - randInt(4, 7));
      if (Math.random() < recoverProb) {
        possHome = kickingHome;
        yardLine = randInt(44, 49);
        down = 1;
        yardsNeed = 10;
        logPlay(`[${formatClock(gameTime)}] ONSIDE KICK RECOVERED by ${kickingTeam.abbr} at the ${yardLine}!`, true);
        return;
      }
      possHome = !kickingHome;
      yardLine = randInt(52, 58);
      down = 1;
      yardsNeed = 10;
      logPlay(`[${formatClock(gameTime)}] ${kickingTeam.abbr} onside kick fails; ${receivingTeam.abbr} takes over at the ${100 - yardLine}.`, false);
      return;
    }

    const k = getPlayerAtPos(kickingTeam, 'K', 0);
    const returner = pickReturner(receivingTeam);
    const stCov = getSpecialTeamsCoverage(kickingTeam);
    const startFrom = isSafetyKick ? 80 : 65; // distance from receiving endzone
    const kickDist = clamp(Math.round(57 + (k.attr1 - 70) * 0.22 + randInt(-6, 7)), 45, 72);
    const catchSpot = startFrom - kickDist; // <= 0 means deep into endzone

    possHome = !kickingHome;
    down = 1;
    yardsNeed = 10;

    if (catchSpot <= -2 && Math.random() < 0.78) {
      // Touchback
      yardLine = 25;
      gameTime = Math.max(0, gameTime - 2);
      return;
    }

    const retStart = clamp(catchSpot, 0, 22);
    const speedEdge = returner.attr2 - stCov;
    const retTDProb = clamp(0.002 + speedEdge * 0.00008, 0.0008, 0.005);
    const recvBox = possHome ? homeBoxMap : awayBoxMap;

    returner.seasonStats.kickRets += 1;
    gameTime = Math.max(0, gameTime - randInt(5, 8));

    if (Math.random() < retTDProb) {
      const retYds = 100 - retStart;
      returner.seasonStats.kickRetYards += retYds;
      returner.seasonStats.kickRetTDs += 1;
      const qIdx = getQuarter(Math.max(1, gameTime)) - 1;
      addPoints(possHome, 6, qIdx);
      const patMsg = attemptPAT(receivingTeam, kickingTeam, recvBox, possHome, qIdx, false, false);
      logPlay(
        `[${formatClock(gameTime)}] KICKOFF RETURN TD ${receivingTeam.abbr}! ${returner.name} takes it ${retYds} yds (${patMsg}). [${away.abbr} ${awayScore} - ${home.abbr} ${homeScore}]`,
        true
      );
      doKickoff(possHome);
      return;
    }

    const retYds = clamp(Math.round(18 + speedEdge * 0.16 + randInt(-5, 11)), 10, 48);
    returner.seasonStats.kickRetYards += retYds;
    yardLine = clamp(retStart + retYds, 14, 48);
    logPlay(`[${formatClock(gameTime)}] ${receivingTeam.abbr} ${returner.name} returns kickoff ${retYds} yds to the ${yardLine}.`, false);
  };

  const advanceClockAndQuarter = (seconds: number, otMode: boolean): boolean => {
    if (otMode) return false;
    const prevTime = gameTime;
    gameTime = Math.max(0, gameTime - seconds);

    // Check halftime boundary cleanly (Q2 -> Q3)
    if (prevTime > 1800 && gameTime <= 1800) {
      gameTime = 1800;
      lastQ = 3;
      logs.push(`-- HALFTIME (${away.abbr} ${awayScore} - ${home.abbr} ${homeScore}) --`);
      logs.push(`-- 3rd QUARTER --`);
      // Whoever kicked off to start the game receives the 2nd-half kickoff
      doKickoff(homeReceivedOpening);
      return true; // drive ended by halftime
    }

    const newQ = getQuarter(Math.max(1, gameTime));
    if (newQ > lastQ) {
      lastQ = newQ;
      logs.push(`-- ${newQ === 2 ? '2nd' : newQ === 3 ? '3rd' : '4th'} QUARTER (${away.abbr} ${awayScore} - ${home.abbr} ${homeScore}) --`);
    }
    return false;
  };

  const runSinglePlay = (otMode: boolean, otQuarter = 4, otOpponentScoreDiff = 0): 'CONTINUE' | 'POSS_END' | 'TD' => {
    const q = otMode ? 5 : getQuarter(Math.max(1, gameTime));
    const qIdx = otMode ? otQuarter : q - 1;
    const off = possHome ? home : away;
    const def = possHome ? away : home;
    const offPB = possHome ? hOff : aOff;
    const defPB = possHome ? aDef : hDef;
    const offBox = possHome ? homeBoxMap : awayBoxMap;
    const defBox = possHome ? awayBoxMap : homeBoxMap;

    const scoreDiff = getScoreDiff(possHome); // positive = offense leads
    const hfBonus = isNeutral ? 0 : possHome ? 2.5 : -0.5;
    const coachAdv = clamp(
      Math.round((off.coach.ratOff - def.coach.ratDef) / 5) + Math.round((off.teamChemistry - def.teamChemistry) / 6),
      -4,
      4
    );

    const hurryUp =
      !otMode &&
      ((gameTime <= 150) || (q === 2 && gameTime <= 1935 && scoreDiff <= 0) || (q === 4 && gameTime <= 270 && scoreDiff < 0));
    const chewClock = !otMode && q === 4 && gameTime <= 270 && scoreDiff > 0;
    const isGarbageTime = !otMode && ((q === 4 && scoreDiff >= 24) || (gameTime <= 360 && scoreDiff >= 18));
    const depthOffset = isGarbageTime ? 1 : 0;

    // Victory formation kneel-down when leading late with < 1:05 left in Q4
    if (!otMode && q === 4 && gameTime <= 65 && scoreDiff > 0 && down <= 3 && yardLine > 5) {
      const qb = getPlayerAtPos(off, 'QB', depthOffset);
      qb.seasonStats.rushAtt += 1;
      qb.seasonStats.rushYards -= 1;
      const qbLine = ensureBoxLine(offBox, qb);
      qbLine.rushAtt = (qbLine.rushAtt || 0) + 1;
      qbLine.rushYards = (qbLine.rushYards || 0) + -1;
      if (possHome) homeRushYards -= 1;
      else awayRushYards -= 1;
      yardLine -= 1;
      down += 1;
      logPlay(`[${formatClock(gameTime)}] ${qb.name} takes a knee for -1 yd.`, false);
      advanceClockAndQuarter(Math.min(gameTime, randInt(36, 40)), otMode);
      return 'CONTINUE';
    }

    // 4th down decision
    if (down === 4) {
      const distToGoal = 100 - yardLine;
      const fgDist = distToGoal + 17;
      const k = getPlayerAtPos(off, 'K', 0);
      const maxFgDist = clamp(45 + Math.round((k.attr1 - 60) * 0.25), 42, 55);
      const mustScoreTDLate =
        (!otMode && q === 4 && gameTime <= 300 && scoreDiff < -3) ||
        (!otMode && q === 4 && gameTime <= 45 && scoreDiff < 0 && fgDist > maxFgDist) ||
        (otMode && otOpponentScoreDiff >= 6); // bottom OT must match TD if top scored TD

      // Long FGs (46+ yds) in college often give way to going for it on 4th & short or punting
      const wantLongFG =
        fgDist <= 45 ||
        (fgDist <= maxFgDist && (yardsNeed >= 4 || (q === 4 && gameTime <= 120 && scoreDiff <= 0 && scoreDiff >= -3) || Math.random() < 0.55));
      const canKickFG = fgDist <= maxFgDist && wantLongFG && !mustScoreTDLate;
      const goForItInstead =
        mustScoreTDLate ||
        (otMode && otOpponentScoreDiff >= 6) ||
        (!canKickFG && yardLine >= 53 && yardsNeed <= 3) ||
        (!canKickFG && yardLine >= 44 && yardsNeed === 1) ||
        (canKickFG && distToGoal <= 2 && yardsNeed <= 1 && Math.random() < 0.35 && !otMode && scoreDiff <= 0);

      if (canKickFG && !goForItInstead) {
        const baseMake = 0.965 - Math.max(0, fgDist - 22) * 0.013;
        const skillAdj = ((k.attr2 * 0.65 + k.attr1 * 0.35) - 70) * 0.0045;
        const clutchAdj = !otMode && gameTime < 120 && Math.abs(scoreDiff) <= 3 ? (k.attr4 - 72) * 0.002 : 0;
        const makeChance = clamp(baseMake + skillAdj + clutchAdj, 0.24, 0.97);

        k.seasonStats.fgAtt += 1;
        const kLine = ensureBoxLine(offBox, k);
        kLine.fgAtt = (kLine.fgAtt || 0) + 1;

        const made = Math.random() < makeChance;
        if (made) {
          k.seasonStats.fgMade += 1;
          kLine.fgMade = (kLine.fgMade || 0) + 1;
          addPoints(possHome, 3, qIdx);
          logPlay(
            `[${formatClock(gameTime)}] ${off.abbr} K ${k.name} hits ${fgDist}-yd FG! (${away.abbr} ${awayScore} - ${home.abbr} ${homeScore})`,
            true
          );
          if (!otMode) {
            const halfEnded = advanceClockAndQuarter(randInt(5, 7), otMode);
            if (!halfEnded) doKickoff(possHome);
          }
          return 'POSS_END';
        }

        logPlay(`[${formatClock(gameTime)}] ${off.abbr} K ${k.name} misses ${fgDist}-yd FG.`, false);
        if (!otMode) {
          const halfEnded = advanceClockAndQuarter(randInt(5, 7), otMode);
          if (!halfEnded) {
            possHome = !possHome;
            yardLine = Math.max(20, 100 - Math.max(1, yardLine - 7));
            down = 1;
            yardsNeed = 10;
          }
        }
        return 'POSS_END';
      }

      if (!goForItInstead) {
        // Punt
        const returner = pickReturner(def);
        const stCov = getSpecialTeamsCoverage(off);
        const puntDist = clamp(Math.round(42 + (k.attr1 - 70) * 0.22 + randInt(-6, 9)), 30, 60);
        const landing = yardLine + puntDist;
        let newSpot: number;

        if (landing >= 100) {
          // Touchback
          newSpot = 20;
          logPlay(`[${formatClock(gameTime)}] ${off.abbr} punts ${puntDist} yds into the end zone (touchback).`, false);
        } else {
          const oppYard = 100 - landing;
          if (oppYard <= 12 && Math.random() < 0.65) {
            // Downed / fair catch inside the 12
            newSpot = Math.max(2, oppYard);
            logPlay(`[${formatClock(gameTime)}] ${off.abbr} punts ${puntDist} yds, downed at the ${newSpot}.`, false);
          } else {
            returner.seasonStats.puntRets += 1;
            const speedEdge = returner.attr2 - stCov;
            const retTDProb = clamp(0.0018 + speedEdge * 0.00007, 0.0006, 0.0045);
            if (Math.random() < retTDProb) {
              const retYds = landing;
              returner.seasonStats.puntRetYards += retYds;
              returner.seasonStats.puntRetTDs += 1;
              const halfEnded = advanceClockAndQuarter(randInt(10, 14), otMode);
              if (!halfEnded) {
                possHome = !possHome;
                addPoints(possHome, 6, qIdx);
                const patMsg = attemptPAT(def, off, defBox, possHome, qIdx, otMode, false);
                logPlay(
                  `[${formatClock(gameTime)}] PUNT RETURN TD ${def.abbr}! ${returner.name} takes it ${retYds} yds (${patMsg}). [${away.abbr} ${awayScore} - ${home.abbr} ${homeScore}]`,
                  true
                );
                doKickoff(possHome);
              }
              return 'TD';
            }
            const retYds = clamp(Math.round(7 + speedEdge * 0.14 + randInt(-3, 9)), 0, 26);
            returner.seasonStats.puntRetYards += retYds;
            newSpot = clamp(oppYard + retYds, 5, 85);
            logPlay(`[${formatClock(gameTime)}] ${off.abbr} punts ${puntDist} yds; ${returner.name} returns ${retYds} yds to the ${newSpot}.`, false);
          }
        }

        const halfEnded = advanceClockAndQuarter(randInt(9, 13), otMode);
        if (!halfEnded) {
          possHome = !possHome;
          yardLine = newSpot;
          down = 1;
          yardsNeed = 10;
        }
        return 'CONTINUE';
      }
      // Else fall through to Go For It
    }

    // Play calling: balance playbook identity, matchup, down/distance, and clock situation
    const passEdge = (getPassProf(off) - getPassDef(def)) / 120;
    const rushEdge = (getRushProf(off) - getRushDef(def)) / 120;
    // Calibrated base pass rate by playbook (Spread ~55%, West Coast ~52%, RPO ~49%, Pro ~45%, Read-Option ~40%, Smash Mouth ~37%)
    let passRatio = 0.44 + (offPB.passPref - offPB.runPref) * 0.05 + (passEdge - rushEdge) * 0.25;

    // Down & distance adjustments
    if (down === 3 && yardsNeed >= 7) passRatio += 0.30;
    else if (down === 3 && yardsNeed >= 4) passRatio += 0.15;
    else if (down === 3 && yardsNeed <= 2) passRatio -= 0.18;
    else if (down === 2 && yardsNeed >= 8) passRatio += 0.09;
    else if (down === 1 && yardLine >= 95) passRatio -= 0.14;
    else if (down === 4 && yardsNeed <= 2) passRatio -= 0.16;
    else if (down === 4 && yardsNeed >= 4) passRatio += 0.25;

    // Late-game clock situation
    if (hurryUp && scoreDiff <= 0) passRatio += 0.24;
    else if (chewClock) passRatio -= 0.26;

    const isPass = Math.random() < clamp(passRatio, 0.16, 0.88);

    const qb = getPlayerAtPos(off, 'QB', depthOffset);
    const olPass = getCompositeOLPass(off) + offPB.passProtection * 2 + hfBonus + coachAdv;
    const olRush = getCompositeOLRush(off) + offPB.runProtection * 2 + hfBonus + coachAdv;
    const dlPass = getCompositeDLPass(def) + defPB.passRush * 2;
    const dlRush = getCompositeDLRush(def) + defPB.runStop * 2;
    const inRedZone = yardLine >= 80;

    if (isPass) {
      // Check pass rush pressure -> sack or QB scramble
      const sackProb = clamp(0.053 + (dlPass - olPass) * 0.0018 - (qb.attr3 - 70) * 0.0008, 0.02, 0.13);
      if (Math.random() < sackProb) {
        const escapeProb = clamp(0.14 + (qb.attr3 + qb.attr4 - 140) * 0.004, 0.07, 0.38);
        if (Math.random() < escapeProb) {
          // QB scrambles out of pressure
          const scrambleGain = clamp(
            Math.round(randInt(-1, 10) + (qb.attr4 - 70) * 0.12 + (Math.random() < 0.15 ? randInt(6, 16) : 0)),
            -2,
            100 - yardLine
          );
          qb.seasonStats.rushAtt += 1;
          qb.seasonStats.rushYards += scrambleGain;
          const qbLine = ensureBoxLine(offBox, qb);
          qbLine.rushAtt = (qbLine.rushAtt || 0) + 1;
          qbLine.rushYards = (qbLine.rushYards || 0) + scrambleGain;
          if (possHome) homeRushYards += scrambleGain;
          else awayRushYards += scrambleGain;

          yardLine += scrambleGain;
          yardsNeed -= scrambleGain;

          if (yardLine >= 100) {
            qb.seasonStats.rushTD += 1;
            qbLine.rushTD = (qbLine.rushTD || 0) + 1;
            addPoints(possHome, 6, qIdx);
            const patMsg = attemptPAT(off, def, offBox, possHome, qIdx, otMode, otMode && otQuarter >= 5);
            logPlay(
              `[${formatClock(gameTime)}] TOUCHDOWN ${off.abbr}! ${qb.name} scrambles ${scrambleGain} yds (${patMsg}). [${away.abbr} ${awayScore} - ${home.abbr} ${homeScore}]`,
              true
            );
            const halfEnded = advanceClockAndQuarter(randInt(6, 10), otMode);
            if (!otMode && !halfEnded) doKickoff(possHome);
            return 'TD';
          }

          const tackler = pickDefenderForTackle(def, scrambleGain <= 2 ? 'TFL' : scrambleGain >= 10 ? 'LONG_RUN' : 'SHORT_RUN');
          tackler.seasonStats.tackles += 1;
          const tl = ensureBoxLine(defBox, tackler);
          tl.tackles = (tl.tackles || 0) + 1;

          if (yardsNeed <= 0) {
            down = 1;
            yardsNeed = Math.min(10, 100 - yardLine);
            logPlay(`[${formatClock(gameTime)}] ${qb.name} scrambles for ${scrambleGain} yds (1st down at ${yardLine}).`, false);
          } else {
            down += 1;
            logPlay(`[${formatClock(gameTime)}] ${qb.name} scrambles for ${scrambleGain} yds.`, false);
          }
          advanceClockAndQuarter(hurryUp ? randInt(10, 16) : chewClock ? randInt(34, 41) : clamp(randInt(26, 36) + paceMod, 18, 42), otMode);
        } else {
          // Sacked!
          const loss = randInt(4, 9);
          qb.seasonStats.sacked += 1;
          qb.seasonStats.rushAtt += 1;
          qb.seasonStats.rushYards -= loss;
          const qbLine = ensureBoxLine(offBox, qb);
          qbLine.rushAtt = (qbLine.rushAtt || 0) + 1;
          qbLine.rushYards = (qbLine.rushYards || 0) - loss;

          const sacker = getPlayerAtPos(def, Math.random() < 0.74 ? 'DL' : 'LB', randInt(0, 2));
          sacker.seasonStats.sacks += 1;
          sacker.seasonStats.tackles += 1;
          const defL = ensureBoxLine(defBox, sacker);
          defL.sacks = (defL.sacks || 0) + 1;
          defL.tackles = (defL.tackles || 0) + 1;

          const actualLoss = Math.min(loss, yardLine);
          yardLine -= actualLoss;
          yardsNeed += actualLoss;
          if (possHome) homeRushYards -= actualLoss;
          else awayRushYards -= actualLoss;

          if (!otMode && yardLine <= 0) {
            addPoints(!possHome, 2, qIdx);
            logPlay(
              `[${formatClock(gameTime)}] SAFETY! ${sacker.name} sacks ${qb.name} in the end zone! [${away.abbr} ${awayScore} - ${home.abbr} ${homeScore}]`,
              true
            );
            const halfEnded = advanceClockAndQuarter(randInt(5, 8), otMode);
            if (!halfEnded) doKickoff(possHome, true);
            return 'POSS_END';
          }

          down += 1;
          logPlay(`[${formatClock(gameTime)}] SACK! ${sacker.name} drops ${qb.name} for -${actualLoss} yds.`, false);
          advanceClockAndQuarter(hurryUp ? randInt(13, 20) : chewClock ? randInt(35, 41) : clamp(randInt(27, 37) + paceMod, 20, 42), otMode);
        }
      } else {
        // Pass attempt
        const wrChoice = Math.random();
        const teBonus = offPB.passUsage >= 2 ? 0.05 : 0;
        const target: Player =
          wrChoice < 0.34
            ? getPlayerAtPos(off, 'WR', depthOffset)
            : wrChoice < 0.61
              ? getPlayerAtPos(off, 'WR', 1 + depthOffset)
              : wrChoice < 0.78 - teBonus
                ? getPlayerAtPos(off, 'WR', 2)
                : wrChoice < 0.90
                  ? getPlayerAtPos(off, 'TE', depthOffset)
                  : getPlayerAtPos(off, 'RB', depthOffset);

        const covDefender: Player =
          target.position === 'TE'
            ? getPlayerAtPos(def, 'LB', randInt(0, 2))
            : target.position === 'RB'
              ? getPlayerAtPos(def, 'LB', randInt(0, 1))
              : Math.random() < 0.72
                ? getPlayerAtPos(def, 'CB', randInt(0, 2))
                : getPlayerAtPos(def, 'S', randInt(0, 1));

        qb.seasonStats.passAtt += 1;
        target.seasonStats.targets += 1;
        const qbLine = ensureBoxLine(offBox, qb);
        qbLine.passAtt = (qbLine.passAtt || 0) + 1;

        const intProb = clamp(
          0.023 +
            (covDefender.attr1 - qb.attr2) * 0.0008 -
            (qb.ratFootIQ - 70) * 0.00025 +
            (offPB.passPotential - defPB.passCoverage) * 0.0025 +
            (inRedZone ? 0.005 : 0),
          0.007,
          0.062
        );
        const compProb = clamp(
          0.618 +
            (qb.attr2 - covDefender.attr1) * 0.0046 +
            (target.attr1 - 70) * 0.003 +
            (olPass - dlPass) * 0.0018 +
            (offPB.passPref - 1) * 0.012 -
            defPB.passCoverage * 0.014 +
            hfBonus * 0.006 +
            gameBigPlayMod -
            (inRedZone ? 0.045 : 0),
          0.38,
          0.81
        );

        if (Math.random() < intProb) {
          qb.seasonStats.passInt += 1;
          qbLine.passInt = (qbLine.passInt || 0) + 1;
          const picker = Math.random() < 0.45 ? getPlayerAtPos(def, 'S', randInt(0, 1)) : covDefender;
          picker.seasonStats.interceptions += 1;
          picker.seasonStats.defended += 1;
          const dl = ensureBoxLine(defBox, picker);
          dl.interceptions = (dl.interceptions || 0) + 1;

          if (possHome) homeTOs += 1;
          else awayTOs += 1;
          logPlay(`[${formatClock(gameTime)}] INTERCEPTED! ${qb.name} picked off by ${picker.name}!`, false);
          const halfEnded = advanceClockAndQuarter(randInt(6, 10), otMode);
          if (!otMode && !halfEnded) {
            possHome = !possHome;
            const pickReturn = randInt(0, 16);
            yardLine = clamp(100 - (yardLine + randInt(4, 18)) + pickReturn, 10, 90);
            down = 1;
            yardsNeed = 10;
          }
          return 'POSS_END';
        } else if (Math.random() < compProb) {
          const bombProb = clamp(
            0.08 + (offPB.passPotential - defPB.passCoverage) * 0.016 + (target.attr2 - covDefender.attr2) * 0.0018 - (inRedZone ? 0.045 : 0),
            0.03,
            0.16
          );
          const tier = Math.random();
          let rawGain: number;
          if (tier < bombProb) {
            rawGain = randInt(28, 66);
          } else if (tier < bombProb + 0.24) {
            rawGain = randInt(14, 27);
          } else if (tier < bombProb + 0.72) {
            rawGain = randInt(6, 13);
          } else {
            rawGain = randInt(0, 5);
          }

          const matchupMod = Math.round((qb.attr1 - covDefender.attr1) * 0.07 + (offPB.passPotential - defPB.passCoverage) * 0.8);
          const gain = clamp(rawGain + matchupMod, yardLine >= 90 ? 1 : -1, 100 - yardLine);

          qb.seasonStats.passComp += 1;
          qb.seasonStats.passYards += gain;
          qbLine.passComp = (qbLine.passComp || 0) + 1;
          qbLine.passYards = (qbLine.passYards || 0) + gain;

          target.seasonStats.receptions += 1;
          target.seasonStats.recYards += gain;
          const wrLine = ensureBoxLine(offBox, target);
          wrLine.receptions = (wrLine.receptions || 0) + 1;
          wrLine.recYards = (wrLine.recYards || 0) + gain;

          if (possHome) homePassYards += gain;
          else awayPassYards += gain;

          yardLine += gain;
          yardsNeed -= gain;

          if (yardLine >= 100) {
            qb.seasonStats.passTD += 1;
            target.seasonStats.recTD += 1;
            qbLine.passTD = (qbLine.passTD || 0) + 1;
            wrLine.recTD = (wrLine.recTD || 0) + 1;
            addPoints(possHome, 6, qIdx);
            const patMsg = attemptPAT(off, def, offBox, possHome, qIdx, otMode, otMode && otQuarter >= 5);
            logPlay(
              `[${formatClock(gameTime)}] TOUCHDOWN ${off.abbr}! ${qb.name} ${gain}-yd pass to ${target.name} (${patMsg}). [${away.abbr} ${awayScore} - ${home.abbr} ${homeScore}]`,
              true
            );
            const halfEnded = advanceClockAndQuarter(randInt(5, 9), otMode);
            if (!otMode && !halfEnded) doKickoff(possHome);
            return 'TD';
          }

          const tackler = pickDefenderForTackle(def, 'PASS');
          tackler.seasonStats.tackles += 1;
          const tl = ensureBoxLine(defBox, tackler);
          tl.tackles = (tl.tackles || 0) + 1;

          // Rare fumble after catch (~0.7%)
          if (Math.random() < 0.007) {
            target.seasonStats.fumbles += 1;
            tackler.seasonStats.fumblesRec += 1;
            if (possHome) homeTOs += 1;
            else awayTOs += 1;
            logPlay(`[${formatClock(gameTime)}] FUMBLE! ${target.name} loses the ball after a ${gain}-yd catch, recovered by ${def.abbr} ${tackler.name}!`, false);
            const halfEnded = advanceClockAndQuarter(randInt(6, 10), otMode);
            if (!otMode && !halfEnded) {
              possHome = !possHome;
              yardLine = clamp(100 - yardLine, 8, 92);
              down = 1;
              yardsNeed = 10;
            }
            return 'POSS_END';
          }

          if (yardsNeed <= 0) {
            down = 1;
            yardsNeed = Math.min(10, 100 - yardLine);
            logPlay(`[${formatClock(gameTime)}] ${qb.name} to ${target.name} for ${gain} yds (1st down at ${yardLine}).`, false);
          } else {
            down += 1;
            logPlay(`[${formatClock(gameTime)}] ${qb.name} to ${target.name} for ${gain} yds.`, false);
          }
          advanceClockAndQuarter(hurryUp ? randInt(9, 16) : chewClock ? randInt(33, 40) : clamp(randInt(25, 35) + paceMod, 18, 41), otMode);
        } else {
          const dropProb = clamp((88 - target.attr1) * 0.0028, 0.02, 0.08);
          if (Math.random() < dropProb) {
            target.seasonStats.drops += 1;
            logPlay(`[${formatClock(gameTime)}] ${target.name} drops the pass from ${qb.name}.`, false);
          } else {
            covDefender.seasonStats.defended += 1;
            logPlay(`[${formatClock(gameTime)}] Incomplete pass from ${qb.name} intended for ${target.name}.`, false);
          }
          down += 1;
          advanceClockAndQuarter(randInt(6, 10), otMode);
        }
      }
    } else {
      // Rush play with realistic RB1/RB2/RB3 & mobile-QB rotation
      const qbRunProb = offPB.id === 4 ? 0.24 : offPB.id === 5 ? 0.16 : qb.attr4 >= 82 ? 0.09 : 0.03;
      let rusher: Player;
      if (Math.random() < qbRunProb) {
        rusher = qb;
      } else {
        const rbRoll = Math.random();
        const rbIdx = rbRoll < 0.56 ? 0 : rbRoll < 0.87 ? 1 : 2;
        rusher = getPlayerAtPos(off, 'RB', Math.min(2, rbIdx + depthOffset));
      }

      const fumbleProb = 0.011;
      if (Math.random() < fumbleProb) {
        rusher.seasonStats.rushAtt += 1;
        rusher.seasonStats.fumbles += 1;
        const rLine = ensureBoxLine(offBox, rusher);
        rLine.rushAtt = (rLine.rushAtt || 0) + 1;
        const recoverer = pickDefenderForTackle(def, 'SHORT_RUN');
        recoverer.seasonStats.fumblesRec += 1;
        recoverer.seasonStats.tackles += 1;
        const tl = ensureBoxLine(defBox, recoverer);
        tl.tackles = (tl.tackles || 0) + 1;
        if (possHome) homeTOs += 1;
        else awayTOs += 1;
        logPlay(`[${formatClock(gameTime)}] FUMBLE! ${rusher.name} coughs it up, recovered by ${def.abbr} ${recoverer.name}!`, false);
        const halfEnded = advanceClockAndQuarter(randInt(6, 10), otMode);
        if (!otMode && !halfEnded) {
          possHome = !possHome;
          yardLine = clamp(100 - yardLine, 8, 92);
          down = 1;
          yardsNeed = 10;
        }
        return 'POSS_END';
      }

      const bigRunChance = clamp(
        0.05 + (offPB.runPotential - defPB.runCoverage) * 0.014 + (rusher.attr2 - 72) * 0.0018 + (olRush - dlRush) * 0.0014 + gameBigPlayMod - (inRedZone ? 0.02 : 0),
        0.015,
        0.13
      );
      let rawGain: number;
      if (Math.random() < bigRunChance) {
        rawGain = Math.random() < 0.16 ? randInt(32, 74) : randInt(13, 31);
      } else {
        const rTier = Math.random();
        if (rTier < 0.20) rawGain = randInt(-3, 0);
        else if (rTier < 0.62) rawGain = randInt(1, 4);
        else if (rTier < 0.90) rawGain = randInt(4, 8);
        else rawGain = randInt(8, 13);
      }
      const rushMod = Math.round((olRush - dlRush) * 0.13 + (rusher.attr1 - 70) * 0.07);
      const gain = clamp(rawGain + rushMod, -Math.min(4, yardLine), 100 - yardLine);

      rusher.seasonStats.rushAtt += 1;
      rusher.seasonStats.rushYards += gain;
      const rLine = ensureBoxLine(offBox, rusher);
      rLine.rushAtt = (rLine.rushAtt || 0) + 1;
      rLine.rushYards = (rLine.rushYards || 0) + gain;

      if (possHome) homeRushYards += gain;
      else awayRushYards += gain;

      yardLine += gain;
      yardsNeed -= gain;

      if (!otMode && yardLine <= 0) {
        addPoints(!possHome, 2, qIdx);
        const tackler = pickDefenderForTackle(def, 'TFL');
        tackler.seasonStats.tackles += 1;
        const tl = ensureBoxLine(defBox, tackler);
        tl.tackles = (tl.tackles || 0) + 1;
        logPlay(
          `[${formatClock(gameTime)}] SAFETY! ${rusher.name} tackled in the end zone by ${tackler.name}! [${away.abbr} ${awayScore} - ${home.abbr} ${homeScore}]`,
          true
        );
        const halfEnded = advanceClockAndQuarter(randInt(5, 8), otMode);
        if (!halfEnded) doKickoff(possHome, true);
        return 'POSS_END';
      }

      if (yardLine >= 100) {
        rusher.seasonStats.rushTD += 1;
        rLine.rushTD = (rLine.rushTD || 0) + 1;
        addPoints(possHome, 6, qIdx);
        const patMsg = attemptPAT(off, def, offBox, possHome, qIdx, otMode, otMode && otQuarter >= 5);
        logPlay(
          `[${formatClock(gameTime)}] TOUCHDOWN ${off.abbr}! ${rusher.name} ${gain}-yd rush (${patMsg}). [${away.abbr} ${awayScore} - ${home.abbr} ${homeScore}]`,
          true
        );
        const halfEnded = advanceClockAndQuarter(randInt(5, 9), otMode);
        if (!otMode && !halfEnded) doKickoff(possHome);
        return 'TD';
      }

      const tackler = pickDefenderForTackle(def, gain <= 0 ? 'TFL' : gain >= 10 ? 'LONG_RUN' : 'SHORT_RUN');
      tackler.seasonStats.tackles += 1;
      const tl = ensureBoxLine(defBox, tackler);
      tl.tackles = (tl.tackles || 0) + 1;

      if (yardsNeed <= 0) {
        down = 1;
        yardsNeed = Math.min(10, 100 - yardLine);
        logPlay(`[${formatClock(gameTime)}] ${rusher.name} rushes for ${gain} yds (1st down at ${yardLine}).`, false);
      } else {
        down += 1;
        logPlay(`[${formatClock(gameTime)}] ${rusher.name} rushes for ${gain} yds.`, false);
      }
      advanceClockAndQuarter(hurryUp ? randInt(11, 18) : chewClock ? randInt(35, 42) : clamp(randInt(28, 39) + paceMod, 20, 43), otMode);
    }

    if (down > 4) {
      logPlay(`[${formatClock(gameTime)}] TURNOVER ON DOWNS! ${def.abbr} takes over.`, false);
      if (!otMode) {
        possHome = !possHome;
        yardLine = clamp(100 - yardLine, 5, 95);
        down = 1;
        yardsNeed = 10;
      }
      return 'POSS_END';
    }

    return 'CONTINUE';
  };

  // Opening kickoff
  doKickoff(!homeReceivedOpening);

  let safetyLoop = 0;
  while (gameTime > 0 && safetyLoop < 260) {
    safetyLoop++;
    runSinglePlay(false);
  }

  // College Overtime (25-yd line drives in OT1-OT2, alternating 2pt shootouts in 3OT+)
  let numOT = 0;
  while (homeScore === awayScore && numOT < 8) {
    numOT++;
    logs.push(`-- OVERTIME #${numOT} --`);
    const firstIsHome = numOT % 2 === 1 ? false : true;
    const order = [firstIsHome, !firstIsHome];

    if (numOT >= 3) {
      // College 3OT+ alternating 2-point conversion plays
      for (let turn = 0; turn < 2; turn++) {
        otIsBottomTurn = turn === 1;
        const isHome = order[turn];
        const off = isHome ? home : away;
        const def = isHome ? away : home;
        const qb = getPlayerAtPos(off, 'QB', 0);
        const wr = getPlayerAtPos(off, 'WR', 0);
        const rb = getPlayerAtPos(off, 'RB', 0);
        const cb = getPlayerAtPos(def, 'CB', 0);
        const olRush = getCompositeOLRush(off);
        const dlRush = getCompositeDLRush(def);
        const passTwo = Math.random() < 0.56;
        const prob = passTwo
          ? clamp(0.45 + (qb.attr2 - cb.attr1) * 0.004, 0.28, 0.65)
          : clamp(0.47 + (olRush - dlRush) * 0.004 + (rb.attr1 - 70) * 0.003, 0.30, 0.66);
        if (Math.random() < prob) {
          addPoints(isHome, 2, 4);
          logPlay(
            `[OT${numOT}] ${off.abbr} ${passTwo ? `${qb.name} pass to ${wr.name}` : `${rb.name} rush`} 2-PT CONVERSION GOOD! (${away.abbr} ${awayScore} - ${home.abbr} ${homeScore})`,
            true
          );
        } else {
          logPlay(
            `[OT${numOT}] ${off.abbr} 2-PT CONVERSION FAILS.`,
            true
          );
        }
      }
      otIsBottomTurn = false;
      continue;
    }

    let topOTPoints = 0;
    for (let turn = 0; turn < 2; turn++) {
      otIsBottomTurn = turn === 1;
      const isHome = order[turn];
      const beforeScore = isHome ? homeScore : awayScore;
      possHome = isHome;
      yardLine = 75;
      down = 1;
      yardsNeed = 10;
      let otGuard = 0;
      const oppScoredDiff = turn === 1 ? topOTPoints : 0;
      while (otGuard < 20) {
        otGuard++;
        const res = runSinglePlay(true, numOT >= 2 ? 5 : 4, oppScoredDiff);
        if (res === 'TD' || res === 'POSS_END') break;
      }
      const afterScore = isHome ? homeScore : awayScore;
      if (turn === 0) {
        topOTPoints = afterScore - beforeScore;
      }
    }
    otIsBottomTurn = false;
  }
  if (homeScore === awayScore) {
    addPoints(true, 2, 4);
  }

  logs.push(`FINAL: ${away.abbr} ${awayScore} - ${home.abbr} ${homeScore}`);

  // Update game object
  game.hasPlayed = true;
  game.homeScore = homeScore;
  game.awayScore = awayScore;
  game.homeQScore = homeQ;
  game.awayQScore = awayQ;
  game.numOT = numOT;
  game.homePassYards = homePassYards;
  game.awayPassYards = awayPassYards;
  game.homeRushYards = homeRushYards;
  game.awayRushYards = awayRushYards;
  game.homeYards = homePassYards + homeRushYards;
  game.awayYards = awayPassYards + awayRushYards;
  game.homeTOs = homeTOs;
  game.awayTOs = awayTOs;
  game.gameEventLog = logs.join('\n');
  game.homeBox = Array.from(homeBoxMap.values());
  game.awayBox = Array.from(awayBoxMap.values());

  // Update team & player records
  const homeWon = homeScore > awayScore;
  if (homeWon) {
    home.wins += 1;
    away.losses += 1;
    home.winStreakCount += 1;
    if (home.winStreakCount === 1) home.winStreakStartYear = league.year;
    away.winStreakCount = 0;
    home.coach.teamWins += 1;
    away.coach.teamLosses += 1;
    if (home.winStreakCount > league.longestWinStreak.count) {
      league.longestWinStreak = { teamAbbr: home.abbr, count: home.winStreakCount, year: league.year };
    }
  } else {
    away.wins += 1;
    home.losses += 1;
    away.winStreakCount += 1;
    if (away.winStreakCount === 1) away.winStreakStartYear = league.year;
    home.winStreakCount = 0;
    away.coach.teamWins += 1;
    home.coach.teamLosses += 1;
    if (away.winStreakCount > league.longestWinStreak.count) {
      league.longestWinStreak = { teamAbbr: away.abbr, count: away.winStreakCount, year: league.year };
    }
  }

  if (game.gameName.startsWith('Conference') || game.gameName === 'Division') {
    if (homeWon) {
      home.confWins += 1;
      away.confLosses += 1;
      if (home.division === away.division) {
        home.divWins += 1;
        away.divLosses += 1;
      }
    } else {
      away.confWins += 1;
      home.confLosses += 1;
      if (home.division === away.division) {
        away.divWins += 1;
        home.divLosses += 1;
      }
    }
  }

  home.teamPoints += homeScore;
  home.teamOppPoints += awayScore;
  home.teamYards += game.homeYards;
  home.teamOppYards += game.awayYards;
  home.teamPassYards += homePassYards;
  home.teamRushYards += homeRushYards;
  home.teamOppPassYards += awayPassYards;
  home.teamOppRushYards += awayRushYards;
  home.teamTODiff += awayTOs - homeTOs;

  away.teamPoints += awayScore;
  away.teamOppPoints += homeScore;
  away.teamYards += game.awayYards;
  away.teamOppYards += game.homeYards;
  away.teamPassYards += awayPassYards;
  away.teamRushYards += awayRushYards;
  away.teamOppPassYards += homePassYards;
  away.teamOppRushYards += homeRushYards;
  away.teamTODiff += homeTOs - awayTOs;

  // Starters played & injury/healing tick
  const markPlayed = (t: Team, won: boolean) => {
    const posCounts: Record<Position, number> = { QB: 1, RB: 2, WR: 3, TE: 1, OL: 5, K: 1, DL: 4, LB: 3, CB: 3, S: 2 };
    for (const pos of Object.keys(posCounts) as Position[]) {
      const active = getPlayersAtPos(t, pos, true);
      const starters = posCounts[pos];
      for (let i = 0; i < active.length; i++) {
        const p = active[i];
        if (i < starters) {
          p.seasonStats.gamesStarted += 1;
          p.seasonStats.gamesPlayed += 1;
          if (won) p.seasonStats.wins += 1;
        } else if (i < starters + 2) {
          p.seasonStats.gamesPlayed += 1;
          if (won) p.seasonStats.wins += 1;
        }
      }
    }

    // Heal existing injuries and roll rare new injuries
    for (const p of t.roster) {
      if (p.isInjured && p.injury) {
        p.injury.duration -= 1;
        if (p.injury.duration <= 0) {
          p.isInjured = false;
          p.injury = null;
        }
      }
      if (p.isSuspended) {
        p.weeksSuspended -= 1;
        if (p.weeksSuspended <= 0) {
          p.isSuspended = false;
          p.weeksSuspended = 0;
        }
      }
    }

    // Small injury chance for active players
    const candidates = t.roster.filter((p) => !p.isRedshirt && !p.isInjured && p.seasonStats.gamesStarted > 0);
    if (candidates.length > 0 && Math.random() < 0.08) {
      const victim = candidates[randInt(0, Math.min(21, candidates.length - 1))];
      const injProb = clamp((100 - victim.ratDur) * 0.008, 0.05, 0.45);
      if (Math.random() < injProb) {
        const bodyParts = ['Knee', 'Thigh', 'Shoulder', 'Wrist', 'Ankle', 'Foot', 'Arm', 'Back'];
        let dur = Math.max(1, Math.round(Math.abs(Math.random() * 4)));
        if (Math.random() < 0.04) dur = 12;
        const desc = bodyParts[randInt(0, bodyParts.length - 1)];
        const medRS = dur > 12 - league.currentWeek && league.currentWeek < 6 && victim.seasonStats.gamesStarted < 4 && !victim.wasRedshirt;
        victim.isInjured = true;
        victim.isMedicalRS = medRS;
        victim.injury = { duration: medRS ? 20 : dur, description: desc, isMedicalRS: medRS };
        if (t.userControlled || victim.ratOvr >= 80) {
          const wk = league.currentWeek;
          league.newsStories[wk] = league.newsStories[wk] || [];
          league.newsStories[wk].push(
            `${medRS ? 'Medical Redshirt' : 'Injury Report'}>${t.name} ${victim.position} ${victim.name} suffered a ${desc} injury (${medRS ? 'Out for Season - Medical Redshirt granted' : `${dur} wk`}).`
          );
        }
      }
    }
  };

  markPlayed(home, homeWon);
  markPlayed(away, !homeWon);
}
