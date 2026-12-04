import React from 'react';

interface VirtualKeyboardProps {
  targetChar: string;
}

interface KeyDef {
  code: string;
  primary: string; // 기본 한글 또는 기호
  shift?: string; // Shift 누를 때
  subEng: string; // 영문 각인
  finger: string;
  hand: 'left' | 'right';
  widthClass?: string;
}

const KEYBOARD_ROWS: KeyDef[][] = [
  // 숫자 & 문장부호 상단 열 (연습용 핵심 키 강조)
  [
    { code: 'Digit1', primary: '1', shift: '!', subEng: '', finger: '왼손 새끼', hand: 'left' },
    { code: 'Digit2', primary: '2', shift: '@', subEng: '', finger: '왼손 약지', hand: 'left' },
    { code: 'Digit3', primary: '3', shift: '#', subEng: '', finger: '왼손 중지', hand: 'left' },
    { code: 'Digit4', primary: '4', shift: '$', subEng: '', finger: '왼손 검지', hand: 'left' },
    { code: 'Digit5', primary: '5', shift: '%', subEng: '', finger: '왼손 검지', hand: 'left' },
    { code: 'Digit6', primary: '6', shift: '^', subEng: '', finger: '오른손 검지', hand: 'right' },
    { code: 'Digit7', primary: '7', shift: '&', subEng: '', finger: '오른손 검지', hand: 'right' },
    { code: 'Digit8', primary: '8', shift: '*', subEng: '', finger: '오른손 중지', hand: 'right' },
    { code: 'Digit9', primary: '9', shift: '(', subEng: '', finger: '오른손 약지', hand: 'right' },
    { code: 'Digit0', primary: '0', shift: ')', subEng: '', finger: '오른손 새끼', hand: 'right' },
    { code: 'Minus', primary: '-', shift: '_', subEng: '', finger: '오른손 새끼', hand: 'right' },
  ],
  // 윗줄 (ㅂㅈㄷㄱㅅ ㅛㅕㅑㅐㅔ)
  [
    { code: 'KeyQ', primary: 'ㅂ', shift: 'ㅃ', subEng: 'Q', finger: '왼손 새끼', hand: 'left' },
    { code: 'KeyW', primary: 'ㅈ', shift: 'ㅉ', subEng: 'W', finger: '왼손 약지', hand: 'left' },
    { code: 'KeyE', primary: 'ㄷ', shift: 'ㄸ', subEng: 'E', finger: '왼손 중지', hand: 'left' },
    { code: 'KeyR', primary: 'ㄱ', shift: 'ㄲ', subEng: 'R', finger: '왼손 검지', hand: 'left' },
    { code: 'KeyT', primary: 'ㅅ', shift: 'ㅆ', subEng: 'T', finger: '왼손 검지', hand: 'left' },
    { code: 'KeyY', primary: 'ㅛ', subEng: 'Y', finger: '오른손 검지', hand: 'right' },
    { code: 'KeyU', primary: 'ㅕ', subEng: 'U', finger: '오른손 검지', hand: 'right' },
    { code: 'KeyI', primary: 'ㅑ', subEng: 'I', finger: '오른손 중지', hand: 'right' },
    { code: 'KeyO', primary: 'ㅐ', shift: 'ㅒ', subEng: 'O', finger: '오른손 약지', hand: 'right' },
    { code: 'KeyP', primary: 'ㅔ', shift: 'ㅖ', subEng: 'P', finger: '오른손 새끼', hand: 'right' },
  ],
  // 가운데 줄 (ㅁㄴㅇㄹㅎ ㅗㅓㅏㅣ ;)
  [
    { code: 'KeyA', primary: 'ㅁ', subEng: 'A', finger: '왼손 새끼', hand: 'left' },
    { code: 'KeyS', primary: 'ㄴ', subEng: 'S', finger: '왼손 약지', hand: 'left' },
    { code: 'KeyD', primary: 'ㅇ', subEng: 'D', finger: '왼손 중지', hand: 'left' },
    { code: 'KeyF', primary: 'ㄹ', subEng: 'F', finger: '왼손 검지', hand: 'left' },
    { code: 'KeyG', primary: 'ㅎ', subEng: 'G', finger: '왼손 검지', hand: 'left' },
    { code: 'KeyH', primary: 'ㅗ', subEng: 'H', finger: '오른손 검지', hand: 'right' },
    { code: 'KeyJ', primary: 'ㅓ', subEng: 'J', finger: '오른손 검지', hand: 'right' },
    { code: 'KeyK', primary: 'ㅏ', subEng: 'K', finger: '오른손 중지', hand: 'right' },
    { code: 'KeyL', primary: 'ㅣ', subEng: 'L', finger: '오른손 약지', hand: 'right' },
    { code: 'Semicolon', primary: ';', shift: ':', subEng: '', finger: '오른손 새끼', hand: 'right' },
    { code: 'Quote', primary: "'", shift: '"', subEng: '', finger: '오른손 새끼', hand: 'right' },
  ],
  // 아랫줄 (ㅋㅌㅊㅍ ㅠㅜㅡ , . ?)
  [
    { code: 'ShiftLeft', primary: 'Shift', subEng: '왼쪽', finger: '왼손 새끼', hand: 'left', widthClass: 'w-16' },
    { code: 'KeyZ', primary: 'ㅋ', subEng: 'Z', finger: '왼손 새끼', hand: 'left' },
    { code: 'KeyX', primary: 'ㅌ', subEng: 'X', finger: '왼손 약지', hand: 'left' },
    { code: 'KeyC', primary: 'ㅊ', subEng: 'C', finger: '왼손 중지', hand: 'left' },
    { code: 'KeyV', primary: 'ㅍ', subEng: 'V', finger: '왼손 검지', hand: 'left' },
    { code: 'KeyB', primary: 'ㅠ', subEng: 'B', finger: '왼손 검지', hand: 'left' },
    { code: 'KeyN', primary: 'ㅜ', subEng: 'N', finger: '오른손 검지', hand: 'right' },
    { code: 'KeyM', primary: 'ㅡ', subEng: 'M', finger: '오른손 검지', hand: 'right' },
    { code: 'Comma', primary: ',', shift: '<', subEng: '', finger: '오른손 중지', hand: 'right' },
    { code: 'Period', primary: '.', shift: '>', subEng: '', finger: '오른손 약지', hand: 'right' },
    { code: 'Slash', primary: '/', shift: '?', subEng: '', finger: '오른손 새끼', hand: 'right' },
    { code: 'ShiftRight', primary: 'Shift', subEng: '오른쪽', finger: '오른손 새끼', hand: 'right', widthClass: 'w-16' },
  ],
];

