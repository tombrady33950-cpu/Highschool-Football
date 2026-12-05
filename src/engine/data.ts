import { PlaybookDefenseSpec, PlaybookOffenseSpec } from './types';

export const SAVE_VERSION = 'v1.3.16';

export const STATES: string[] = [
  'AS', 'AZ', 'CA', 'HI', 'ID', 'MT', 'NV', 'OR', 'UT', 'WA',
  'CO', 'KS', 'MO', 'NE', 'NM', 'ND', 'OK', 'SD', 'TX', 'WY',
  'IL', 'IN', 'IA', 'KY', 'MD', 'MI', 'MN', 'OH', 'TN', 'WI',
  'CT', 'DE', 'ME', 'MA', 'NH', 'NJ', 'NY', 'PA', 'RI', 'VT',
  'AL', 'AK', 'FL', 'GA', 'LA', 'MS', 'NC', 'SC', 'VA', 'WV',
];

export const REGIONS = ['West', 'Central', 'Midwest', 'East', 'South'] as const;

export const PRO_TEAMS: string[] = [
  'New England', 'Buffalo', 'New Jersey', 'Miami', 'Pittsburgh', 'Baltimore', 'Cincinnati', 'Cleveland',
  'Jacksonville', 'Indianapolis', 'Houston', 'Tennessee', 'Kansas City', 'Oakland', 'Anaheim', 'Denver',
  'New York', 'Philadelphia', 'Dallas', 'Washington', 'Minnesota', 'Chicago', 'Green Bay', 'Detroit',
  'New Orleans', 'Carolina', 'Tampa Bay', 'Atlanta', 'Seattle', 'Los Angeles', 'San Francisco', 'Arizona',
];

export const FCS_TEAMS: string[] = [
  'Alabama State', 'Albany', 'Cal-Poly', 'Central Arkansas', 'Chattanooga', 'Columbia', 'Dayton', 'Delaware',
  'Eastern Wash', 'Eastern Tenn', 'Spokane', 'Harvard', 'Yale', 'Princeton', 'Grambling', 'Georgetown',
  'Idaho', 'Idaho State', 'James Madison', 'Maine', 'Miss Valley', 'Montana', 'Montana State', 'New Hampshire',
  'North Dakota', 'North Dakota St', 'South Dakota', 'South Dakota St', 'Northern Arizona', 'Northern Colorado',
  'Portland', 'Rhode Island', 'Sacramento', 'Southern', 'Southern TX', 'Western Illinois', 'Youngstown',
];

export const OFFENSE_PLAYBOOKS: PlaybookOffenseSpec[] = [
  {
    id: 0,
    name: 'Pro-Style',
    description: 'Play a normal balanced offense (50/50 pass/run). No strengths or weaknesses.',
    runPref: 1, runProtection: 0, runPotential: 0, runUsage: 1,
    passPref: 1, passProtection: 0, passPotential: 0, passUsage: 1,
  },
  {
    id: 1,
    name: 'Smash Mouth',
    description: 'Conservative run-heavy offense (60/40 rush) with blocking bonuses and clock control.',
    runPref: 2, runProtection: 1, runPotential: -1, runUsage: 1,
    passPref: 1, passProtection: 2, passPotential: 1, passUsage: 0,
  },
  {
    id: 2,
    name: 'West Coast',
    description: 'Passing game dictates the run with short, high-percentage passes and TE involvement.',
    runPref: 2, runProtection: 0, runPotential: 1, runUsage: 0,
    passPref: 3, passProtection: 1, passPotential: -2, passUsage: 2,
  },
  {
    id: 3,
    name: 'Spread',
    description: 'Pass-heavy offense using multiple receivers with big play potential and higher risk.',
    runPref: 1, runProtection: -2, runPotential: 1, runUsage: 0,
    passPref: 2, passProtection: -2, passPotential: 1, passUsage: 1,
  },
  {
    id: 4,
    name: 'Read-Option',
    description: 'QB option-heavy ground attack. Best suited for mobile quarterbacks.',
    runPref: 3, runProtection: -1, runPotential: 1, runUsage: 1,
    passPref: 2, passProtection: -1, passPotential: -1, passUsage: 0,
  },
  {
    id: 5,
    name: 'Run-Pass Option',
    description: 'Passing-oriented version of the Read-Option with RPO reads.',
    runPref: 2, runProtection: -1, runPotential: 1, runUsage: 1,
    passPref: 3, passProtection: -1, passPotential: -1, passUsage: 1,
  },
];

