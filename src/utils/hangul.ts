import { Difficulty, GradeGroup } from '../types';

const CHOSEONG = [
  'ㄱ', 'ㄲ', 'ㄴ', 'ㄷ', 'ㄸ', 'ㄹ', 'ㅁ', 'ㅂ', 'ㅃ', 'ㅅ',
  'ㅆ', 'ㅇ', 'ㅈ', 'ㅉ', 'ㅊ', 'ㅋ', 'ㅌ', 'ㅍ', 'ㅎ',
];

const JUNGSEONG_ATOMIC: string[][] = [
  ['ㅏ'],
  ['ㅐ'],
  ['ㅑ'],
  ['ㅒ'],
  ['ㅓ'],
  ['ㅔ'],
  ['ㅕ'],
  ['ㅖ'],
  ['ㅗ'],
  ['ㅗ', 'ㅏ'], // ㅘ
  ['ㅗ', 'ㅐ'], // ㅙ
  ['ㅗ', 'ㅣ'], // ㅚ
  ['ㅛ'],
  ['ㅜ'],
  ['ㅜ', 'ㅓ'], // ㅝ
  ['ㅜ', 'ㅔ'], // ㅞ
  ['ㅜ', 'ㅣ'], // ㅟ
  ['ㅠ'],
  ['ㅡ'],
  ['ㅡ', 'ㅣ'], // ㅢ
  ['ㅣ'],
];

const JONGSEONG_ATOMIC: string[][] = [
  [], // 없음
  ['ㄱ'],
  ['ㄲ'],
  ['ㄱ', 'ㅅ'], // ㄳ
  ['ㄴ'],
  ['ㄴ', 'ㅈ'], // ㄵ
  ['ㄴ', 'ㅎ'], // ㄶ
  ['ㄷ'],
  ['ㄹ'],
  ['ㄹ', 'ㄱ'], // ㄺ
  ['ㄹ', 'ㅁ'], // ㄻ
  ['ㄹ', 'ㅂ'], // ㄼ
  ['ㄹ', 'ㅅ'], // ㄽ
  ['ㄹ', 'ㅌ'], // ㄾ
  ['ㄹ', 'ㅍ'], // ㄿ
  ['ㄹ', 'ㅎ'], // ㅀ
  ['ㅁ'],
  ['ㅂ'],
  ['ㅂ', 'ㅅ'], // ㅄ
  ['ㅅ'],
  ['ㅆ'],
  ['ㅇ'],
  ['ㅈ'],
  ['ㅊ'],
  ['ㅋ'],
  ['ㅌ'],
  ['ㅍ'],
  ['ㅎ'],
];

export const MIDDLE_ROW_JAMO = new Set([
  'ㅁ', 'ㄴ', 'ㅇ', 'ㄹ', 'ㅎ', 'ㅗ', 'ㅓ', 'ㅏ', 'ㅣ',
]);

export const TOP_ROW_JAMO = new Set([
  'ㅂ', 'ㅈ', 'ㄷ', 'ㄱ', 'ㅅ', 'ㅛ', 'ㅕ', 'ㅑ', 'ㅐ', 'ㅔ',
]);

export const BOTTOM_ROW_JAMO = new Set([
  'ㅋ', 'ㅌ', 'ㅊ', 'ㅍ', 'ㅠ', 'ㅜ', 'ㅡ',
]);

export const DOUBLE_JAMO = new Set([
  'ㅃ', 'ㅉ', 'ㄸ', 'ㄲ', 'ㅆ', 'ㅒ', 'ㅖ',
]);

const MIDDLE_AND_TOP_SET = new Set([...MIDDLE_ROW_JAMO, ...TOP_ROW_JAMO]);

/**
 * 한글 문자열을 두벌식 타자 기준의 낱자(자모) 배열로 완전 분해합니다.
 */
export function decomposeToAtomicJamo(text: string): string[] {
  const result: string[] = [];
  for (const ch of text) {
    const code = ch.charCodeAt(0);
    if (code >= 0xac00 && code <= 0xd7a3) {
      const offset = code - 0xac00;
      const choIdx = Math.floor(offset / (21 * 28));
      const jungIdx = Math.floor((offset % (21 * 28)) / 28);
      const jongIdx = offset % 28;

      result.push(CHOSEONG[choIdx]);
      result.push(...JUNGSEONG_ATOMIC[jungIdx]);
      if (jongIdx > 0) {
        result.push(...JONGSEONG_ATOMIC[jongIdx]);
      }
    } else if (ch !== ' ') {
      result.push(ch);
    }
  }
  return result;
}