export function findTargetKeyInfo(char: string): { keyDef: KeyDef; needsShift: boolean } | null {
  for (const row of KEYBOARD_ROWS) {
    for (const keyDef of row) {
      if (keyDef.primary === char) {
        return { keyDef, needsShift: false };
      }
      if (keyDef.shift === char) {
        return { keyDef, needsShift: true };
      }
    }
  }
  return null;
}

export const KEY_CODE_TO_CHARS: Record<string, { normal: string; shift?: string }> = {
  Digit1: { normal: '1', shift: '!' },
  Digit9: { normal: '9', shift: '(' },
  Digit0: { normal: '0', shift: ')' },
  Minus: { normal: '-', shift: '_' },
  KeyQ: { normal: 'ㅂ', shift: 'ㅃ' },
  KeyW: { normal: 'ㅈ', shift: 'ㅉ' },
  KeyE: { normal: 'ㄷ', shift: 'ㄸ' },
  KeyR: { normal: 'ㄱ', shift: 'ㄲ' },
  KeyT: { normal: 'ㅅ', shift: 'ㅆ' },
  KeyY: { normal: 'ㅛ' },
  KeyU: { normal: 'ㅕ' },
  KeyI: { normal: 'ㅑ' },
  KeyO: { normal: 'ㅐ', shift: 'ㅒ' },
  KeyP: { normal: 'ㅔ', shift: 'ㅖ' },
  KeyA: { normal: 'ㅁ' },
  KeyS: { normal: 'ㄴ' },
  KeyD: { normal: 'ㅇ' },
  KeyF: { normal: 'ㄹ' },
  KeyG: { normal: 'ㅎ' },
  KeyH: { normal: 'ㅗ' },
  KeyJ: { normal: 'ㅓ' },
  KeyK: { normal: 'ㅏ' },
  KeyL: { normal: 'ㅣ' },
  Semicolon: { normal: ';', shift: ':' },
  Quote: { normal: "'", shift: '"' },
  KeyZ: { normal: 'ㅋ' },
  KeyX: { normal: 'ㅌ' },
  KeyC: { normal: 'ㅊ' },
  KeyV: { normal: 'ㅍ' },
  KeyB: { normal: 'ㅠ' },
  KeyN: { normal: 'ㅜ' },
  KeyM: { normal: 'ㅡ' },
  Comma: { normal: ',', shift: '<' },
  Period: { normal: '.', shift: '>' },
  Slash: { normal: '/', shift: '?' },
};

