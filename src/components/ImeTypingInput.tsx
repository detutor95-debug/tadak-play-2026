import React, { useEffect, useRef, useState } from 'react';

interface ImeTypingInputProps {
  onSubmit: (value: string) => void;
  onValueChange?: (value: string) => void;
  placeholder?: string;
  disabled?: boolean;
  /** true이면 문장 연습용으로 Enter 키로만 제출하고 스페이스바는 띄어쓰기로 허용 */
  enterOnly?: boolean;
  className?: string;
  ariaLabel?: string;
}

/**
 * 한국어 IME 조합 잔류 글자 방지 전용 입력기 컴포넌트
 * - 자동 제출 없음 (오직 Enter 또는 Space 입력 시에만 제출)
 * - 제출 시 inputKey를 1 증가시켜 DOM을 새로 마운트하고 즉시 autoFocus로 포커스 복원
 * - 빈 칸 상태에서 Enter/Space 입력 시 오타 처리 없이 무시
 */
export const ImeTypingInput: React.FC<ImeTypingInputProps> = ({
  onSubmit,
  onValueChange,
  placeholder = '여기에 글자를 입력하고 스페이스바 또는 엔터를 누르세요',
  disabled = false,
  enterOnly = false,
  className = '',
  ariaLabel = '타자 입력창',
}) => {
  const [inputKey, setInputKey] = useState(0);
  const [value, setValue] = useState('');
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!disabled && inputRef.current) {
      inputRef.current.focus();
    }
  }, [inputKey, disabled]);

  const resetInput = () => {
    setValue('');
    onValueChange?.('');
    setInputKey((prev) => prev + 1);
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (disabled) return;
    const raw = e.target.value;

    if (!enterOnly && raw.endsWith(' ')) {
      const trimmed = raw.trim();
      resetInput();
      if (trimmed.length > 0) {
        onSubmit(trimmed);
      }
      return;
    }

    setValue(raw);
    onValueChange?.(raw);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (disabled) return;
    if (e.key === 'Enter') {
      e.preventDefault();
      const trimmed = e.currentTarget.value.trim();
      resetInput();
      if (trimmed.length > 0) {
        onSubmit(trimmed);
      }
    }
  };

  return (
    <input
      key={inputKey}
      ref={inputRef}
      type="text"
      autoFocus
      disabled={disabled}
      value={value}
      onChange={handleChange}
      onKeyDown={handleKeyDown}
      placeholder={placeholder}
      aria-label={ariaLabel}
      autoComplete="off"
      autoCorrect="off"
      autoCapitalize="off"
      spellCheck={false}
      className={
        className ||
        'w-full rounded-xl border-2 border-slate-300 bg-white px-5 py-3.5 text-center text-xl font-bold text-slate-900 placeholder:text-sm placeholder:font-normal placeholder:text-slate-400 focus:border-blue-600 focus:outline-none focus:ring-4 focus:ring-blue-100 transition-colors'
      }
    />
  );
};
