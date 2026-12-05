import React from 'react';

interface EmptyStateProps {
  eyebrow?: string;
  title: string;
  description: string;
  action?: React.ReactNode;
}

export const EmptyState: React.FC<EmptyStateProps> = ({
  eyebrow = 'Ledger Entry',
  title,
  description,
  action,
}) => {
  return (
    <div className="border border-dashed border-[#352A28]/25 bg-[#E6D5BE]/25 px-6 py-12 text-center">
      <div className="mx-auto w-12 h-12 border border-[#352A28]/20 bg-[#F4EEE5] flex items-center justify-center mb-4 font-editorial italic text-xl text-[#702C43]">
        ₹
      </div>
      <p className="text-[11px] uppercase tracking-[0.2em] text-[#B8755A] font-medium mb-1.5">
        {eyebrow}
      </p>
      <h3 className="font-editorial text-2xl font-semibold text-[#352A28] mb-2">
        {title}
      </h3>
      <p className="text-sm text-[#352A28]/70 max-w-md mx-auto leading-relaxed mb-6">
        {description}
      </p>
      {action && <div className="flex justify-center">{action}</div>}
    </div>
  );
};