export const VirtualKeyboard: React.FC<VirtualKeyboardProps> = ({ targetChar }) => {
  const match = findTargetKeyInfo(targetChar);
  const needsShift = match?.needsShift ?? false;
  const activeCode = match?.keyDef.code ?? '';
  const targetHand = match?.keyDef.hand;

  return (
    <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 sm:p-5">
      {/* 손가락 안내 텍스트 바 */}
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-sm">
        <div className="font-medium text-slate-700">
          {match ? (
            <span>
              누를 손가락:{' '}
              <strong className="text-blue-700">{match.keyDef.finger}</strong>
              {needsShift && (
                <span className="ml-2 font-bold text-amber-700">
                  + 반대쪽 Shift(시프트) 함께 누르기!
                </span>
              )}
            </span>
          ) : (
            <span>화면에 나온 글자를 키보드에서 찾아 눌러 보세요</span>
          )}
        </div>
        <div className="text-xs text-slate-500">
          기본 자리 기준: 왼손(ㄹ=F) · 오른손(ㅗ=H/ㅓ=J) · 세미콜론(;)은 오른손 새끼손가락
        </div>
      </div>

      {/* 키보드 열 */}
      <div className="flex flex-col items-center gap-1.5 overflow-x-auto pb-1">
        {KEYBOARD_ROWS.map((row, rowIndex) => (
          <div key={rowIndex} className="flex items-center gap-1.5">
            {row.map((keyDef) => {
              const isTarget = keyDef.code === activeCode;
              const isShiftNeeded =
                needsShift &&
                ((keyDef.code === 'ShiftLeft' && targetHand === 'right') ||
                  (keyDef.code === 'ShiftRight' && targetHand === 'left'));
              const isHomeGuide =
                keyDef.code === 'KeyF' ||
                keyDef.code === 'KeyJ' ||
                keyDef.code === 'Semicolon';

              return (
                <div
                  key={keyDef.code}
                  className={`relative flex h-12 ${
                    keyDef.widthClass || 'w-11 sm:w-12'
                  } flex-col items-center justify-center rounded-lg border text-center transition-transform duration-100 select-none ${
                    isTarget
                      ? 'border-blue-600 bg-blue-600 text-white shadow-sm scale-105 font-bold'
                      : isShiftNeeded
                        ? 'border-amber-500 bg-amber-500 text-white shadow-sm scale-105 font-bold'
                        : 'border-slate-300 bg-white text-slate-800'
                  }`}
                >
                  {keyDef.shift && (
                    <span
                      className={`text-[10px] leading-none ${
                        isTarget && needsShift
                          ? 'text-white font-extrabold underline'
                          : isTarget
                            ? 'text-blue-100'
                            : 'text-slate-400'
                      }`}
                    >
                      {keyDef.shift}
                    </span>
                  )}
                  <span
                    className={`text-sm sm:text-base leading-tight ${
                      keyDef.primary === 'Shift' ? 'text-xs font-bold' : 'font-bold'
                    }`}
                  >
                    {keyDef.primary}
                  </span>
                  {keyDef.subEng && (
                    <span
                      className={`text-[9px] leading-none ${
                        isTarget ? 'text-blue-100' : 'text-slate-400'
                      }`}
                    >
                      {keyDef.subEng}
                    </span>
                  )}
                  {isHomeGuide && !isTarget && (
                    <span
                      aria-hidden="true"
                      className="absolute bottom-1 h-0.5 w-3 rounded-full bg-slate-400"
                    />
                  )}
                </div>
              );
            })}
          </div>
        ))}
      </div>
    </div>
  );
};