export const DEFENSE_PLAYBOOKS: PlaybookDefenseSpec[] = [
  {
    id: 0,
    name: '4-3 Man',
    description: 'Standard 4-3 man-to-man balanced defense.',
    runPref: 1, runStop: 0, runCoverage: 0, runSpy: 1,
    passPref: 1, passRush: 0, passCoverage: 0, passSpy: 1,
  },
  {
    id: 1,
    name: '4-6 Bear',
    description: 'Focus on stopping the run. Limits rushing yards, but secondary can give up big passes.',
    runPref: 2, runStop: 1, runCoverage: 2, runSpy: 1,
    passPref: 1, passRush: -1, passCoverage: -2, passSpy: 0,
  },
  {
    id: 2,
    name: 'Cover 0',
    description: 'Pure man-to-man blitzing defense with no deep safety help.',
    runPref: 1, runStop: 0, runCoverage: 1, runSpy: 1,
    passPref: 1, passRush: 1, passCoverage: -1, passSpy: 1,
  },
  {
    id: 3,
    name: 'Cover 2',
    description: 'Zone defense with two deep safeties and linebackers rallying to the run.',
    runPref: 2, runStop: -1, runCoverage: 0, runSpy: 1,
    passPref: 3, passRush: 1, passCoverage: 1, passSpy: 0,
  },
  {
    id: 4,
    name: 'Cover 3',
    description: 'Deep zone coverage to stop big plays, softer underneath vs short passes and runs.',
    runPref: 3, runStop: -1, runCoverage: -2, runSpy: 1,
    passPref: 7, passRush: -1, passCoverage: 2, passSpy: 1,
  },
];

export const DEFAULT_BOWLS: string[] = [
  'Rose Bowl', 'Orange Bowl', 'Sugar Bowl', 'Fiesta Bowl', 'Peach Bowl', 'Cotton Bowl',
  'Citrus Bowl', 'Gator Bowl', 'Cactus Bowl', 'Alamo Bowl', 'Holiday Bowl', 'Sun Bowl',
  'Liberty Bowl', 'Independence Bowl', 'Vegas Bowl', 'Military Bowl', 'Aloha Bowl', 'Humanitarian Bowl',
  'Outback Bowl', 'Camping Bowl', 'Potato Bowl', 'Music City Bowl', 'New Orleans Bowl', 'Texas Bowl',
  'New Mexico Bowl', 'Arizona Bowl', 'Frisco Bowl', 'Cure Bowl', 'Camellia Bowl', 'Bahamas Bowl',
  'Birmingham Bowl', 'First Responder Bowl',
];

export interface ConferenceSeed {
  confName: string;
  divisions: [string, string];
}

export interface TeamSeed {
  name: string;
  abbr: string;
  conference: string;
  prestige: number;
  division: string;
  location: number;
  rivalAbbr: string;
}

export const DEFAULT_CONFERENCES: ConferenceSeed[] = [
  { confName: 'ACC', divisions: ['Atlantic', 'Coastal'] },
  { confName: 'Big Ten', divisions: ['East', 'West'] },
  { confName: 'Big 12', divisions: ['North', 'South'] },
  { confName: 'Pac-12', divisions: ['North', 'South'] },
  { confName: 'SEC', divisions: ['East', 'West'] },
  { confName: 'American', divisions: ['East', 'West'] },
  { confName: 'MAC', divisions: ['East', 'West'] },
  { confName: 'Conf USA', divisions: ['East', 'West'] },
  { confName: 'Mt West', divisions: ['Mountain', 'West'] },
  { confName: 'Sun Belt', divisions: ['A', 'B'] },
  { confName: 'Independent', divisions: ['Indy', 'Indy'] },
];