/**
 * 두벌식 타수 계산을 위한 실제 타건 수(쌍자음은 Shift 포함 2타 또는 1타 기준 - 초등 타자 표준에 맞춰 자모 분해 길이 사용)
 */
export function countKeystrokes(text: string): number {
  let count = 0;
  for (const ch of text) {
    if (ch === ' ') {
      count += 1;
      continue;
    }
    const code = ch.charCodeAt(0);
    if (code >= 0xac00 && code <= 0xd7a3) {
      const offset = code - 0xac00;
      const choIdx = Math.floor(offset / (21 * 28));
      const jungIdx = Math.floor((offset % (21 * 28)) / 28);
      const jongIdx = offset % 28;
      const cho = CHOSEONG[choIdx];
      count += DOUBLE_JAMO.has(cho) ? 2 : 1;
      count += JUNGSEONG_ATOMIC[jungIdx].reduce(
        (acc, j) => acc + (DOUBLE_JAMO.has(j) ? 2 : 1),
        0
      );
      if (jongIdx > 0) {
        count += JONGSEONG_ATOMIC[jongIdx].reduce(
          (acc, j) => acc + (DOUBLE_JAMO.has(j) ? 2 : 1),
          0
        );
      }
    } else {
      count += 1;
    }
  }
  return count;
}

/**
 * 초급: 두벌식 가운데 줄(ㅁ,ㄴ,ㅇ,ㄹ,ㅎ,ㅗ,ㅓ,ㅏ,ㅣ) 외의 자모가 단 하나도 없는 순수 단어인지 엄격 검증
 */
export function isPureMiddleRowWord(word: string): boolean {
  if (!word || word.length < 2) return false;
  const jamos = decomposeToAtomicJamo(word);
  return jamos.length > 0 && jamos.every((j) => MIDDLE_ROW_JAMO.has(j));
}

/**
 * 중급: 가운데 줄 + 윗줄 단자모만 사용(아랫줄 ㅋㅌㅊㅍㅜㅠㅡ 및 쌍자음 ㄲㄸㅃㅆㅉㅒㅖ 제외)
 */
export function isMiddleAndTopWord(word: string): boolean {
  if (!word || word.length < 2) return false;
  const jamos = decomposeToAtomicJamo(word);
  return jamos.length > 0 && jamos.every((j) => MIDDLE_AND_TOP_SET.has(j));
}

/**
 * 고급: 전체 자판 단어인지 검증
 */
export function isValidKoreanWord(word: string): boolean {
  if (!word || word.length < 2) return false;
  for (const ch of word) {
    const code = ch.charCodeAt(0);
    if (code < 0xac00 || code > 0xd7a3) return false;
  }
  return true;
}

/**
 * 배열을 무작위로 섞은 뒤, 연속 중복 없이 원하는 개수(예: 50개)를 생성합니다.
 */
export function buildNonRepeatingSequence<T>(pool: T[], totalCount: number): T[] {
  if (pool.length === 0) return [];
  if (pool.length === 1) return Array.from({ length: totalCount }, () => pool[0]);

  const result: T[] = [];
  let lastItem: T | null = null;

  while (result.length < totalCount) {
    const chunk = [...pool];
    for (let i = chunk.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [chunk[i], chunk[j]] = [chunk[j], chunk[i]];
    }
    if (lastItem !== null && chunk[0] === lastItem && chunk.length > 1) {
      const swapIdx = 1 + Math.floor(Math.random() * (chunk.length - 1));
      [chunk[0], chunk[swapIdx]] = [chunk[swapIdx], chunk[0]];
    }
    for (const item of chunk) {
      if (result.length >= totalCount) break;
      if (item !== lastItem) {
        result.push(item);
        lastItem = item;
      }
    }
  }
  return result;
}

export function calculateCpm(totalKeystrokes: number, elapsedMs: number): number {
  if (elapsedMs < 800 || totalKeystrokes <= 0) return 0;
  const minutes = elapsedMs / 60000;
  return Math.min(999, Math.round(totalKeystrokes / minutes));
}

export function getDifficultyMultiplier(difficulty: Difficulty): number {
  switch (difficulty) {
    case 'beginner':
      return 1.0;
    case 'intermediate':
      return 1.3;
    case 'advanced':
      return 1.6;
  }
}

export function getTargetCpmForGrade(gradeGroup: GradeGroup): number {
  switch (gradeGroup) {
    case 'low':
      return 100;
    case 'mid':
      return 150;
    case 'high':
      return 180;
  }
}
