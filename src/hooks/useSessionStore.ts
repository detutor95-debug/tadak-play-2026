import { useCallback, useEffect, useState } from 'react';
import {
  BadgeId,
  GradeGroup,
  PositionStage,
  PracticeMode,
  PracticeSummary,
  SessionState,
  StudentInfo,
} from '../types';
import { getTargetCpmForGrade } from '../utils/hangul';

const STORAGE_KEY = 'tadak_digital_playground_session_v1';

const DEFAULT_STATE: SessionState = {
  gradeGroup: null,
  bestCpm: 0,
  bestAccuracy: 0,
  totalGameScore: 0,
  gamesPlayed: 0,
  gamesWon: 0,
  practicesCompleted: 0,
  earnedBadges: [],
  practiceHistory: [],
  studentInfo: {
    grade: '',
    classNum: '',
    name: '',
  },
  soundEnabled: true,
};

function loadInitialState(): SessionState {
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_STATE;
    const parsed = JSON.parse(raw) as Partial<SessionState>;
    return {
      ...DEFAULT_STATE,
      ...parsed,
      studentInfo: {
        ...DEFAULT_STATE.studentInfo,
        ...(parsed.studentInfo || {}),
      },
      earnedBadges: Array.isArray(parsed.earnedBadges) ? parsed.earnedBadges : [],
      practiceHistory: Array.isArray(parsed.practiceHistory) ? parsed.practiceHistory : [],
    };
  } catch {
    return DEFAULT_STATE;
  }
}

export function useSessionStore() {
  const [state, setState] = useState<SessionState>(loadInitialState);
  const [celebrationPopup, setCelebrationPopup] = useState<{
    title: string;
    subtitle: string;
    isLegendary?: boolean;
  } | null>(null);

  useEffect(() => {
    try {
      sessionStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // sessionStorage 접근 제한 환경 무시
    }
  }, [state]);

  const setGradeGroup = useCallback((gradeGroup: GradeGroup | null) => {
    setState((prev) => ({ ...prev, gradeGroup }));
  }, []);

  const toggleSound = useCallback(() => {
    setState((prev) => ({ ...prev, soundEnabled: !prev.soundEnabled }));
  }, []);

  const updateStudentInfo = useCallback((patch: Partial<StudentInfo>) => {
    setState((prev) => ({
      ...prev,
      studentInfo: { ...prev.studentInfo, ...patch },
    }));
  }, []);

  const recordPracticeComplete = useCallback(
    (params: {
      mode: PracticeMode;
      subLabel: string;
      positionStage?: PositionStage;
      cpm: number;
      accuracy: number;
      gradeGroup: GradeGroup;
    }) => {
      const { mode, subLabel, positionStage, cpm, accuracy, gradeGroup } = params;
      const targetCpm = getTargetCpmForGrade(gradeGroup);
      const earnedSpeedBadge = accuracy >= 90 && cpm >= targetCpm;
      const earnedLegendary = accuracy >= 90 && cpm >= 250;

      setState((prev) => {
        const badgeSet = new Set<BadgeId>(prev.earnedBadges);
        badgeSet.add('first_step');
        if (mode === 'position') {
          badgeSet.add('position_master');
          if (positionStage === 'punctuation') {
            badgeSet.add('punctuation_explorer');
          }
        }
        if (mode === 'word') {
          badgeSet.add('word_wizard');
        }
        if (earnedSpeedBadge) {
          badgeSet.add('speed_of_light');
        }
        if (earnedLegendary) {
          badgeSet.add('legendary_master');
        }

        const entry: PracticeSummary = {
          id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          mode,
          subLabel,
          cpm,
          accuracy,
          completedAt: new Date().toLocaleTimeString('ko-KR', {
            hour: '2-digit',
            minute: '2-digit',
          }),
        };

        return {
          ...prev,
          bestCpm: Math.max(prev.bestCpm, cpm),
          bestAccuracy: Math.max(prev.bestAccuracy, accuracy),
          practicesCompleted: prev.practicesCompleted + 1,
          earnedBadges: Array.from(badgeSet),
          practiceHistory: [entry, ...prev.practiceHistory].slice(0, 12),
        };
      });

      if (earnedLegendary) {
        setCelebrationPopup({
          title: '전설의 타자 마스터 탄생!',
          subtitle: `정확도 ${accuracy}%에 평균 ${cpm}타를 달성했어요! 정말 대단한 타자 실력이에요.`,
          isLegendary: true,
        });
      } else if (earnedSpeedBadge) {
        setCelebrationPopup({
          title: '[빛의 속도] 배지 획득!',
          subtitle: `목표 타수 ${targetCpm}타를 넘어 ${cpm}타(정확도 ${accuracy}%)를 기록했어요!`,
          isLegendary: false,
        });
      }
    },
    []
  );

  const recordGameComplete = useCallback(
    (params: { earnedScore: number; won: boolean; cpm: number; accuracy: number; gradeGroup: GradeGroup }) => {
      const { earnedScore, won, cpm, accuracy, gradeGroup } = params;
      const targetCpm = getTargetCpmForGrade(gradeGroup);
      const earnedSpeedBadge = accuracy >= 90 && cpm >= targetCpm;
      const earnedLegendary = accuracy >= 90 && cpm >= 250;

      setState((prev) => {
        const nextTotal = prev.totalGameScore + Math.max(0, earnedScore);
        const badgeSet = new Set<BadgeId>(prev.earnedBadges);
        if (won) badgeSet.add('game_challenger');
        if (nextTotal >= 1000) badgeSet.add('score_1000');
        if (earnedSpeedBadge) badgeSet.add('speed_of_light');
        if (earnedLegendary) badgeSet.add('legendary_master');

        return {
          ...prev,
          totalGameScore: nextTotal,
          gamesPlayed: prev.gamesPlayed + 1,
          gamesWon: prev.gamesWon + (won ? 1 : 0),
          bestCpm: Math.max(prev.bestCpm, cpm),
          bestAccuracy: Math.max(prev.bestAccuracy, accuracy),
          earnedBadges: Array.from(badgeSet),
        };
      });

      if (earnedLegendary) {
        setCelebrationPopup({
          title: '전설의 타자 마스터 탄생!',
          subtitle: `게임에서도 정확도 ${accuracy}%에 ${cpm}타를 기록했어요!`,
          isLegendary: true,
        });
      }
    },
    []
  );

  const dismissCelebration = useCallback(() => {
    setCelebrationPopup(null);
  }, []);

  return {
    state,
    celebrationPopup,
    dismissCelebration,
    setGradeGroup,
    toggleSound,
    updateStudentInfo,
    recordPracticeComplete,
    recordGameComplete,
  };
}
