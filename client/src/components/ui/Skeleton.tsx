import React from 'react';

interface SkeletonProps {
  className?: string;
  variant?: 'text' | 'card' | 'circle';
}

export const Skeleton: React.FC<SkeletonProps> = ({
  className = '',
  variant = 'text',
}) => {
  const baseClass = 'animate-pulse bg-slate-200 rounded';

  const variantClass = {
    text: 'h-4 w-full rounded',
    card: 'h-32 w-full rounded-xl',
    circle: 'rounded-full',
  }[variant];

  return <div className={`${baseClass} ${variantClass} ${className}`} />;
};

export default Skeleton;
