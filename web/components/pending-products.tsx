import type { BenchmarkInfo, Catalog } from "../lib/results";

type Bench = Pick<BenchmarkInfo, "id" | "name" | "pending">;

export function pendingLabel(bench: Bench, product: string, t: (text: string) => string) {
  return bench.pending?.includes(product) ? t("Not completed yet") : null;
}

export default function PendingProducts({benchmarks, catalog, t}: {
  benchmarks: Bench[]; catalog: Catalog; t: (text: string) => string;
}) {
  const ids = [...new Set(benchmarks.flatMap(bench => bench.pending ?? []))];
  if (!ids.length) return null;
  return <p className="pending-products">{ids.map(id => {
    const names = benchmarks.filter(bench => bench.pending?.includes(id)).map(bench => t(bench.name));
    return <span key={id} data-pending={id}><strong>{catalog.productNames[id]}</strong>
      {" · "}{t("Not completed yet")}{benchmarks.length > 1 && ` (${names.join(", ")})`}</span>;
  })}</p>;
}
