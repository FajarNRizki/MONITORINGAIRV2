import type { ClassificationRange } from '@/types';

interface ClassificationBadgeProps {
  range: ClassificationRange | null;
}

// Map Tailwind bg classes to actual colors for inline styling
const colorMap: Record<string, { bg: string; text: string }> = {
  'bg-red-700': { bg: 'rgba(185, 28, 28, 0.2)', text: '#fca5a5' },
  'bg-orange-500': { bg: 'rgba(249, 115, 22, 0.2)', text: '#fdba74' },
  'bg-green-500': { bg: 'rgba(34, 197, 94, 0.2)', text: '#86efac' },
  'bg-blue-500': { bg: 'rgba(59, 130, 246, 0.2)', text: '#93c5fd' },
  'bg-purple-700': { bg: 'rgba(126, 34, 206, 0.2)', text: '#d8b4fe' },
};

export function ClassificationBadge({ range }: ClassificationBadgeProps) {
  if (!range) {
    return (
      <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-medium bg-surface-700 text-surface-400">
        Tidak diklasifikasikan
      </span>
    );
  }

  const colors = colorMap[range.color] ?? { bg: 'rgba(100,100,100,0.2)', text: '#ccc' };

  return (
    <span
      className="inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold"
      style={{
        backgroundColor: colors.bg,
        color: colors.text,
      }}
    >
      {range.label}
    </span>
  );
}
