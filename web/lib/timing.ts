import type { Metric, Performance, ProductTiming } from "./results.ts";

export const intervals: Record<string,string> = {
  session:"Session length", typed:"Typed task", audio:"Spoken task",
  first:"First action", switch:"Switch to red", silence:"Time to silence",
};

export function timingMetrics(data?: Performance): Metric[] {
  if (!data) return [];
  const keys = new Set(Object.values(data).flatMap(record => Object.keys(record.times)));
  return Array.from(keys, key => {
    // A short session may mean an early exit. MiniWoB clocks start at different events.
    const comparable = (key === "first" || key === "switch") &&
      Object.values(data).every(record => (record.times[key]?.n ?? 0) > 0);
    return { id:"time-"+key, label:intervals[key]+" · P50", direction:"asc", unit:"ms",
      decimals:1, highlightBest:comparable, comparisonMode:comparable ? undefined : "reported" };
  });
}

export function timingValue(record:ProductTiming | undefined, id:string) {
  return id.startsWith("time-") ? record?.times[id.slice(5)] : undefined;
}

export function seconds(ms:number | null) {
  return ms === null ? "—" : (ms < 9995 ? (Math.round(ms / 10) / 100).toFixed(2) : (Math.round(ms / 100) / 10).toFixed(1)) + " s";
}
