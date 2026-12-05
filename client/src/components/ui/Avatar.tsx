import React, { useState } from 'react';

interface AvatarProps {
  name: string;
  initials: string;
  src?: string;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
}

const SIZE_CLASSES: Record<NonNullable<AvatarProps['size']>, string> = {
  xs: 'w-6 h-6 text-[10px]',
  sm: 'w-8 h-8 text-xs',
  md: 'w-10 h-10 text-sm',
  lg: 'w-12 h-12 text-base',
  xl: 'w-16 h-16 text-lg',
};

export const Avatar: React.FC<AvatarProps> = ({
  name,
  initials,
  src,
  size = 'md',
  className = '',
}) => {
  const [imgError, setImgError] = useState(false);

  return (
    <div
      title={name}
      className={`relative inline-flex items-center justify-center rounded-full overflow-hidden shrink-0 border border-[#352A28]/20 bg-[#E6D5BE] text-[#352A28] font-medium tracking-wide ${SIZE_CLASSES[size]} ${className}`}
    >
      {src && !imgError ? (
        <img
          src={src}
          alt={name}
          onError={() => setImgError(true)}
          className="w-full h-full object-cover"
        />
      ) : (
        <span>{initials}</span>
      )}
    </div>
  );
};

interface AvatarStackProps {
  members: Array<{ userId: string; name: string; initials: string; avatarUrl?: string }>;
  max?: number;
  size?: 'xs' | 'sm' | 'md';
}

export const AvatarStack: React.FC<AvatarStackProps> = ({
  members,
  max = 4,
  size = 'sm',
}) => {
  const visible = members.slice(0, max);
  const remaining = members.length - visible.length;

  return (
    <div className="flex items-center -space-x-2">
      {visible.map((m) => (
        <Avatar
          key={m.userId}
          name={m.name}
          initials={m.initials}
          src={m.avatarUrl}
          size={size}
          className="ring-2 ring-[#F4EEE5]"
        />
      ))}
      {remaining > 0 && (
        <span
          className={`inline-flex items-center justify-center rounded-full bg-[#352A28] text-[#F4EEE5] ring-2 ring-[#F4EEE5] font-ledger font-medium ${
            size === 'xs'
              ? 'w-6 h-6 text-[10px]'
              : size === 'md'
              ? 'w-10 h-10 text-xs'
              : 'w-8 h-8 text-[11px]'
          }`}
        >
          +{remaining}
        </span>
      )}
    </div>
  );
};
