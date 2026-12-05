import React from 'react';

interface BadgeProps {
  variant?: 'burgundy' | 'rose' | 'clay' | 'champagne' | 'espresso';
  children: React.ReactNode;
  className?: string;
}

export const Badge: React.FC<BadgeProps> = ({
  variant = 'champagne',
  children,
  className = '',
}) => {
  const styles: Record<NonNullable<BadgeProps['variant']>, string> = {
    burgundy: 'bg-[#702C43]/12 text-[#702C43] border-[#702C43]/25',
    rose: 'bg-[#C58F91]/25 text-[#352A28] border-[#C58F91]/45',
    clay: 'bg-[#B8755A]/15 text-[#7A442E] border-[#B8755A]/30',
    champagne: 'bg-[#E6D5BE]/70 text-[#352A28] border-[#352A28]/15',
    espresso: 'bg-[#352A28] text-[#F4EEE5] border-[#352A28]',
  };

  return (
    <span
      className={`inline-flex items-center gap-1 px-2.5 py-0.5 text-[11px] font-medium tracking-wide uppercase border rounded-sm ${styles[variant]} ${className}`}
    >
      {children}
    </span>
  );
};