export const DEFAULT_TEAMS: TeamSeed[] = [
  // ACC
  { name: 'Boston College', abbr: 'BC', conference: 'ACC', prestige: 68, division: 'Atlantic', location: 3, rivalAbbr: 'SYR' },
  { name: 'Clemson', abbr: 'CLEM', conference: 'ACC', prestige: 87, division: 'Atlantic', location: 3, rivalAbbr: 'SC' },
  { name: 'Duke', abbr: 'DUKE', conference: 'ACC', prestige: 50, division: 'Coastal', location: 3, rivalAbbr: 'UNC' },
  { name: 'Florida State', abbr: 'FSU', conference: 'ACC', prestige: 60, division: 'Atlantic', location: 3, rivalAbbr: 'MIA' },
  { name: 'Georgia Tech', abbr: 'GT', conference: 'ACC', prestige: 52, division: 'Coastal', location: 3, rivalAbbr: 'UGA' },
  { name: 'Louisville', abbr: 'LOUI', conference: 'ACC', prestige: 62, division: 'Atlantic', location: 4, rivalAbbr: 'UK' },
  { name: 'Miami', abbr: 'MIA', conference: 'ACC', prestige: 72, division: 'Coastal', location: 3, rivalAbbr: 'FSU' },
  { name: 'North Carolina', abbr: 'UNC', conference: 'ACC', prestige: 50, division: 'Coastal', location: 3, rivalAbbr: 'DUKE' },
  { name: 'NC State', abbr: 'NCST', conference: 'ACC', prestige: 65, division: 'Atlantic', location: 3, rivalAbbr: 'WAKE' },
  { name: 'Pittsburgh', abbr: 'PITT', conference: 'ACC', prestige: 64, division: 'Coastal', location: 3, rivalAbbr: 'WVU' },
  { name: 'Syracuse', abbr: 'SYR', conference: 'ACC', prestige: 64, division: 'Atlantic', location: 3, rivalAbbr: 'BC' },
  { name: 'Wake Forest', abbr: 'WAKE', conference: 'ACC', prestige: 50, division: 'Atlantic', location: 3, rivalAbbr: 'NCST' },
  { name: 'Virginia', abbr: 'VIR', conference: 'ACC', prestige: 62, division: 'Coastal', location: 3, rivalAbbr: 'VTEC' },
  { name: 'Virginia Tech', abbr: 'VTEC', conference: 'ACC', prestige: 70, division: 'Coastal', location: 3, rivalAbbr: 'VIR' },

  // Big Ten
  { name: 'Illinois', abbr: 'ILL', conference: 'Big Ten', prestige: 50, division: 'West', location: 2, rivalAbbr: 'NWU' },
  { name: 'Indiana', abbr: 'IND', conference: 'Big Ten', prestige: 50, division: 'East', location: 2, rivalAbbr: 'PUR' },
  { name: 'Iowa', abbr: 'IOW', conference: 'Big Ten', prestige: 67, division: 'West', location: 1, rivalAbbr: 'NEB' },
  { name: 'Maryland', abbr: 'MARY', conference: 'Big Ten', prestige: 53, division: 'East', location: 3, rivalAbbr: 'RUT' },
  { name: 'Michigan', abbr: 'MIC', conference: 'Big Ten', prestige: 80, division: 'East', location: 2, rivalAbbr: 'OSU' },
  { name: 'Michigan State', abbr: 'MSU', conference: 'Big Ten', prestige: 70, division: 'East', location: 2, rivalAbbr: 'PSU' },
  { name: 'Minnesota', abbr: 'MIN', conference: 'Big Ten', prestige: 63, division: 'West', location: 1, rivalAbbr: 'WIS' },
  { name: 'Nebraska', abbr: 'NEB', conference: 'Big Ten', prestige: 65, division: 'West', location: 1, rivalAbbr: 'IOW' },
  { name: 'Northwestern', abbr: 'NWU', conference: 'Big Ten', prestige: 68, division: 'West', location: 2, rivalAbbr: 'ILL' },
  { name: 'Ohio State', abbr: 'OSU', conference: 'Big Ten', prestige: 85, division: 'East', location: 2, rivalAbbr: 'MIC' },
  { name: 'Penn State', abbr: 'PSU', conference: 'Big Ten', prestige: 79, division: 'East', location: 3, rivalAbbr: 'MSU' },
  { name: 'Purdue', abbr: 'PUR', conference: 'Big Ten', prestige: 55, division: 'West', location: 2, rivalAbbr: 'IND' },
  { name: 'Rutgers', abbr: 'RUT', conference: 'Big Ten', prestige: 50, division: 'East', location: 3, rivalAbbr: 'MARY' },
  { name: 'Wisconsin', abbr: 'WIS', conference: 'Big Ten', prestige: 75, division: 'West', location: 2, rivalAbbr: 'MIN' },

  // Big 12
  { name: 'Baylor', abbr: 'BAY', conference: 'Big 12', prestige: 52, division: 'South', location: 1, rivalAbbr: 'TCU' },
  { name: 'Iowa State', abbr: 'ISU', conference: 'Big 12', prestige: 65, division: 'North', location: 1, rivalAbbr: 'KSU' },
  { name: 'Texas Tech', abbr: 'TTEC', conference: 'Big 12', prestige: 53, division: 'South', location: 1, rivalAbbr: 'OKST' },
  { name: 'Kansas', abbr: 'KAN', conference: 'Big 12', prestige: 50, division: 'North', location: 1, rivalAbbr: 'MIZ' },
  { name: 'Kansas State', abbr: 'KSU', conference: 'Big 12', prestige: 58, division: 'North', location: 1, rivalAbbr: 'ISU' },
  { name: 'Oklahoma', abbr: 'OKL', conference: 'Big 12', prestige: 82, division: 'South', location: 1, rivalAbbr: 'TEX' },
  { name: 'Oklahoma State', abbr: 'OKST', conference: 'Big 12', prestige: 71, division: 'South', location: 1, rivalAbbr: 'TTEC' },
  { name: 'Texas', abbr: 'TEX', conference: 'Big 12', prestige: 78, division: 'South', location: 1, rivalAbbr: 'OKL' },
  { name: 'TCU', abbr: 'TCU', conference: 'Big 12', prestige: 70, division: 'North', location: 1, rivalAbbr: 'BAY' },
  { name: 'West Virginia', abbr: 'WVU', conference: 'Big 12', prestige: 74, division: 'North', location: 2, rivalAbbr: 'PITT' },

  // Pac-12
  { name: 'Arizona', abbr: 'ARIZ', conference: 'Pac-12', prestige: 57, division: 'South', location: 0, rivalAbbr: 'ASU' },
  { name: 'Arizona State', abbr: 'ASU', conference: 'Pac-12', prestige: 60, division: 'South', location: 0, rivalAbbr: 'ARIZ' },
  { name: 'California', abbr: 'CAL', conference: 'Pac-12', prestige: 65, division: 'North', location: 0, rivalAbbr: 'STAN' },
  { name: 'Colorado', abbr: 'COL', conference: 'Pac-12', prestige: 55, division: 'South', location: 0, rivalAbbr: 'UTAH' },
  { name: 'Oregon', abbr: 'OREG', conference: 'Pac-12', prestige: 75, division: 'North', location: 0, rivalAbbr: 'ORST' },
  { name: 'Oregon State', abbr: 'ORST', conference: 'Pac-12', prestige: 50, division: 'North', location: 0, rivalAbbr: 'OREG' },
  { name: 'Stanford', abbr: 'STAN', conference: 'Pac-12', prestige: 70, division: 'North', location: 0, rivalAbbr: 'CAL' },
  { name: 'UCLA', abbr: 'UCLA', conference: 'Pac-12', prestige: 57, division: 'South', location: 0, rivalAbbr: 'USC' },
  { name: 'USC', abbr: 'USC', conference: 'Pac-12', prestige: 70, division: 'South', location: 0, rivalAbbr: 'UCLA' },
  { name: 'Washington', abbr: 'WASH', conference: 'Pac-12', prestige: 75, division: 'North', location: 0, rivalAbbr: 'WSU' },
  { name: 'Washington State', abbr: 'WSU', conference: 'Pac-12', prestige: 70, division: 'North', location: 0, rivalAbbr: 'WASH' },
  { name: 'Utah', abbr: 'UTAH', conference: 'Pac-12', prestige: 75, division: 'South', location: 0, rivalAbbr: 'COL' },

  // SEC
  { name: 'Alabama', abbr: 'BAMA', conference: 'SEC', prestige: 90, division: 'West', location: 4, rivalAbbr: 'AUB' },
  { name: 'Arkansas', abbr: 'ARK', conference: 'SEC', prestige: 50, division: 'West', location: 4, rivalAbbr: 'LSU' },
  { name: 'Auburn', abbr: 'AUB', conference: 'SEC', prestige: 75, division: 'West', location: 4, rivalAbbr: 'BAMA' },
  { name: 'Florida', abbr: 'FLOR', conference: 'SEC', prestige: 77, division: 'East', location: 3, rivalAbbr: 'UGA' },
  { name: 'Georgia', abbr: 'UGA', conference: 'SEC', prestige: 85, division: 'East', location: 4, rivalAbbr: 'FLOR' },
  { name: 'Kentucky', abbr: 'UK', conference: 'SEC', prestige: 69, division: 'East', location: 2, rivalAbbr: 'LOUI' },
  { name: 'LSU', abbr: 'LSU', conference: 'SEC', prestige: 80, division: 'West', location: 4, rivalAbbr: 'ARK' },
  { name: 'Missouri', abbr: 'MIZ', conference: 'SEC', prestige: 63, division: 'East', location: 1, rivalAbbr: 'KAN' },
  { name: 'Ole Miss', abbr: 'MISS', conference: 'SEC', prestige: 50, division: 'West', location: 4, rivalAbbr: 'MSST' },
  { name: 'Mississippi State', abbr: 'MSST', conference: 'SEC', prestige: 73, division: 'West', location: 4, rivalAbbr: 'MISS' },
  { name: 'South Carolina', abbr: 'SC', conference: 'SEC', prestige: 65, division: 'East', location: 4, rivalAbbr: 'CLEM' },
  { name: 'Tennessee', abbr: 'TENN', conference: 'SEC', prestige: 65, division: 'East', location: 4, rivalAbbr: 'VAND' },
  { name: 'Texas AM', abbr: 'TXAM', conference: 'SEC', prestige: 70, division: 'West', location: 1, rivalAbbr: 'TEX' },
  { name: 'Vanderbilt', abbr: 'VAND', conference: 'SEC', prestige: 50, division: 'East', location: 4, rivalAbbr: 'TENN' },

  // American
  { name: 'Central Florida', abbr: 'UCF', conference: 'American', prestige: 68, division: 'East', location: 3, rivalAbbr: 'USF' },
  { name: 'Cincinnati', abbr: 'CINN', conference: 'American', prestige: 55, division: 'East', location: 2, rivalAbbr: 'MEMP' },
  { name: 'East Carolina', abbr: 'ECU', conference: 'American', prestige: 33, division: 'East', location: 3, rivalAbbr: 'TEM' },
  { name: 'Houston', abbr: 'HOU', conference: 'American', prestige: 50, division: 'West', location: 1, rivalAbbr: 'SMU' },
  { name: 'Memphis', abbr: 'MEMP', conference: 'American', prestige: 60, division: 'West', location: 4, rivalAbbr: 'CINN' },
  { name: 'Navy', abbr: 'NAVY', conference: 'American', prestige: 42, division: 'West', location: 3, rivalAbbr: 'ARMY' },
  { name: 'South Florida', abbr: 'USF', conference: 'American', prestige: 65, division: 'East', location: 3, rivalAbbr: 'UCF' },
  { name: 'Southern Methodist', abbr: 'SMU', conference: 'American', prestige: 50, division: 'West', location: 4, rivalAbbr: 'HOU' },
  { name: 'Temple', abbr: 'TEM', conference: 'American', prestige: 43, division: 'East', location: 3, rivalAbbr: 'ECU' },
  { name: 'Tulane', abbr: 'TUL', conference: 'American', prestige: 38, division: 'West', location: 4, rivalAbbr: 'TULS' },
  { name: 'Tulsa', abbr: 'TULS', conference: 'American', prestige: 39, division: 'West', location: 1, rivalAbbr: 'TUL' },
  { name: 'UConn', abbr: 'UCON', conference: 'American', prestige: 35, division: 'East', location: 3, rivalAbbr: 'MASS' },

  // MAC
  { name: 'Akron', abbr: 'AKR', conference: 'MAC', prestige: 35, division: 'East', location: 2, rivalAbbr: 'KNST' },
  { name: 'Ball State', abbr: 'BAL', conference: 'MAC', prestige: 28, division: 'West', location: 2, rivalAbbr: 'NIU' },
  { name: 'Bowling Green', abbr: 'BG', conference: 'MAC', prestige: 30, division: 'East', location: 2, rivalAbbr: 'TOL' },
  { name: 'Buffalo', abbr: 'BUF', conference: 'MAC', prestige: 34, division: 'East', location: 3, rivalAbbr: 'EMU' },
  { name: 'Central Michigan', abbr: 'CMU', conference: 'MAC', prestige: 40, division: 'West', location: 2, rivalAbbr: 'WMU' },
  { name: 'Eastern Michigan', abbr: 'EMU', conference: 'MAC', prestige: 38, division: 'West', location: 2, rivalAbbr: 'BUF' },
  { name: 'Kent State', abbr: 'KNST', conference: 'MAC', prestige: 30, division: 'East', location: 2, rivalAbbr: 'AKR' },
  { name: 'Miami OH', abbr: 'MiOH', conference: 'MAC', prestige: 34, division: 'East', location: 2, rivalAbbr: 'OHIO' },
  { name: 'Northern Illinois', abbr: 'NIU', conference: 'MAC', prestige: 44, division: 'West', location: 2, rivalAbbr: 'BAL' },
  { name: 'Ohio', abbr: 'OHIO', conference: 'MAC', prestige: 44, division: 'East', location: 2, rivalAbbr: 'MiOH' },
  { name: 'Toledo', abbr: 'TOL', conference: 'MAC', prestige: 44, division: 'West', location: 2, rivalAbbr: 'BG' },
  { name: 'Western Michigan', abbr: 'WMU', conference: 'MAC', prestige: 44, division: 'West', location: 2, rivalAbbr: 'CMU' },

  // Conf USA
  { name: 'Charlotte', abbr: 'CHAR', conference: 'Conf USA', prestige: 40, division: 'East', location: 3, rivalAbbr: 'ODOM' },
  { name: 'Florida Atl', abbr: 'FAU', conference: 'Conf USA', prestige: 44, division: 'East', location: 3, rivalAbbr: 'FIU' },
  { name: 'Florida Intl', abbr: 'FIU', conference: 'Conf USA', prestige: 44, division: 'East', location: 3, rivalAbbr: 'FAU' },
  { name: 'LA Tech', abbr: 'LTEC', conference: 'Conf USA', prestige: 44, division: 'West', location: 4, rivalAbbr: 'SMIS' },
  { name: 'Marshall', abbr: 'MARS', conference: 'Conf USA', prestige: 44, division: 'East', location: 3, rivalAbbr: 'WKU' },
  { name: 'Mid Tenn State', abbr: 'MTSU', conference: 'Conf USA', prestige: 42, division: 'East', location: 4, rivalAbbr: 'UAB' },
  { name: 'North Texas', abbr: 'NTEX', conference: 'Conf USA', prestige: 43, division: 'West', location: 1, rivalAbbr: 'UTSA' },
  { name: 'Old Dominion', abbr: 'ODOM', conference: 'Conf USA', prestige: 35, division: 'East', location: 3, rivalAbbr: 'CHAR' },
  { name: 'Rice', abbr: 'RICE', conference: 'Conf USA', prestige: 32, division: 'West', location: 1, rivalAbbr: 'UTEP' },
  { name: 'Southern Miss', abbr: 'SMIS', conference: 'Conf USA', prestige: 42, division: 'West', location: 4, rivalAbbr: 'LTEC' },
  { name: 'UAB', abbr: 'UAB', conference: 'Conf USA', prestige: 45, division: 'West', location: 4, rivalAbbr: 'MTSU' },
  { name: 'UT El Paso', abbr: 'UTEP', conference: 'Conf USA', prestige: 34, division: 'West', location: 1, rivalAbbr: 'NMST' },
  { name: 'UT San Antonio', abbr: 'UTSA', conference: 'Conf USA', prestige: 43, division: 'West', location: 1, rivalAbbr: 'NTEX' },
  { name: 'Western Kentucky', abbr: 'WKU', conference: 'Conf USA', prestige: 43, division: 'East', location: 4, rivalAbbr: 'MARS' },

  // Mt West
  { name: 'Air Force', abbr: 'AF', conference: 'Mt West', prestige: 42, division: 'Mountain', location: 0, rivalAbbr: 'CSU' },
  { name: 'Boise State', abbr: 'BOIS', conference: 'Mt West', prestige: 63, division: 'Mountain', location: 0, rivalAbbr: 'SDSU' },
  { name: 'Colorado State', abbr: 'CSU', conference: 'Mt West', prestige: 47, division: 'Mountain', location: 0, rivalAbbr: 'WYM' },
  { name: 'Fresno State', abbr: 'FRES', conference: 'Mt West', prestige: 55, division: 'West', location: 0, rivalAbbr: 'SJSU' },
  { name: 'Hawaii', abbr: 'HAW', conference: 'Mt West', prestige: 38, division: 'West', location: 0, rivalAbbr: 'UNLV' },
  { name: 'Nevada', abbr: 'NEV', conference: 'Mt West', prestige: 38, division: 'West', location: 0, rivalAbbr: 'UNLV' },
  { name: 'New Mexico', abbr: 'NMEX', conference: 'Mt West', prestige: 38, division: 'Mountain', location: 1, rivalAbbr: 'NMST' },
  { name: 'San Diego State', abbr: 'SDSU', conference: 'Mt West', prestige: 55, division: 'West', location: 0, rivalAbbr: 'BOIS' },
  { name: 'San Jose State', abbr: 'SJSU', conference: 'Mt West', prestige: 30, division: 'West', location: 0, rivalAbbr: 'FRES' },
  { name: 'UNLV', abbr: 'UNLV', conference: 'Mt West', prestige: 28, division: 'West', location: 0, rivalAbbr: 'NEV' },
  { name: 'Utah State', abbr: 'UTST', conference: 'Mt West', prestige: 50, division: 'Mountain', location: 0, rivalAbbr: 'BYU' },
  { name: 'Wyoming', abbr: 'WYM', conference: 'Mt West', prestige: 45, division: 'Mountain', location: 0, rivalAbbr: 'CSU' },

  // Sun Belt
  { name: 'Appalachian State', abbr: 'APP', conference: 'Sun Belt', prestige: 42, division: 'A', location: 2, rivalAbbr: 'GASO' },
  { name: 'Arkansas State', abbr: 'AKS', conference: 'Sun Belt', prestige: 33, division: 'B', location: 4, rivalAbbr: 'LMON' },
  { name: 'Coastal Carolina', abbr: 'COC', conference: 'Sun Belt', prestige: 36, division: 'A', location: 4, rivalAbbr: 'TROY' },
  { name: 'LA Monroe', abbr: 'LMON', conference: 'Sun Belt', prestige: 38, division: 'B', location: 4, rivalAbbr: 'LALF' },
  { name: 'LA Lafayette', abbr: 'LALF', conference: 'Sun Belt', prestige: 35, division: 'B', location: 4, rivalAbbr: 'LMON' },
  { name: 'Troy', abbr: 'TROY', conference: 'Sun Belt', prestige: 46, division: 'A', location: 4, rivalAbbr: 'SAL' },
  { name: 'Texas State', abbr: 'TXST', conference: 'Sun Belt', prestige: 30, division: 'B', location: 1, rivalAbbr: 'UTSA' },
  { name: 'Georgia Southern', abbr: 'GASO', conference: 'Sun Belt', prestige: 37, division: 'A', location: 4, rivalAbbr: 'GAST' },
  { name: 'Georgia State', abbr: 'GAST', conference: 'Sun Belt', prestige: 27, division: 'B', location: 4, rivalAbbr: 'GASO' },
  { name: 'South Alabama', abbr: 'SAL', conference: 'Sun Belt', prestige: 31, division: 'B', location: 4, rivalAbbr: 'TROY' },

  // Independent
  { name: 'Army', abbr: 'ARMY', conference: 'Independent', prestige: 43, division: 'Indy', location: 3, rivalAbbr: 'NAVY' },
  { name: 'BYU', abbr: 'BYU', conference: 'Independent', prestige: 55, division: 'Indy', location: 0, rivalAbbr: 'UTST' },
  { name: 'Liberty', abbr: 'LIB', conference: 'Independent', prestige: 33, division: 'Indy', location: 3, rivalAbbr: 'ODOM' },
  { name: 'New Mexico St', abbr: 'NMST', conference: 'Independent', prestige: 38, division: 'Indy', location: 1, rivalAbbr: 'UTEP' },
  { name: 'Notre Dame', abbr: 'ND', conference: 'Independent', prestige: 80, division: 'Indy', location: 2, rivalAbbr: 'USC' },
  { name: 'UMass', abbr: 'MASS', conference: 'Independent', prestige: 38, division: 'Indy', location: 3, rivalAbbr: 'UCON' },
];

