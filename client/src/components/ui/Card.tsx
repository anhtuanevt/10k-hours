import { clsx } from 'clsx';
import type { ReactNode } from 'react';

interface CardProps {
  children: ReactNode;
  className?: string;
  dark?: boolean;
  onClick?: () => void;
}

export default function Card({ children, className, dark = false, onClick }: CardProps) {
  return (
    <div
      onClick={onClick}
      className={clsx(
        'rounded-2xl p-5',
        dark
          ? 'bg-[#2c1a0a] text-white shadow-[0_4px_24px_rgba(44,26,10,0.25)]'
          : 'bg-[#fffbf2] text-[#2c1a0a] shadow-[0_2px_16px_rgba(180,120,60,0.10),_0_1px_4px_rgba(180,120,60,0.06)]',
        onClick && 'cursor-pointer',
        className
      )}
    >
      {children}
    </div>
  );
}
