"use client";

import type { Detection } from "@/types/detection";
import { classColor } from "./ClassBadge";

interface DetectionListProps {
  detections: Detection[];
}

// Group by class and keep highest confidence per class
function groupDetections(detections: Detection[]) {
  const map = new Map<string, { count: number; maxConf: number; classId: number }>();
  for (const d of detections) {
    const existing = map.get(d.class_name);
    if (!existing) {
      map.set(d.class_name, { count: 1, maxConf: d.confidence, classId: d.class_id });
    } else {
      existing.count++;
      if (d.confidence > existing.maxConf) existing.maxConf = d.confidence;
    }
  }
  return [...map.entries()]
    .sort((a, b) => b[1].maxConf - a[1].maxConf)
    .map(([name, info]) => ({ name, ...info }));
}

export function DetectionList({ detections }: DetectionListProps) {
  const grouped = groupDetections(detections);

  return (
    <div className="flex flex-col h-[516px] bg-[#1f1f1f] rounded-lg overflow-hidden">
      <div className="flex items-center justify-between px-4 py-3 border-b border-[#2a2a2a]">
        <span className="text-xs font-semibold tracking-wider text-[#9ca3af] uppercase">
          Terdeteksi
        </span>
        <span className="text-xs font-bold text-[#6366f1]">
          {detections.length} obj
        </span>
      </div>

      <div className="flex-1 overflow-y-auto scrollbar-thin">
        {grouped.length === 0 ? (
          <div className="flex items-center justify-center h-full text-[#4b5563] text-sm">
            Tidak ada deteksi
          </div>
        ) : (
          <ul className="divide-y divide-[#1f1f1f]">
            {grouped.map((item) => {
              const color = classColor(item.classId);
              const conf = Math.round(item.maxConf * 100);
              const isHigh = conf >= 70;

              return (
                <li key={item.name} className="px-4 py-3 flex items-center gap-3">
                  <span
                    className="flex-shrink-0 w-2.5 h-2.5 rounded-full"
                    style={{ backgroundColor: color }}
                  />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-medium text-white truncate">{item.name}</span>
                      <span className="text-xs text-[#6b7280] flex-shrink-0">×{item.count}</span>
                    </div>
                    <div className="flex items-center gap-2 mt-1">
                      <div className="flex-1 h-1 rounded-full bg-[#2a2a2a] overflow-hidden">
                        <div
                          className="h-full rounded-full transition-all duration-300"
                          style={{
                            width: `${conf}%`,
                            backgroundColor: isHigh ? "#22c55e" : conf >= 40 ? "#f59e0b" : "#ef4444",
                          }}
                        />
                      </div>
                      <span
                        className="text-xs font-mono flex-shrink-0"
                        style={{ color: isHigh ? "#22c55e" : conf >= 40 ? "#f59e0b" : "#ef4444" }}
                      >
                        {conf}%
                      </span>
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
}
