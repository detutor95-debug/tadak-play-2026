import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  Keyboard,
  RotateCcw,
  BookOpen,
  FileText,
  Trophy,
} from 'lucide-react';
import {
  DIFFICULTY_INFO,
  LONG_TEXTS,
  POSITION_STAGES,
  SHORT_SENTENCES,
  getWordPool,
} from '../data/wordBanks';
import {
  Difficulty,
  GradeGroup,
  PositionStage,
  PracticeMode,
} from '../types';
import {
  buildNonRepeatingSequence,
  calculateCpm,
  countKeystrokes,
  getTargetCpmForGrade,
} from '../utils/hangul';
import { soundFx } from '../utils/sound';
import { ImeTypingInput } from './ImeTypingInput';
import { KEY_CODE_TO_CHARS, VirtualKeyboard } from './VirtualKeyboard';

interface PracticeSectionProps {
  gradeGroup: GradeGroup;
  soundEnabled: boolean;
  onCompletePractice: (params: {
    mode: PracticeMode;
    subLabel: string;
    positionStage?: PositionStage;
    cpm: number;
    accuracy: number;
    gradeGroup: GradeGroup;
  }) => void;
  onGoToGames: () => void;
}

const TOTAL_PRACTICE_ITEMS = 50;

export const PracticeSection: React.FC<PracticeSectionProps> = ({
  gradeGroup,
  soundEnabled,
  onCompletePractice,
  onGoToGames,
}) => {
  const [mode, setMode] = useState<PracticeMode>('position');

  // 자리 연습 상태
  const [positionStage, setPositionStage] = useState<PositionStage>('middle');
  const [posItems, setPosItems] = useState<string[]>([]);
  const [posIndex, setPosIndex] = useState(0);
  const [posCorrect, setPosCorrect] = useState(0);
  const [posWrong, setPosWrong] = useState(0);
  const [posFeedback, setPosFeedback] = useState<'idle' | 'ok' | 'err'>('idle');
  const [posDone, setPosDone] = useState(false);

  // 낱말 연습 상태
  const [wordDifficulty, setWordDifficulty] = useState<Difficulty>('beginner');
  const [wordItems, setWordItems] = useState<string[]>([]);
  const [wordIndex, setWordIndex] = useState(0);
  const [wordCorrect, setWordCorrect] = useState(0);
  const [wordWrong, setWordWrong] = useState(0);
  const [wordKeystrokes, setWordKeystrokes] = useState(0);
  const [wordFeedback, setWordFeedback] = useState<{
    status: 'idle' | 'ok' | 'err';
    message: string;
  }>({ status: 'idle', message: '' });
  const [wordDone, setWordDone] = useState(false);

  // 글 연습 상태 (짧은 글 / 긴 글)
  const [textSubMode, setTextSubMode] = useState<'short' | 'long'>('short');
  const [selectedLongId, setSelectedLongId] = useState<string>('');
  const [textItems, setTextItems] = useState<string[]>([]);
  const [textIndex, setTextIndex] = useState(0);
  const [typedDraft, setTypedDraft] = useState('');
  const [textCorrect, setTextCorrect] = useState(0);
  const [textWrong, setTextWrong] = useState(0);
  const [textKeystrokes, setTextKeystrokes] = useState(0);
  const [textFeedback, setTextFeedback] = useState<{
    status: 'idle' | 'ok' | 'err';
    message: string;
  }>({ status: 'idle', message: '' });
  const [textDone, setTextDone] = useState(false);

  // 타이머 / 타수 측정용
  const startTimeRef = useRef<number | null>(null);
  const [elapsedMs, setElapsedMs] = useState(0);
  const posInputRef = useRef<HTMLInputElement | null>(null);

  const targetCpm = getTargetCpmForGrade(gradeGroup);

  // 세션 초기화 함수들
  const initPositionSession = useCallback((stage: PositionStage) => {
    const info = POSITION_STAGES.find((s) => s.id === stage) || POSITION_STAGES[0];
    setPosItems(buildNonRepeatingSequence(info.chars, TOTAL_PRACTICE_ITEMS));
    setPosIndex(0);
    setPosCorrect(0);
    setPosWrong(0);
    setPosFeedback('idle');
    setPosDone(false);
    startTimeRef.current = null;
    setElapsedMs(0);
  }, []);

  const initWordSession = useCallback(
    (diff: Difficulty) => {
      const pool = getWordPool(gradeGroup, diff);
      setWordItems(buildNonRepeatingSequence(pool, TOTAL_PRACTICE_ITEMS));
      setWordIndex(0);
      setWordCorrect(0);
      setWordWrong(0);
      setWordKeystrokes(0);
      setWordFeedback({ status: 'idle', message: '' });
      setWordDone(false);
      startTimeRef.current = null;
      setElapsedMs(0);
    },
    [gradeGroup]
  );

  const initTextSession = useCallback(
    (sub: 'short' | 'long', longId?: string) => {
      if (sub === 'short') {
        const list = buildNonRepeatingSequence(SHORT_SENTENCES[gradeGroup], 10);
        setTextItems(list);
      } else {
        const stories = LONG_TEXTS[gradeGroup];
        const chosen = stories.find((s) => s.id === longId) || stories[0];
        setSelectedLongId(chosen.id);
        setTextItems(chosen.sentences);
      }
      setTextIndex(0);
      setTypedDraft('');
      setTextCorrect(0);
      setTextWrong(0);
      setTextKeystrokes(0);
      setTextFeedback({ status: 'idle', message: '' });
      setTextDone(false);
      startTimeRef.current = null;
      setElapsedMs(0);
    },
    [gradeGroup]
  );

  useEffect(() => {
    initPositionSession(positionStage);
  }, [positionStage, initPositionSession]);

  useEffect(() => {
    initWordSession(wordDifficulty);
  }, [wordDifficulty, initWordSession]);

  useEffect(() => {
    const stories = LONG_TEXTS[gradeGroup];
    setSelectedLongId(stories[0].id);
    initTextSession(textSubMode, stories[0].id);
  }, [gradeGroup, textSubMode, initTextSession]);

  // 실시간 경과 시간 업데이트 (진행 중일 때)
  useEffect(() => {
    const timer = window.setInterval(() => {
      if (startTimeRef.current !== null) {
        const isDone =
          (mode === 'position' && posDone) ||
          (mode === 'word' && wordDone) ||
          (mode === 'text' && textDone);
        if (!isDone) {
          setElapsedMs(Date.now() - startTimeRef.current);
        }
      }
    }, 400);
    return () => window.clearInterval(timer);
  }, [mode, posDone, wordDone, textDone]);

  // 자리 연습 키 입력 처리
  useEffect(() => {
    if (mode !== 'position' || posDone) return;
    posInputRef.current?.focus();
  }, [mode, posDone, posIndex]);

  const handlePositionKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (posDone || posItems.length === 0) return;
    // 단독 Shift/Ctrl/Alt/HangulMode 등은 무시
    if (
      ['Shift', 'Control', 'Alt', 'Meta', 'CapsLock', 'HangulMode', 'Tab', 'Escape'].includes(
        e.key
      )
    ) {
      return;
    }

    const target = posItems[posIndex];
    let pressedChar: string | null = null;

    // 1. 물리적 키보드 코드 매핑 우선 확인 (한/영 상태와 무관하게 정확한 자리 판정)
    const mapped = KEY_CODE_TO_CHARS[e.code];
    if (mapped) {
      if (e.shiftKey && mapped.shift) {
        pressedChar = mapped.shift;
      } else if (!e.shiftKey) {
        pressedChar = mapped.normal;
      }
    }

    // 2. 직접 입력된 문자가 타겟과 같으면 인정 (모바일/가상입력기 등 호환)
    if (e.key === target) {
      pressedChar = target;
    }

    if (!pressedChar && e.key !== 'Process') {
      pressedChar = e.key;
    }

    if (!pressedChar) return;
    e.preventDefault();

    if (startTimeRef.current === null) {
      startTimeRef.current = Date.now();
    }

    if (pressedChar === target) {
      soundFx.correct(soundEnabled);
      const nextCorrect = posCorrect + 1;
      setPosCorrect(nextCorrect);
      setPosFeedback('ok');

      if (posIndex + 1 >= posItems.length) {
        const finalElapsed = Math.max(1000, Date.now() - (startTimeRef.current || Date.now()));
        const totalTries = nextCorrect + posWrong;
        const acc = Math.round((nextCorrect / Math.max(1, totalTries)) * 100);
        const cpm = calculateCpm(nextCorrect, finalElapsed);
        setElapsedMs(finalElapsed);
        setPosDone(true);
        soundFx.fanfare(soundEnabled);
        const stageObj = POSITION_STAGES.find((s) => s.id === positionStage);
        onCompletePractice({
          mode: 'position',
          subLabel: `자리 연습 (${stageObj?.label || ''})`,
          positionStage,
          cpm,
          accuracy: acc,
          gradeGroup,
        });
      } else {
        setPosIndex((i) => i + 1);
      }
    } else {
      soundFx.typo(soundEnabled);
      setPosWrong((w) => w + 1);
      setPosFeedback('err');
    }
  };

  // 낱말 연습 제출 처리 (Enter / Spacebar)
  const handleWordSubmit = (submitted: string) => {
    if (wordDone || wordItems.length === 0) return;
    if (startTimeRef.current === null) {
      startTimeRef.current = Date.now();
    }

    const target = wordItems[wordIndex];
    if (submitted === target) {
      soundFx.correct(soundEnabled);
      const addedKeys = countKeystrokes(target) + 1;
      const nextKeys = wordKeystrokes + addedKeys;
      const nextCorrect = wordCorrect + 1;
      setWordKeystrokes(nextKeys);
      setWordCorrect(nextCorrect);
      setWordFeedback({ status: 'ok', message: `"${target}" 정확해요!` });

      if (wordIndex + 1 >= wordItems.length) {
        const finalElapsed = Math.max(1000, Date.now() - (startTimeRef.current || Date.now()));
        const acc = Math.round((nextCorrect / Math.max(1, nextCorrect + wordWrong)) * 100);
        const cpm = calculateCpm(nextKeys, finalElapsed);
        setElapsedMs(finalElapsed);
        setWordDone(true);
        soundFx.fanfare(soundEnabled);
        onCompletePractice({
          mode: 'word',
          subLabel: `낱말 연습 (${DIFFICULTY_INFO[wordDifficulty].shortLabel})`,
          cpm,
          accuracy: acc,
          gradeGroup,
        });
      } else {
        setWordIndex((i) => i + 1);
      }
    } else {
      soundFx.typo(soundEnabled);
      setWordWrong((w) => w + 1);
      setWordFeedback({
        status: 'err',
        message: `입력한 글자: "${submitted}" · 다시 정확하게 써 보세요!`,
      });
    }
  };

  // 글 연습 제출 처리 (Enter)
  const handleTextSubmit = (submitted: string) => {
    if (textDone || textItems.length === 0) return;
    if (startTimeRef.current === null) {
      startTimeRef.current = Date.now();
    }

    const target = textItems[textIndex];
    if (submitted === target) {
      soundFx.correct(soundEnabled);
      const addedKeys = countKeystrokes(target) + 1;
      const nextKeys = textKeystrokes + addedKeys;
      const nextCorrect = textCorrect + 1;
      setTextKeystrokes(nextKeys);
      setTextCorrect(nextCorrect);
      setTypedDraft('');
      setTextFeedback({ status: 'ok', message: '문장을 완벽하게 입력했어요!' });

      if (textIndex + 1 >= textItems.length) {
        const finalElapsed = Math.max(1000, Date.now() - (startTimeRef.current || Date.now()));
        const acc = Math.round((nextCorrect / Math.max(1, nextCorrect + textWrong)) * 100);
        const cpm = calculateCpm(nextKeys, finalElapsed);
        setElapsedMs(finalElapsed);
        setTextDone(true);
        soundFx.fanfare(soundEnabled);
        onCompletePractice({
          mode: 'text',
          subLabel: textSubMode === 'short' ? '짧은 글 연습' : '긴 글 연습',
          cpm,
          accuracy: acc,
          gradeGroup,
        });
      } else {
        setTextIndex((i) => i + 1);
      }
    } else {
      soundFx.typo(soundEnabled);
      setTextWrong((w) => w + 1);
      setTypedDraft('');
      setTextFeedback({
        status: 'err',
        message: '틀린 글자나 문장부호가 있어요. 한 번 더 확인하고 입력해 보세요!',
      });
    }
  };

  // 현재 탭의 실시간 통계 계산
  const currentStats = useMemo(() => {
    if (mode === 'position') {
      const total = posCorrect + posWrong;
      const acc = total === 0 ? 100 : Math.round((posCorrect / total) * 100);
      const cpm = calculateCpm(posCorrect, elapsedMs);
      return {
        current: Math.min(posIndex + 1, TOTAL_PRACTICE_ITEMS),
        total: TOTAL_PRACTICE_ITEMS,
        acc,
        cpm,
        done: posDone,
      };
    }
    if (mode === 'word') {
      const total = wordCorrect + wordWrong;
      const acc = total === 0 ? 100 : Math.round((wordCorrect / total) * 100);
      const cpm = calculateCpm(wordKeystrokes, elapsedMs);
      return {
        current: Math.min(wordIndex + 1, TOTAL_PRACTICE_ITEMS),
        total: TOTAL_PRACTICE_ITEMS,
        acc,
        cpm,
        done: wordDone,
      };
    }
    const total = textCorrect + textWrong;
    const acc = total === 0 ? 100 : Math.round((textCorrect / total) * 100);
    const cpm = calculateCpm(textKeystrokes, elapsedMs);
    return {
      current: Math.min(textIndex + 1, Math.max(1, textItems.length)),
      total: Math.max(1, textItems.length),
      acc,
      cpm,
      done: textDone,
    };
  }, [
    mode,
    posCorrect,
    posWrong,
    posIndex,
    posDone,
    wordCorrect,
    wordWrong,
    wordKeystrokes,
    wordIndex,
    wordDone,
    textCorrect,
    textWrong,
    textKeystrokes,
    textIndex,
    textItems.length,
    textDone,
    elapsedMs,
  ]);

  const progressPercent = currentStats.done
    ? 100
    : Math.round(((currentStats.current - 1) / currentStats.total) * 100);

  return (
    <div className="space-y-6">
      {/* 연습 모드 선택 바 */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-4">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setMode('position')}
            className={`flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-bold transition-colors whitespace-nowrap shrink-0 ${
              mode === 'position'
                ? 'bg-blue-600 text-white'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            <Keyboard className="h-4 w-4" />
            <span>1. 자리 연습 (50문제)</span>
          </button>
          <button
            type="button"
            onClick={() => setMode('word')}
            className={`flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-bold transition-colors whitespace-nowrap shrink-0 ${
              mode === 'word'
                ? 'bg-blue-600 text-white'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            <BookOpen className="h-4 w-4" />
            <span>2. 낱말 연습 (50문제)</span>
          </button>
          <button
            type="button"
            onClick={() => setMode('text')}
            className={`flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-bold transition-colors whitespace-nowrap shrink-0 ${
              mode === 'text'
                ? 'bg-blue-600 text-white'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            <FileText className="h-4 w-4" />
            <span>3. 짧은 글 · 긴 글 연습</span>
          </button>
        </div>

        {/* 실시간 지표 (unboxed tabular numerals) */}
        <div className="flex items-center gap-5 text-sm font-medium text-slate-600 tabular-nums">
          <div>
            진행{' '}
            <strong className="text-slate-900">
              {currentStats.done ? currentStats.total : currentStats.current} / {currentStats.total}
            </strong>
          </div>
          <span aria-hidden="true" className="text-slate-300">|</span>
          <div>
            평균 타수{' '}
            <strong className="font-mono text-blue-700">{currentStats.cpm}타</strong>
          </div>
          <span aria-hidden="true" className="text-slate-300">|</span>
          <div>
            정확도{' '}
            <strong
              className={`font-mono ${
                currentStats.acc >= 90 ? 'text-emerald-700' : 'text-amber-700'
              }`}
            >
              {currentStats.acc}%
            </strong>
          </div>
          <span aria-hidden="true" className="text-slate-300">|</span>
          <div className="hidden sm:block text-xs text-slate-500">
            빛의 속도 기준: {targetCpm}타
          </div>
        </div>
      </div>

      {/* 진행률 막대 */}
      <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-200">
        <div
          className="h-full rounded-full bg-blue-600 transition-all duration-200"
          style={{ width: `${progressPercent}%` }}
        />
      </div>

      {/* 1. 자리 연습 */}
      {mode === 'position' && (
        <div className="space-y-5">
          {/* 단계 선택 */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4">
            <div className="flex flex-wrap items-center gap-2">
              {POSITION_STAGES.map((stage) => (
                <button
                  key={stage.id}
                  type="button"
                  onClick={() => setPositionStage(stage.id)}
                  className={`rounded-lg px-3.5 py-2 text-sm font-bold transition-colors whitespace-nowrap shrink-0 ${
                    positionStage === stage.id
                      ? 'bg-slate-900 text-white'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                  }`}
                >
                  {stage.label}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={() => initPositionSession(positionStage)}
              className="flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 whitespace-nowrap shrink-0"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>처음부터 다시</span>
            </button>
          </div>

          {!posDone ? (
            <div className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-2 text-sm text-slate-500">
                <span>
                  {POSITION_STAGES.find((s) => s.id === positionStage)?.description}
                </span>
                <span className="font-mono font-bold text-slate-700 tabular-nums">
                  {posIndex + 1} / {TOTAL_PRACTICE_ITEMS}
                </span>
              </div>

              {/* 제시 글자 카드 */}
              <div
                onClick={() => posInputRef.current?.focus()}
                className="flex flex-col items-center justify-center rounded-2xl bg-slate-50 py-8 cursor-text"
              >
                <div
                  className={`flex h-28 w-28 items-center justify-center rounded-2xl border-2 bg-white text-5xl font-extrabold shadow-sm transition-transform ${
                    posFeedback === 'err'
                      ? 'border-rose-500 text-rose-600 animate-shake-soft'
                      : posFeedback === 'ok'
                        ? 'border-emerald-500 text-slate-900'
                        : 'border-blue-500 text-slate-900'
                  }`}
                >
                  {posItems[posIndex] || ''}
                </div>
                <p className="mt-4 text-sm font-medium text-slate-600">
                  {posFeedback === 'err'
                    ? '앗, 다른 글쇠를 눌렀어요! 아래 파란색 글쇠를 보고 다시 눌러 보세요.'
                    : '키보드에서 파란색으로 표시된 글쇠를 눌러 주세요.'}
                </p>

                {/* 자리 연습용 숨겨진 포커스 입력창 */}
                <input
                  ref={posInputRef}
                  type="text"
                  value=""
                  onChange={() => {}}
                  onKeyDown={handlePositionKeyDown}
                  aria-label="자리 연습 키 입력"
                  className="mt-3 h-9 w-56 rounded-lg border border-slate-300 bg-white px-3 text-center text-sm text-slate-700 focus:border-blue-600 focus:outline-none"
                  placeholder="여기를 클릭하고 글쇠를 누르세요"
                />
              </div>

              {/* 가상 키보드 가이드 */}
              <VirtualKeyboard targetChar={posItems[posIndex] || ''} />
            </div>
          ) : (
            <CompletionCard
              title="자리 연습 50문제 완주!"
              cpm={currentStats.cpm}
              accuracy={currentStats.acc}
              targetCpm={targetCpm}
              onRetry={() => initPositionSession(positionStage)}
              onGoToGames={onGoToGames}
            />
          )}
        </div>
      )}

      {/* 2. 낱말 연습 */}
      {mode === 'word' && (
        <div className="space-y-5">
          {/* 난이도 선택 */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4">
            <div className="flex flex-wrap items-center gap-2">
              {(['beginner', 'intermediate', 'advanced'] as Difficulty[]).map((diff) => (
                <button
                  key={diff}
                  type="button"
                  onClick={() => setWordDifficulty(diff)}
                  className={`rounded-lg px-3.5 py-2 text-sm font-bold transition-colors whitespace-nowrap shrink-0 ${
                    wordDifficulty === diff
                      ? 'bg-slate-900 text-white'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                  }`}
                >
                  {DIFFICULTY_INFO[diff].label}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={() => initWordSession(wordDifficulty)}
              className="flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 whitespace-nowrap shrink-0"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>새 50문제 섞기</span>
            </button>
          </div>

          {!wordDone ? (
            <div className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-10 space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-2 text-sm text-slate-500">
                <span>{DIFFICULTY_INFO[wordDifficulty].description}</span>
                <span className="font-mono font-bold text-slate-700 tabular-nums">
                  {wordIndex + 1} / {TOTAL_PRACTICE_ITEMS}
                </span>
              </div>

              <div className="mx-auto max-w-xl space-y-5 text-center">
                {/* 다음 낱말 미리보기 + 현재 낱말 */}
                <div className="rounded-2xl bg-slate-50 px-6 py-8">
                  <div className="mb-2 text-xs font-medium text-slate-400">
                    제시 낱말
                  </div>
                  <div className="font-display text-5xl sm:text-6xl tracking-wide text-slate-900">
                    {wordItems[wordIndex] || ''}
                  </div>
                  {wordIndex + 1 < wordItems.length && (
                    <div className="mt-4 text-sm text-slate-500">
                      다음 낱말: <span className="font-bold text-slate-700">{wordItems[wordIndex + 1]}</span>
                    </div>
                  )}
                </div>

                {/* IME 안전 입력기 */}
                <ImeTypingInput
                  onSubmit={handleWordSubmit}
                  placeholder="낱말을 쓰고 스페이스바 또는 엔터(Enter)를 누르세요"
                />

                {/* 피드백 */}
                <div className="min-h-6 text-sm font-bold">
                  {wordFeedback.status === 'ok' && (
                    <span className="text-emerald-700">{wordFeedback.message}</span>
                  )}
                  {wordFeedback.status === 'err' && (
                    <span className="text-rose-600">{wordFeedback.message}</span>
                  )}
                  {wordFeedback.status === 'idle' && (
                    <span className="text-slate-500 font-normal">
                      다 입력한 뒤 스페이스바 또는 엔터 키를 눌러 제출해요.
                    </span>
                  )}
                </div>
              </div>
            </div>
          ) : (
            <CompletionCard
              title="낱말 연습 50문제 완주!"
              cpm={currentStats.cpm}
              accuracy={currentStats.acc}
              targetCpm={targetCpm}
              onRetry={() => initWordSession(wordDifficulty)}
              onGoToGames={onGoToGames}
            />
          )}
        </div>
      )}

      {/* 3. 짧은 글 / 긴 글 연습 */}
      {mode === 'text' && (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setTextSubMode('short')}
                className={`rounded-lg px-3.5 py-2 text-sm font-bold transition-colors whitespace-nowrap shrink-0 ${
                  textSubMode === 'short'
                    ? 'bg-slate-900 text-white'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                짧은 글 연습 (문장부호 포함)
              </button>
              <button
                type="button"
                onClick={() => setTextSubMode('long')}
                className={`rounded-lg px-3.5 py-2 text-sm font-bold transition-colors whitespace-nowrap shrink-0 ${
                  textSubMode === 'long'
                    ? 'bg-slate-900 text-white'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                긴 글 연습 (이야기 이어 쓰기)
              </button>

              {textSubMode === 'long' && (
                <div className="flex items-center gap-2 ml-2">
                  {LONG_TEXTS[gradeGroup].map((story) => (
                    <button
                      key={story.id}
                      type="button"
                      onClick={() => initTextSession('long', story.id)}
                      className={`rounded-lg border px-3 py-1.5 text-xs font-bold transition-colors whitespace-nowrap shrink-0 ${
                        selectedLongId === story.id
                          ? 'border-blue-600 bg-blue-50 text-blue-800'
                          : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                      }`}
                    >
                      {story.title}
                    </button>
                  ))}
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={() => initTextSession(textSubMode, selectedLongId)}
              className="flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 whitespace-nowrap shrink-0"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>다시 시작</span>
            </button>
          </div>

          {!textDone ? (
            <div className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 space-y-6">
              <div className="flex items-center justify-between text-sm text-slate-500">
                <span>
                  문장 안의 띄어쓰기와 문장부호(, . ? ! &apos; &quot;)를 그대로 따라 써 보세요.
                </span>
                <span className="font-mono font-bold text-slate-700 tabular-nums">
                  {textIndex + 1} / {textItems.length}
                </span>
              </div>

              {/* 현재 문장 글자별 비교 표시 */}
              <div className="rounded-2xl bg-slate-50 p-6">
                <div className="mb-2 text-xs font-medium text-slate-400">
                  따라 쓸 문장
                </div>
                <p className="text-xl sm:text-2xl font-bold leading-relaxed tracking-wide break-keep">
                  {(textItems[textIndex] || '').split('').map((ch, idx) => {
                    const typedChar = typedDraft[idx];
                    let colorClass = 'text-slate-800';
                    if (typedChar !== undefined) {
                      colorClass =
                        typedChar === ch
                          ? 'text-emerald-700 underline decoration-emerald-400 decoration-2 underline-offset-4'
                          : 'text-rose-600 bg-rose-100 rounded px-0.5';
                    }
                    return (
                      <span key={idx} className={colorClass}>
                        {ch}
                      </span>
                    );
                  })}
                </p>
                {textIndex + 1 < textItems.length && (
                  <p className="mt-4 text-sm text-slate-500">
                    다음 문장: {textItems[textIndex + 1]}
                  </p>
                )}
              </div>

              {/* 문장 입력기 (Enter 키로만 제출) */}
              <ImeTypingInput
                enterOnly
                onSubmit={handleTextSubmit}
                onValueChange={setTypedDraft}
                placeholder="문장을 끝까지 입력한 뒤 엔터(Enter)를 누르세요"
                className="w-full rounded-xl border-2 border-slate-300 bg-white px-5 py-3.5 text-lg sm:text-xl font-bold text-slate-900 placeholder:text-sm placeholder:font-normal placeholder:text-slate-400 focus:border-blue-600 focus:outline-none focus:ring-4 focus:ring-blue-100"
              />

              <div className="min-h-6 text-sm font-bold">
                {textFeedback.status === 'ok' && (
                  <span className="text-emerald-700">{textFeedback.message}</span>
                )}
                {textFeedback.status === 'err' && (
                  <span className="text-rose-600">{textFeedback.message}</span>
                )}
                {textFeedback.status === 'idle' && (
                  <span className="text-slate-500 font-normal">
                    띄어쓰기는 스페이스바, 문장 제출은 엔터(Enter) 키를 눌러 주세요.
                  </span>
                )}
              </div>
            </div>
          ) : (
            <CompletionCard
              title={`${textSubMode === 'short' ? '짧은 글' : '긴 글'} 연습 완료!`}
              cpm={currentStats.cpm}
              accuracy={currentStats.acc}
              targetCpm={targetCpm}
              onRetry={() => initTextSession(textSubMode, selectedLongId)}
              onGoToGames={onGoToGames}
            />
          )}
        </div>
      )}
    </div>
  );
};

interface CompletionCardProps {
  title: string;
  cpm: number;
  accuracy: number;
  targetCpm: number;
  onRetry: () => void;
  onGoToGames: () => void;
}

const CompletionCard: React.FC<CompletionCardProps> = ({
  title,
  cpm,
  accuracy,
  targetCpm,
  onRetry,
  onGoToGames,
}) => {
  const gotLightSpeed = accuracy >= 90 && cpm >= targetCpm;
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center animate-pop-in">
      <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600">
        <CheckCircle2 className="h-8 w-8" />
      </div>
      <h3 className="font-display text-3xl text-slate-900 mb-2">{title}</h3>
      <p className="text-sm text-slate-600 mb-6">
        {gotLightSpeed
          ? `정확도 ${accuracy}%와 ${cpm}타로 [빛의 속도] 목표를 달성했어요!`
          : `오늘의 기록이 저장되었어요. 목표(${targetCpm}타 · 정확도 90% 이상)에 한 걸음 더 가까워졌어요!`}
      </p>

      <div className="mx-auto mb-8 grid max-w-md grid-cols-2 gap-4 rounded-xl bg-slate-50 p-4 tabular-nums">
        <div>
          <div className="text-xs font-medium text-slate-500">평균 타수</div>
          <div className="font-mono text-2xl font-bold text-blue-700">{cpm}타</div>
        </div>
        <div>
          <div className="text-xs font-medium text-slate-500">정확도</div>
          <div className="font-mono text-2xl font-bold text-emerald-700">{accuracy}%</div>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-center gap-3">
        <button
          type="button"
          onClick={onRetry}
          className="flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-5 py-3 text-sm font-bold text-slate-800 hover:bg-slate-50 whitespace-nowrap"
        >
          <RotateCcw className="h-4 w-4" />
          <span>한 번 더 연습하기</span>
        </button>
        <button
          type="button"
          onClick={onGoToGames}
          className="flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-3 text-sm font-bold text-white hover:bg-blue-700 whitespace-nowrap"
        >
          <Trophy className="h-4 w-4" />
          <span>타자 게임 하러 가기</span>
        </button>
      </div>
    </div>
  );
};
