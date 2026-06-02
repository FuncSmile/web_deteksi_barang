"use client";

const PALETTE = [
  "#6366f1","#8b5cf6","#ec4899","#f43f5e","#f97316",
  "#eab308","#22c55e","#14b8a6","#06b6d4","#3b82f6",
  "#a855f7","#e11d48","#d97706","#65a30d","#0891b2",
  "#7c3aed","#db2777","#ea580c","#84cc16","#0284c7",
  "#c026d3","#16a34a","#ca8a04","#0e7490","#4f46e5",
  "#059669",
];

export function classColor(classId: number): string {
  return PALETTE[classId % PALETTE.length];
}

interface ClassBadgeProps {
  classId: number;
  className: string;
}

export function ClassBadge({ classId, className: cls }: ClassBadgeProps) {
  const color = classColor(classId);
  return (
    <span
      className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium"
      style={{ backgroundColor: color + "22", color, border: `1px solid ${color}55` }}
    >
      {cls}
    </span>
  );
}
