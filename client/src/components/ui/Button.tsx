import React from 'react';

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'outline' | 'ghost' | 'clay';
  size?: 'sm' | 'md' | 'lg';
  isLoading?: boolean;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
}

export const Button: React.FC<ButtonProps> = ({
  variant = 'primary',
  size = 'md',
  isLoading = false,
  leftIcon,
  rightIcon,
  children,
  className = '',
  disabled,
  ...props
}) => {
  const base =
    'inline-flex items-center justify-center gap-2 font-medium tracking-tight transition-all duration-200 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#702C43]';

  const variants: Record<NonNullable<ButtonProps['variant']>, string> = {
    primary:
      'bg-[#702C43] text-[#F4EEE5] hover:bg-[#5B2235] border border-[#702C43] shadow-editorial-sm',
    secondary:
      'bg-[#E6D5BE] text-[#352A28] hover:bg-[#DEC8AA] border border-[#352A28]/15',
    outline:
      'bg-transparent text-[#352A28] hover:bg-[#E6D5BE]/50 border border-[#352A28]/25',
    ghost:
      'bg-transparent text-[#352A28]/80 hover:text-[#352A28] hover:bg-[#E6D5BE]/40 border border-transparent',
    clay:
      'bg-[#B8755A] text-[#F4EEE5] hover:bg-[#A3654C] border border-[#B8755A]',
  };

  const sizes: Record<NonNullable<ButtonProps['size']>, string> = {
    sm: 'text-xs px-3 py-1.5 rounded-sm',
    md: 'text-sm px-4 py-2.5 rounded-sm',
    lg: 'text-sm px-6 py-3.5 rounded-sm',
  };

  return (
    <button
      disabled={disabled || isLoading}
      className={`${base} ${variants[variant]} ${sizes[size]} ${className}`}
      {...props}
    >
      {isLoading ? (
        <span className="w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin" />
      ) : (
        leftIcon
      )}
      <span>{children}</span>
      {!isLoading && rightIcon}
    </button>
  );
};
