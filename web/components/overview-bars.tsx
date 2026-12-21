"use client";

import { useEffect, useState } from "react";
import { ArrowRight, Play } from "lucide-react";
import type { Language } from "../lib/i18n";
import type { BenchmarkInfo, Catalog } from "../lib/results";
import { benchmarkHref, trackHref, trackOverview } from "../lib/overview";
import { ScoreRadar, rate, sharedAxes } from "./score-radar";
import ChartSwitch, { type ChartView } from "./chart-switch";
import ExampleDialog from "./example-dialog";

type Local = { language: Language; t: (text: string) => string };

export function SampleButtons({ bench, language, t }: Local & { bench: BenchmarkInfo }) {
  const [open, setOpen] = useState(false);
  const [ready, setReady] = useState(false);
  useEffect(() => setReady(true), []);
  const zh = language === "zh";
  if (!bench.sample) return null;
  return (
    <>
      <span className="sample-buttons">
        <button
          title={t(bench.name)}
          aria-label={`${zh ? "看示例" : "Watch example"} · ${t(bench.name)}`}
          data-sample="example"
          disabled={!ready}
          aria-haspopup="dialog"
          onClick={() => setOpen(true)}
        >
          <Play size={13} fill="currentColor" />
          <span>{zh ? "看示例" : "Watch example"}</span>
        </button>
      </span>
      {open && (
        <ExampleDialog
          title={bench.name}
          description={bench.description}
          benchmarks={[bench]}
          onClose={() => setOpen(false)}
          t={t}
          language={language}
        />
      )}
    </>
  );
}

export function OverviewBars({
  catalog,
  language,
  t,
}: Local & { catalog: Catalog }) {
  const zh = language === "zh";
  const groups = trackOverview(catalog);
  const benchmarks = groups.flatMap(group => group.benchmarks);
  const products = new Map(benchmarks.flatMap(bench =>
    (bench.overview ?? []).map(({ id, name }) => [id, name] as const)
  ));
  const axes = sharedAxes(benchmarks);
  const [view, setView] = useState<ChartView>("radar");
  const canRadar = axes.length >= 3;
  const radar = canRadar && view === "radar";
  return (
    <section className="score-overview" aria-labelledby="overview-title">
      <div className="score-heading">
        <h2 id="overview-title" tabIndex={-1}>{zh ? "评测总览" : "Benchmark overview"}</h2>
        <ChartSwitch view={radar ? "radar" : "bars"} canRadar={canRadar} t={t} onChange={setView} />
      </div>
      {radar ? <p>{t("The radar compares pass rates on shared tasks. The table shows verified speech stops separately.")}</p> : <p>
        {zh
          ? "每对柱子比较同一组任务的通过率。语音停声单独展示，未检测到语音输出时没有停声分数。"
          : "Bars compare pass rates on matched tasks. The audio study measures verified stops. Without speech output, there is no stop rate."}
      </p>}
      <div className={radar ? "overview-radar" : undefined}>
        {radar && <ScoreRadar axes={axes} t={t} />}
        <table className="score-table" aria-labelledby="overview-title">
          <thead>
            <tr>
              <th scope="col">{zh ? "评测项目" : "Benchmark"}</th>
              {Array.from(products, ([id, name]) => (
                <th scope="col" key={id} data-product={id}>
                  <span className="score-dot" />{name}
                </th>
              ))}
              <th scope="col"><span className="sr-only">{zh ? "示例" : "Example"}</span></th>
            </tr>
          </thead>
          {groups.map(group => (
            <tbody className="score-group" key={group.id}>
              <tr><th scope="rowgroup" colSpan={products.size + 2}><a href={group.overview ? trackHref(group.id) : benchmarkHref(group.benchmarks[0].id)}>{t(group.name)} <ArrowRight size={14} aria-hidden="true" /></a></th></tr>
              {group.benchmarks.map(bench => (
                <tr className="score-row" key={bench.id} data-benchmark={bench.id}>
                  <th scope="row">
                    <a href={benchmarkHref(bench.id)}>
                      {t(bench.name).replace(/\s*·\s*\d+\/\d+$/, "")} <ArrowRight size={14} aria-hidden="true" />
                    </a>
                    <p>
                      {t(bench.overviewLabel || "Pass rate")}
                      {bench.id === "full-duplex-audio" && bench.overview?.some(item => item.count === null) &&
                        (zh ? " · 未检测到语音时不适用" : " · N/A if no speech was detected")}
                    </p>
                  </th>
                  {Array.from(products.keys(), id => {
                    const value = rate(bench, id);
                    const pct = value === null ? null : value * 100;
                    const leads = value !== null && products.size > 1 && [...products.keys()].every(other => {
                      if (other === id) return true;
                      const peer = rate(bench, other);
                      return peer !== null && value > peer;
                    });
                    return (
                      <td key={id} data-product={id} className="score-line" data-leading={leads || undefined}
                          aria-label={leads && pct !== null ? (zh ? "领先 " : "Highest ") + pct.toFixed(1) + "%" : undefined}>
                        {pct === null ? (
                          <span className="score-na">{zh ? "不适用" : "N/A"}</span>
                        ) : (
                          <>
                            <b>{pct.toFixed(1)}%</b>
                            {!radar && <span className="score-track">
                              <span style={{ width: pct + "%" }} />
                            </span>}
                          </>
                        )}
                      </td>
                    );
                  })}
                  <td><SampleButtons bench={bench} t={t} language={language} /></td>
                </tr>
              ))}
            </tbody>
          ))}
        </table>
      </div>
    </section>
  );
}
