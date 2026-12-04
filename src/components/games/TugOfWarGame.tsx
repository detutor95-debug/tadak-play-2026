import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowLeft, Heart, Timer } from 'lucide-react';
import { DIFFICULTY_INFO, getWordPool } from '../../data/wordBanks';
import { Difficulty, GameResult, GradeGroup } from '../../types';
import {
  buildNonRepeatingSequence,
  calculateCpm,
  countKeystrokes,
  getDifficultyMultiplier,
} from '../../utils/hangul';
import { soundFx } from '../../utils/sound';
import { ImeTypingInput } from '../ImeTypingInput';

interface TugOfWarGameProps {
  gradeGroup: GradeGroup;
  difficulty: Difficulty;
  soundEnabled: boolean;
  onFinish: (result: GameResult) => void;
  onExit: () => void;
}

const TUG_CONFIG: Record<Difficulty, { aiCpm: number; aiLabel: string }> = {
  beginner: { aiCpm: 30, aiLabel: '분당 30타' },
  intermediate: { aiCpm: 70, aiLabel: '분당 70타' },
  advanced: { aiCpm: 130, aiLabel: '분당 130타' },
};

const MAX_HEARTS = 5;
const MATCH_SECONDS = 60;

export const TugOfWarGame: React.FC<TugOfWarGameProps> = ({
  gradeGroup,
  difficulty,
  soundEnabled,
  onFinish,
  onExit,
}) => {
  const cfg = TUG_CONFIG[difficulty];
  const multiplier = getDifficultyMultiplier(difficulty);

  const [deck] = useState(() =>
    buildNonRepeatingSequence(getWordPool(gradeGroup, difficulty), 80)
  );
  const [wordIdx, setWordIdx] = useState(0);
  // position: -100 (AI 승리) ~ 0 (중앙) ~ +100 (학생 승리)
  const [position, setPosition] = useState(0);
  const [hearts, setHearts] = useState(MAX_HEARTS);
  const [timeLeft, setTimeLeft] = useState(MATCH_SECONDS);
  const [baseScore, setBaseScore] = useState(0);
  const [feedback, setFeedback] = useState(
    `상대 로봇이 ${cfg.aiLabel} 속도로 줄을 당기고 있어요! 힘껏 당겨 봐요!`
  );
  const [isEnded, setIsEnded] = useState(false);

  const stateRef = useRef({
    position: 0,
    hearts: MAX_HEARTS,
    baseScore: 0,
    correctCount: 0,
    wrongCount: 0,
    keystrokes: 0,
    startTime: Date.now(),
    finished: false,
  });

  const finishGame = useCallback(
    (won: boolean, reason: string) => {
      const s = stateRef.current;
      if (s.finished) return;
      s.finished = true;
      setIsEnded(true);

      const elapsed = Math.max(1000, Date.now() - s.startTime);
      const totalTries = s.correctCount + s.wrongCount;
      const accuracy = totalTries === 0 ? 100 : Math.round((s.correctCount / totalTries) * 100);
      const cpm = calculateCpm(s.keystrokes, elapsed);
      const winBonus = won ? 250 + s.hearts * 30 : 0;
      const totalBase = s.baseScore + winBonus;
      const finalScore = Math.round(totalBase * multiplier);

      if (won) soundFx.fanfare(soundEnabled);
      else soundFx.typo(soundEnabled);

      onFinish({
        won,
        baseScore: totalBase,
        multiplier,
        finalScore,
        accuracy,
        cpm,
        reason,
        heartsLeft: s.hearts,
        detailLabel: `줄다리기 위치 ${Math.round(s.position)}`,
      });
    },
    [multiplier, onFinish, soundEnabled]
  );

  // AI 당기기 + 제한 시간 루프
  useEffect(() => {
    const s = stateRef.current;
    // AI 속도: 분당 타수(aiCpm) -> 초당 타수 -> 위치 변화량 (1타당 약 1.35 이동으로 균형 조정)
    const pullPerTick = (cfg.aiCpm / 60) * 1.35 * 0.1; // 100ms 틱 기준

    const moveTimer = window.setInterval(() => {
      if (s.finished) return;
      s.position = Math.max(-100, s.position - pullPerTick);
      setPosition(s.position);

      if (s.position <= -100) {
        finishGame(false, '상대 팀이 줄을 끝까지 당겨 갔어요!');
      }
    }, 100);

    const secTimer = window.setInterval(() => {
      if (s.finished) return;
      setTimeLeft((prev) => {
        if (prev <= 1) {
          const wonByLead = s.position >= 0;
          finishGame(
            wonByLead,
            wonByLead
              ? '경기 종료! 우리 쪽으로 줄을 더 많이 당겨서 이겼어요!'
              : '경기 종료! 상대 팀 쪽으로 줄이 조금 더 넘어갔어요.'
          );
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => {
      window.clearInterval(moveTimer);
      window.clearInterval(secTimer);
    };
  }, [cfg.aiCpm, finishGame]);

  const currentWord = deck[wordIdx % deck.length];

  const handleSubmit = (value: string) => {
    const s = stateRef.current;
    if (s.finished) return;

    if (value === currentWord) {
      soundFx.correct(soundEnabled);
      const keys = countKeystrokes(currentWord) + 1;
      s.correctCount += 1;
      s.keystrokes += keys;
      s.baseScore += 45;
      // 1타당 약 1.55칸 + 기본 당김 보너스 6칸
      const pullGain = keys * 1.55 + 6;
      s.position = Math.min(100, s.position + pullGain);

      setBaseScore(s.baseScore);
      setPosition(s.position);
      setWordIdx((i) => i + 1);
      setFeedback(`영차! "${currentWord}" 입력으로 줄을 힘껏 당겼어요!`);

      if (s.position >= 100) {
        finishGame(true, '만세! 줄을 끝까지 당겨 줄다리기에서 승리했어요!');
      }
    } else {
      soundFx.typo(soundEnabled);
      s.wrongCount += 1;
      if (difficulty === 'beginner') {
        setFeedback('오타가 났어요! 초급에서는 하트가 줄지 않으니 다시 영차!');
      } else {
        s.hearts = Math.max(0, s.hearts - 1);
        setHearts(s.hearts);
        setFeedback('오타! 힘이 빠져 하트 1개가 줄어들었어요.');
        if (s.hearts <= 0) {
          finishGame(false, '하트가 모두 소진되었어요.');
        }
      }
    }
  };

  // 화면 상 깃발 위치 (0% = 왼쪽 학생 승리선, 50% = 중앙, 100% = 오른쪽 AI 승리선)
  const flagPercent = Math.max(5, Math.min(95, 50 - position * 0.45));

  return (
    <div className="space-y-4">
      {/* HUD */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white px-5 py-3.5 tabular-nums">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onExit}
            className="flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-bold text-slate-600 hover:bg-slate-50 whitespace-nowrap"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>나가기</span>
          </button>
          <span className="font-bold text-slate-900">
            ③ 줄다리기 · {DIFFICULTY_INFO[difficulty].shortLabel} (상대 {cfg.aiLabel})
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-5 text-sm font-bold">
          <div className="flex items-center gap-1.5 text-rose-600">
            <Heart className="h-4 w-4 fill-rose-500" />
            <span>남은 하트: {hearts}개</span>
          </div>
          <div className="flex items-center gap-1.5 text-slate-800">
            <Timer className="h-4 w-4 text-blue-600" />
            <span>남은 시간: {timeLeft}초</span>
          </div>
          <div className="text-amber-700">
            점수: <span className="font-mono">{Math.round(baseScore * multiplier)}점</span>
          </div>
        </div>
      </div>

      {/* 줄다리기 무대 */}
      <div className="rounded-2xl border border-slate-200 bg-gradient-to-b from-sky-50 to-emerald-50 p-6 space-y-6">
        <div className="flex items-center justify-between text-sm font-bold">
          <span className="text-blue-700">우리 팀 (왼쪽으로 당기면 승리!)</span>
          <span className="text-rose-700">상대 팀 ({cfg.aiLabel})</span>
        </div>

        {/* 밧줄과 캐릭터 시각화 */}
        <div className="relative h-28 rounded-xl bg-white/80 border border-slate-200 px-6 flex items-center">
          {/* 중앙선 */}
          <div className="absolute left-1/2 top-2 bottom-2 w-0.5 -translate-x-1/2 bg-slate-300" />

          {/* 왼쪽 학생 */}
          <div className="z-10 flex flex-col items-center">
            <div className="flex h-14 w-14 items-center justify-center rounded-full bg-blue-600 text-sm font-extrabold text-white shadow-sm">
              나
            </div>
          </div>

          {/* 밧줄 라인 */}
          <div className="relative mx-3 h-2.5 flex-1 rounded-full bg-amber-700">
            {/* 중앙 깃발 */}
            <div
              className="absolute top-1/2 -translate-x-1/2 -translate-y-1/2 transition-all duration-100"
              style={{ left: `${flagPercent}%` }}
            >
              <div className="h-7 w-7 rounded-full border-2 border-white bg-rose-500 shadow-md flex items-center justify-center text-[10px] font-bold text-white">
                깃발
              </div>
            </div>
          </div>

          {/* 오른쪽 상대 */}
          <div className="z-10 flex flex-col items-center">
            <div className="flex h-14 w-14 items-center justify-center rounded-full bg-rose-600 text-sm font-extrabold text-white shadow-sm">
              상대
            </div>
          </div>
        </div>

        {/* 현재 제시 단어 */}
        <div className="mx-auto max-w-md rounded-2xl bg-white p-5 text-center border border-slate-200">
          <div className="text-xs font-medium text-slate-400 mb-1">당길 낱말</div>
          <div className="font-display text-5xl text-slate-900">{currentWord}</div>
          <div className="mt-2 text-xs text-slate-500">
            다음 낱말: {deck[(wordIdx + 1) % deck.length]}
          </div>
        </div>
      </div>

      {/* 입력 */}
      <div className="mx-auto max-w-xl space-y-2 text-center">
        <ImeTypingInput
          disabled={isEnded}
          onSubmit={handleSubmit}
          placeholder="낱말을 입력하고 스페이스바 또는 엔터를 누르세요"
        />
        <p className="text-sm font-medium text-slate-600">{feedback}</p>
      </div>
    </div>
  );
};
