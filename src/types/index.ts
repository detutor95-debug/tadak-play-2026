export type GradeGroup = 'low' | 'mid' | 'high';

export type Difficulty = 'beginner' | 'intermediate' | 'advanced';

export type MainTab = 'practice' | 'games' | 'certificate';

export type PracticeMode = 'position' | 'word' | 'text';

export type PositionStage = 'middle' | 'top' | 'bottom' | 'all' | 'punctuation';

export type GameId =
  | 'word_defense'
  | 'rocket_launch'
  | 'tug_of_war'
  | 'snowball_battle'
  | 'tower_smash';

export type BadgeId =
  | 'first_step'
  | 'position_master'
  | 'punctuation_explorer'
  | 'word_wizard'
  | 'speed_of_light'
  | 'legendary_master'
  | 'game_challenger'
  | 'score_1000';

export interface GradeConfig {
  id: GradeGroup;
  label: string;
  shortLabel: string;
  subtitle: string;
  targetCpm: number;
  description: string;
}

export interface StudentInfo {
  grade: string;
  classNum: string;
  name: string;
}

export interface PracticeSummary {
  id: string;
  mode: PracticeMode;
  subLabel: string;
  cpm: number;
  accuracy: number;
  completedAt: string;
}

export interface SessionState {
  gradeGroup: GradeGroup | null;
  bestCpm: number;
  bestAccuracy: number;
  totalGameScore: number;
  gamesPlayed: number;
  gamesWon: number;
  practicesCompleted: number;
  earnedBadges: BadgeId[];
  practiceHistory: PracticeSummary[];
  studentInfo: StudentInfo;
  soundEnabled: boolean;
}

export interface GameResult {
  won: boolean;
  baseScore: number;
  multiplier: number;
  finalScore: number;
  accuracy: number;
  cpm: number;
  reason: string;
  heartsLeft: number;
  detailLabel: string;
}