export function normalizeUniverseUrl(rawInput: string): string {
  const trimmed = rawInput.trim();
  if (!trimmed) {
    throw new Error('Please paste a Custom Universe URL.');
  }

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    throw new Error('Invalid URL. Make sure it starts with https:// or http://');
  }

  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    throw new Error('Only http:// and https:// links are supported.');
  }

  const host = parsed.hostname.toLowerCase();

  // GitHub blob -> raw.githubusercontent.com
  // e.g. https://github.com/user/repo/blob/master/Universe/2019UniverseV1.csv
  if (host === 'github.com' || host === 'www.github.com') {
    const parts = parsed.pathname.split('/').filter(Boolean);
    if (parts.length >= 5 && (parts[2] === 'blob' || parts[2] === 'raw')) {
      const owner = parts[0];
      const repo = parts[1];
      const rest = parts.slice(3).join('/');
      return `https://raw.githubusercontent.com/${owner}/${repo}/${rest}`;
    }
  }

  // GitHub Gist page -> raw
  if (host === 'gist.github.com') {
    const parts = parsed.pathname.split('/').filter(Boolean);
    if (parts.length >= 2 && !parts.includes('raw')) {
      return `https://gist.githubusercontent.com/${parts[0]}/${parts[1]}/raw`;
    }
  }

  // Pastebin web page -> raw endpoint
  if ((host === 'pastebin.com' || host === 'www.pastebin.com') && !parsed.pathname.startsWith('/raw/')) {
    const pasteId = parsed.pathname.split('/').filter(Boolean)[0];
    if (pasteId) {
      return `https://pastebin.com/raw/${pasteId}`;
    }
  }

  // Dropbox share link -> direct download
  if (host === 'dropbox.com' || host === 'www.dropbox.com') {
    parsed.searchParams.set('dl', '1');
    return parsed.toString();
  }

  // Google Drive share link -> direct download
  if (host === 'drive.google.com') {
    const fileMatch = parsed.pathname.match(/\/file\/d\/([^/]+)/);
    const id = fileMatch?.[1] || parsed.searchParams.get('id');
    if (id) {
      return `https://drive.google.com/uc?export=download&id=${encodeURIComponent(id)}`;
    }
  }

  return parsed.toString();
}

