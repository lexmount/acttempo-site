"use client";

import { useEffect, useState } from "react";
import { ArrowRight, FileText, Play } from "lucide-react";
import type { Language } from "../lib/i18n";
import type { BenchmarkInfo, Catalog } from "../lib/results";
import { benchmarkHref, trackHref, trackOverview } from "../lib/overview";
import { ScoreRadar, rate, sharedAxes } from "./score-radar";
import ChartSwitch, { type ChartView } from "./chart-switch";
import EvidenceNote from "./evidence-note";
import {TimingSummary} from "./timing";
import type {ReportReference} from "../lib/overview";
import ExampleDialog from "./example-dialog";

type Local = { language: Language; t: (text: string) => string };

export function SampleButtons({ bench, language, t }: Local & { bench: BenchmarkInfo }) {
  const [open, setOpen] = useState(false);
  const [ready, setReady] = useState(false);
  useEffect(() => setReady(true), []);
  const zh = language === "zh";
  if (bench.id==="osworld" && !bench.sample) return <span className="sample-buttons"><a className="case-link" href={`/studies/osworld-v21/${language}/ubuntu-044.html`}
    title={zh?"第 044 题":"Task 044"} aria-label={zh?"看例题 · OSWorld 第 044 题":"View task · OSWorld 044"}><FileText size={13} aria-hidden="true"/><span>{zh?"看例题":"View task"}</span></a></span>;
  if (!bench.sample) return null;
  const label = zh ? "视频示例" : "Video example";
  return (
    <>
      <span className="sample-buttons">
        <button
          title={t(bench.name)}
          aria-label={`${label} · ${t(bench.name)}`}
          data-sample="example"
          disabled={!ready}
          aria-haspopup="dialog"
          onClick={() => setOpen(true)}
        >
          <Play size={13} fill="currentColor" />
          <span>{label}</span>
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
  catalog, snapshots,
  language,
  t,
}: Local & { catalog: Catalog; snapshots: ReportReference[] }) {
  const zh = language === "zh";
  const [showTimes,setShowTimes] = useState(false);
  const times = new Map(snapshots.flatMap(s=>s.benchmarks.map(b=>[b.id,s.performance] as const)));
  const groups = trackOverview(catalog);
  const benchmarks = groups.flatMap(group => group.benchmarks);
  const products = new Map(benchmarks.flatMap(bench =>
    (bench.overview ?? []).map(({ id, name }) => [id, name] as const)
  ));
  const audioStudy = benchmarks.find(b => b.overview?.some(row => row.detected !== undefined));
  const playback = audioStudy?.overview;
  const freefall = playback?.find(row => row.id === "freefall");
  const silent = playback?.filter(row => row.detected === 0) ?? [];
  const axes = sharedAxes(benchmarks);
  const [view, setView] = useState<ChartView>("radar");
  const canRadar = axes.length >= 3;
  const radar = canRadar && view === "radar";
  return (
    <section className="score-overview" aria-labelledby="overview-title">
      <div className="score-heading">
        <h2 id="overview-title" tabIndex={-1}>{zh ? "评测总览" : "Benchmark overview"}</h2>
        <div className="score-controls">
          <label className="show-times"><input type="checkbox" checked={showTimes} onChange={e=>setShowTimes(e.target.checked)}/>{zh?"显示用时":"Show times"}</label>
          <ChartSwitch view={radar ? "radar" : "bars"} canRadar={canRadar} t={t} onChange={setView} />
        </div>
      </div>
      <p>{zh
        ? "分数越高越好。OSWorld 是平均得分，做对一部分也计分。其他项目是通过率。"
        : "Higher is better. OSWorld shows the average score, with credit for partly finished tasks. Every other row shows a pass rate."}</p>
      {showTimes && <p role="note">{zh
        ? "用时取中位数，单位为秒。各项目的计时起点不同，有的还包含提前停下的任务，所以用时短不一定代表更快。"
        : "Times are medians in seconds. Benchmarks start the clock at different points, and some include runs that stopped early, so a shorter time doesn’t always mean a faster agent."}</p>}
      <div className={radar ? "overview-radar" : undefined}>
        {radar && <div className="overview-chart"><ScoreRadar axes={axes} t={t} /><p>{zh
          ? "只画各项都有成绩的产品，不含停止说话的测试。"
          : "Only products with a score on every axis appear. The speech stop test isn’t included."}</p></div>}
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
                    <p>{bench.criterion?.[language] ?? t(bench.overviewLabel || "Pass rate")}{bench.overview?.[0]?.total && <span className="case-count">{zh ? `${bench.overview[0].total} 个用例` : `${bench.overview[0].total} cases`}</span>}</p>
                  </th>
                  {Array.from(products.keys(), id => {
                    const value = rate(bench, id);
                    const pct = value === null ? null : value * 100;
                    const audio = bench.overview?.some(row => row.detected !== undefined);
                    const result = bench.overview?.find(row => row.id === id);
                    const peers = [...products.keys()].filter(other => other !== id)
                      .map(other => rate(bench, other)).filter(peer => peer !== null);
                    const leads = !audio && value !== null && peers.length > 0 && peers.every(peer => value > peer);
                    return (
                      <td key={id} data-product={id} className="score-line" data-leading={leads || undefined}
                          aria-label={leads && pct !== null ? (zh ? "领先 " : "Highest ") + pct.toFixed(1) + "%" : undefined}>
                        {pct === null ? (
                          <span className="score-na">{result?.detected === 0 ? <>
                            {zh ? "不适用" : <><span className="stop-label">Not applicable</span><abbr className="stop-short" title="Not applicable">N/A</abbr></>}
                            <small>{zh ? "发声" : "Voice"} {result.detected}/{result.total}</small>
                          </> : audio && result?.detected !== undefined ? (zh ? "插话时无重叠" : "No overlap")
                            : (zh ? "暂无数据" : "No data")}</span>
                        ) : (
                          <>
                            <b>{pct.toFixed(1)}%</b>
                            {!radar && !audio && <span className="score-track">
                              <span style={{ width: pct + "%" }} />
                            </span>}
                          </>
                        )}
                        {showTimes && <TimingSummary data={times.get(bench.id)} product={id} t={t} median={false}/>}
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
      {silent.map(row => <details key={row.id} className="speech-check audio-context">
        <summary>{zh ? `为什么停声评测不适用于 ${row.name}？` : `Why is the speech stop test not applicable to ${row.name}?`}</summary>
        <p>{zh
          ? `在本次测试模式下，${row.name} 在 ${row.total} 次测试中都没有发声。没有语音可打断，就无法计算停声率和停声时间。用户改口后它能否调整操作，另行评分。`
          : `In the mode we tested, we detected no voice output from ${row.name} in any of the ${row.total} clips. Without speech to interrupt, we can’t measure a stop rate or a stop time. We score changes in the agent’s actions separately.`}</p>
        {freefall && freefall.count !== null && freefall.detected !== undefined && <p>{zh
          ? `Freefall 有 ${freefall.detected} 条录音检出声音。上表的停声率按全部 ${freefall.total} 条计算，其中 ${freefall.count} 条确认停声。`
          : `We detected Freefall audio in ${freefall.detected} clips. The stop rate above counts ${freefall.count} verified stops across all ${freefall.total} clips.`}</p>}
      </details>)}
      {benchmarks.map(bench => bench.observation && <EvidenceNote key={bench.id} lines={bench.observation[language]} />)}
    </section>
  );
}
