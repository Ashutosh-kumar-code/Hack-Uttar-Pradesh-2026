import { SIZE, weave } from "@/lib/motif.ts";

/** The record's own cloth. `animate` throws the shuttle row by row. */
export function Weave({ hash, craft, animate, className = "" }: { hash: string; craft?: string; animate?: boolean; className?: string }) {
  const { rows, yarn } = weave(hash, craft);
  return (
    <svg className={`weave ${animate ? "weaving" : ""} ${className}`} viewBox={`0 0 ${SIZE} ${SIZE}`} aria-hidden="true" key={animate ? hash : undefined}>
      <rect width={SIZE} height={SIZE} fill={yarn.ground} />
      {rows.map((r, i) => (
        <g key={i} style={animate ? { animationDelay: `${i * 22}ms` } : undefined}>
          <path d={r.main} fill={yarn.main} />
          <path d={r.accent} fill={yarn.accent} />
        </g>
      ))}
    </svg>
  );
}
