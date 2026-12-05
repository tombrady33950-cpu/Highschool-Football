import { useState } from 'react';
import { HomeScreen } from './components/HomeScreen';
import { MainDashboard } from './components/MainDashboard';
import { RecruitingScreen } from './components/RecruitingScreen';
import { TeamSelectModal } from './components/TeamSelectModal';
import { ConferenceSeed, TeamSeed } from './engine/data';
import { createLeague, selectUserTeam, setPreseasonProjections, setTeamRanks } from './engine/leagueSim';
import { GameMode, League, PrestigeMode } from './engine/types';

export default function App() {
  const [darkTheme, setDarkTheme] = useState(true);
  const [league, setLeague] = useState<League | null>(null);
  const [selectingTeam, setSelectingTeam] = useState(false);
  const [, setTick] = useState(0);

  const forceUpdate = () => setTick((t) => t + 1);

  const handleStartNewGame = (
    prestigeMode: PrestigeMode,
    gameMode: GameMode,
    customUniverse?: { conferences: ConferenceSeed[]; teams: TeamSeed[]; bowlNames: string[] }
  ) => {
    const newLeague = createLeague({ prestigeMode, gameMode, customUniverse });
    setLeague(newLeague);
    setSelectingTeam(true);
  };

  const handleConfirmTeam = (abbr: string, coachName: string) => {
    if (!league) return;
    selectUserTeam(league, abbr, coachName);
    setTeamRanks(league);
    setPreseasonProjections(league);
    setSelectingTeam(false);
    forceUpdate();
  };

  if (!league) {
    return (
      <HomeScreen
        darkTheme={darkTheme}
        onToggleTheme={() => setDarkTheme((d) => !d)}
        onStartNewGame={handleStartNewGame}
        onLoadLeague={(loaded) => {
          setLeague(loaded);
          setSelectingTeam(false);
        }}
      />
    );
  }

  return (
    <>
      {selectingTeam && (
        <TeamSelectModal
          league={league}
          darkTheme={darkTheme}
          onConfirm={handleConfirmTeam}
          onCancel={() => {
            setSelectingTeam(false);
            setLeague(null);
          }}
        />
      )}

      {league.phase === 'RECRUITING' ? (
        <RecruitingScreen
          league={league}
          darkTheme={darkTheme}
          onUpdate={forceUpdate}
          onReturnHome={() => {
            setSelectingTeam(false);
            setLeague(null);
          }}
        />
      ) : (
        <MainDashboard
          league={league}
          darkTheme={darkTheme}
          onUpdate={forceUpdate}
          onReturnHome={() => {
            setSelectingTeam(false);
            setLeague(null);
          }}
        />
      )}
    </>
  );
}
