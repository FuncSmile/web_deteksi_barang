"use client";

type Status = "connecting" | "connected" | "disconnected" | "error";

const STATUS_CONFIG: Record<Status, { label: string; color: string; pulse: boolean }> = {
  connected:    { label: "LIVE",         color: "#22c55e", pulse: true  },
  connecting:   { label: "CONNECTING",   color: "#f59e0b", pulse: true  },
  disconnected: { label: "DISCONNECTED", color: "#6b7280", pulse: false },
  error:        { label: "ERROR",        color: "#ef4444", pulse: false },
};

export function ConnectionStatus({ status }: { status: Status }) {
  const cfg = STATUS_CONFIG[status];
  return (
    <div className="flex items-center gap-2">
      <span className="relative flex h-2.5 w-2.5">
        {cfg.pulse && (
          <span
            className="animate-ping absolute inline-flex h-full w-full rounded-full opacity-75"
            style={{ backgroundColor: cfg.color }}
          />
        )}
        <span
          className="relative inline-flex rounded-full h-2.5 w-2.5"
          style={{ backgroundColor: cfg.color }}
        />
      </span>
      <span className="text-xs font-semibold tracking-wider" style={{ color: cfg.color }}>
        {cfg.label}
      </span>
    </div>
  );
}
