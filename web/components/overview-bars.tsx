"use client";

import { useState } from "react";
import { ArrowUpRight, Play } from "lucide-react";
import type { Language } from "../lib/i18n";
import type { BenchmarkInfo, Catalog } from "../lib/results";
import { benchmarkHref, trackOverview } from "../lib/overview";
import ExampleDialog from "./example-dialog";

type Local = { language: Language; t: (text: string) => string };

export function SampleButtons({ bench, language, t }: Local & { bench: BenchmarkInfo }) {
  const [mode, setMode] = useState<"example" | "video" | null>(null);
  const zh = language === "zh";
  if (!bench.sample) return null;
  return (
    <>
      <span className="sample-buttons">
        <button
          title={t(bench.name)}
          data-sample="example"
          aria-haspopup="dialog"
          onClick={() => setMode("example")}
        >
          {zh ? "看例题" : "Example"}
        </button>
        <button
          title={t(bench.name)}
          data-sample="video"
          aria-haspopup="dialog"
          onClick={() => setMode("video")}
        >
          <Play size={13} fill="currentColor" />
          {bench.sample.kind === "trace" ? (zh ? "看回放" : "Replay") : zh ? "看实录" : "Video"}
        </button>
      </span>
      {mode && (
        <ExampleDialog
          title={bench.name}
          description={bench.description}
          benchmarks={[bench]}
          onClose={() => setMode(null)}
          t={t}
          language={language}
          play={mode === "video"}
        />
      )}
    </>
  );
}

export function OverviewBars({
  catalog,
  trackId,
  language,
  t,
}: Local & { catalog: Catalog; trackId?: string }) {
  const zh = language === "zh";
  const groups = trackOverview(catalog).filter((group) => !trackId || group.id === trackId);
  return (
    <section className="score-overview" aria-labelledby="overview-title">
      <div className="score-heading">
        <h2 id="overview-title">{zh ? "评测总览" : "Benchmark overview"}</h2>
        <div className="score-key">
          <span>Skydive</span>
          <span>Freefall</span>
        </div>
      </div>
      <p>
        {zh
          ? "每对柱子比较同一组任务的通过率。语音停声单独展示，未检测到语音输出时没有停声分数。"
          : "Bars compare pass rates on matched tasks. The audio study measures verified stops. Without speech output, there is no stop rate."}
      </p>
      {groups.map((group) => (
        <div className="score-group" key={group.id}>
          <h3>{t(group.name)}</h3>
          {group.benchmarks.map((bench) => {
            const audio = bench.id === "full-duplex-audio";
            const metric = audio
              ? zh
                ? "有效停声率"
                : "Verified stops"
              : bench.id === "macosworld"
                ? zh
                  ? "实测子集通过率"
                  : "Pass rate on the tested subset"
                : bench.id === "miniwob"
                  ? zh
                    ? "通过率 · 文字和语音各 130 题"
                    : "Pass rate · 130 tasks × 2 inputs"
                  : zh
                    ? "打断与附和判断通过率"
                    : "Interruptions and backchannels";
            return (
              <article className="score-row" key={bench.id} data-benchmark={bench.id}>
                <div>
                  <a href={benchmarkHref(bench.id)}>
                    {t(bench.name)} <ArrowUpRight size={14} />
                  </a>
                  <p>{metric}</p>
                </div>
                <div className="score-lines">
                  {bench.overview?.map(({ id, name, count, total }) => {
                    const pct = count === null ? null : (count * 100) / total;
                    return (
                      <div key={id} data-product={id} className="score-line">
                        <span className="sr-only">{name}</span>
                        <span aria-hidden="true" className="score-dot" />
                        {pct === null ? (
                          <span className="score-na">{zh ? "无语音输出 · 不适用" : "No playback · N/A"}</span>
                        ) : (
                          <>
                            <span className="score-track">
                              <span style={{ width: pct + "%" }} />
                            </span>
                            <b>{pct.toFixed(1)}%</b>
                            <small>
                              {count}/{total}
                            </small>
                          </>
                        )}
                      </div>
                    );
                  })}
                </div>
                <SampleButtons bench={bench} t={t} language={language} />
              </article>
            );
          })}
        </div>
      ))}
    </section>
  );
}