export function parseCustomUniverseText(rawText: string): {
  conferences: ConferenceSeed[];
  teams: TeamSeed[];
  bowlNames: string[];
} {
  const cleanedRaw = rawText.replace(/^\uFEFF/, '');
  if (/^\s*<(?:!doctype|html)\b/i.test(cleanedRaw)) {
    throw new Error('The link returned an HTML webpage instead of a raw .txt/.csv universe file.');
  }

  const lines = cleanedRaw
    .split(/\r?\n/)
    .map((l) => l.replace(/,+$/g, '').trim())
    .filter(Boolean);

  const conferences: ConferenceSeed[] = [];
  const confDivMap = new Map<string, [string, string]>();
  const teams: TeamSeed[] = [];
  let bowlNames: string[] = [...DEFAULT_BOWLS];

  let section: 'NONE' | 'CONF' | 'TEAM' | 'BOWL' = 'NONE';
  for (const line of lines) {
    if (line.includes('[START_CONFERENCES]')) { section = 'CONF'; continue; }
    if (line.includes('[END_CONFERENCES]')) { section = 'NONE'; continue; }
    if (line.includes('[START_TEAMS]')) { section = 'TEAM'; continue; }
    if (line.includes('[END_TEAMS]')) { section = 'BOWL'; continue; }
    if (line.includes('[START_BOWL_NAMES]')) { section = 'BOWL'; continue; }
    if (line.includes('[END_CONF]')) continue;

    if (section === 'CONF') {
      const parts = line.split(',').map((s) => s.trim()).filter(Boolean);
      if (parts.length >= 3) {
        const divs: [string, string] = [parts[1], parts[2]];
        conferences.push({ confName: parts[0], divisions: divs });
        confDivMap.set(parts[0].toLowerCase(), divs);
      } else if (parts.length === 1) {
        const divs: [string, string] = ['East', 'West'];
        conferences.push({ confName: parts[0], divisions: divs });
        confDivMap.set(parts[0].toLowerCase(), divs);
      }
    } else if (section === 'TEAM') {
      const parts = line.split(',').map((s) => s.trim()).filter(Boolean);
      if (parts.length >= 4) {
        const name = parts[0];
        const abbr = parts[1].slice(0, 4).toUpperCase();
        const conference = parts[2];
        const prestige = Math.max(15, Math.min(99, parseInt(parts[3], 10) || 50));
        const arg4 = parts[4] || '';
        const arg5 = parts[5] !== undefined ? parseInt(parts[5], 10) : 2;
        const confDivs = confDivMap.get(conference.toLowerCase());
        const matchesConfDiv =
          Boolean(arg4) &&
          Boolean(
            confDivs &&
              (confDivs[0].toLowerCase() === arg4.toLowerCase() ||
                confDivs[1].toLowerCase() === arg4.toLowerCase())
          );
        const isDivName =
          matchesConfDiv ||
          arg4.toUpperCase() === 'INDY' ||
          (isNaN(Number(arg4)) && arg4.length > 4);

        const defaultDiv = confDivs ? confDivs[teams.filter((t) => t.conference === conference).length % 2] : 'East';

        teams.push({
          name,
          abbr,
          conference,
          prestige,
          division: isDivName && arg4 ? arg4 : defaultDiv,
          location: isNaN(arg5) ? 2 : Math.max(0, Math.min(4, arg5)),
          rivalAbbr: !isDivName && arg4 && arg4.length <= 4 ? arg4.toUpperCase() : '',
        });
      }
    } else if (section === 'BOWL') {
      const cleaned = line.replace('[END_BOWL_NAMES]', '').trim();
      if (cleaned) {
        const parsed = cleaned.split(',').map((s) => s.trim()).filter(Boolean);
        if (parsed.length >= 8) bowlNames = parsed;
      }
    }
  }

  if (conferences.length === 0 || teams.length < 10) {
    throw new Error('Invalid custom universe file format.');
  }

  // Fill missing rivals cleanly within conference
  const byConf = new Map<string, TeamSeed[]>();
  for (const t of teams) {
    const arr = byConf.get(t.conference) || [];
    arr.push(t);
    byConf.set(t.conference, arr);
  }
  for (const t of teams) {
    if (!t.rivalAbbr) {
      const peers = byConf.get(t.conference) || [];
      const idx = peers.indexOf(t);
      const partner = peers[(idx + 1) % Math.max(1, peers.length)];
      t.rivalAbbr = partner ? partner.abbr : t.abbr;
    }
  }

  return { conferences, teams, bowlNames };
}
