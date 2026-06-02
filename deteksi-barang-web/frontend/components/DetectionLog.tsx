"use client";

import { Button } from "@/components/ui/button";
import { ClassBadge } from "./ClassBadge";
import type { LogEntry } from "@/types/detection";

interface DetectionLogProps {
  log: LogEntry[];
  onClear: () => void;
}

export function DetectionLog({ log, onClear }: DetectionLogProps) {
  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center justify-between">
        <p className="text-sm text-[#9ca3af]">
          <span className="font-bold text-white">{log.length}</span> entri log (update tiap 5 detik)
        </p>
        <Button
          onClick={onClear}
          size="sm"
          variant="outline"
          className="border-[#2a2a2a] text-[#9ca3af] hover:text-white text-xs h-7"
          disabled={log.length === 0}
        >
          Clear Log
        </Button>
      </div>

      {log.length === 0 ? (
        <div className="bg-[#111] rounded-xl border border-[#2a2a2a] flex items-center justify-center py-12 text-[#4b5563] text-sm">
          Belum ada log — mulai deteksi untuk merekam
        </div>
      ) : (
        <div className="bg-[#111] rounded-xl border border-[#2a2a2a] overflow-hidden">
          <table className="w-full text-xs">
            <thead>
              <tr className="border-b border-[#2a2a2a] text-[#6b7280]">
                <th className="px-4 py-2 text-left font-medium">Waktu</th>
                <th className="px-4 py-2 text-left font-medium">Total</th>
                <th className="px-4 py-2 text-left font-medium">Class</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#1a1a1a]">
              {log.map((entry) => (
                <tr key={entry.id} className="hover:bg-[#1a1a1a]">
                  <td className="px-4 py-2 font-mono text-[#9ca3af] whitespace-nowrap">
                    {entry.timestamp}
                  </td>
                  <td className="px-4 py-2 text-white font-bold">{entry.total}</td>
                  <td className="px-4 py-2">
                    <div className="flex flex-wrap gap-1">
                      {entry.classes.slice(0, 5).map((cls, i) => (
                        <ClassBadge key={i} classId={i} className={cls} />
                      ))}
                      {entry.classes.length > 5 && (
                        <span className="text-[#6b7280]">+{entry.classes.length - 5}</span>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
