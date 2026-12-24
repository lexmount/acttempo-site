"use client";

import {useEffect, useState} from "react";
import {ArrowUpRight} from "lucide-react";
import ResultDialog from "./result-dialog";
import type { BenchmarkInfo } from "../lib/results";

// Pages can return HTTP 200 for byte ranges. Each published clip is at most
// 2 MB, so a local object URL gives the player a complete seekable source.
function ComparisonVideo({ url, title, zh }: { url: string; title: string; zh: boolean }) {
  const [src, setSrc] = useState("");
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    let local = "";
    async function load() {
      const response = await fetch(url, { signal, mode: "same-origin" });
      if (!response.ok) throw new Error("Clip unavailable");
      const clip = await response.blob();
      if (signal.aborted) return;
      local = URL.createObjectURL(clip);
      setSrc(local);
    }
    load().catch(() => {
      if (!signal.aborted) setFailed(true);
    });
    return () => {
      controller.abort();
      if (local) URL.revokeObjectURL(local);
    };
  }, [url, attempt]);

  if (failed) return <p role="alert">
    {zh ? "视频加载失败。" : "Could not load video. "}
    <button onClick={() => { setSrc(""); setFailed(false); setAttempt(n => n + 1); }}>
      {zh ? "重试" : "Retry"}
    </button>
  </p>;
  if (!src) return <p role="status">{zh ? "正在加载对比视频…" : "Loading comparison…"}</p>;
  return <video src={src} controls autoPlay playsInline aria-label={title} onError={() => setFailed(true)} />;
}

export default function ExampleDialog({ title, description, benchmarks, onClose, t, language="en" }: {
  language?: "en"|"zh";
  title: string; description: string; benchmarks: BenchmarkInfo[]; onClose: () => void; t: (text: string) => string;
}) {
  const [selected, setSelected] = useState(benchmarks[0]?.id);
  const benchmark = benchmarks.find(item => item.id === selected) ?? benchmarks[0];
  const example = benchmark?.example;
  const sample = benchmark?.sample;
  const zh=language==="zh";
  return <ResultDialog className="example-dialog" title={t(title)} closeLabel={t("Close example")} onClose={onClose}>
    {!sample && <p className="example-intro">{t(description)}</p>}
    {benchmarks.length > 1 && <div className="example-switcher" role="group" aria-label={t("Choose an example")}>
      {benchmarks.map(item => <button type="button" key={item.id} aria-pressed={item.id === benchmark.id} onClick={() => setSelected(item.id)}>{t(item.name)}</button>)}
    </div>}
    {sample ? <div className="clip-content">
      <span className="clip-id">{sample.task}</span>
      <h3>{sample[language][0]}</h3>
      <p>{sample[language][1]}</p>
      <p className="clip-note">{sample.note ? sample.note[language] : sample.silent
        ? (zh ? "实时画面试跑，裁剪后的无声录屏，不计入 108 题榜单。左侧为 Skydive，右侧为 Freefall。" : "Live pilot · cropped, silent recording excluded from the 108-task leaderboard. Skydive is on the left, Freefall on the right.")
        : zh ? "独立补录，不计入榜单。左声道为 Skydive，右声道为 Freefall。" : "Recorded separately from scored runs. Skydive is on the left channel and Freefall on the right."} · {Math.ceil(sample.bytes/1000)} KB</p>
      <fieldset className="clip-views" key={sample.url}>
        <legend className="sr-only">{zh ? "画面" : "View"}</legend>
        {[zh ? "并排" : "Both", "Skydive", "Freefall"].map((view,index) =>
          <label key={index}><input type="radio" name="clip-view" value={index} defaultChecked={index===0} />{view}</label>
        )}
      </fieldset>
      <ComparisonVideo key={sample.url} url={sample.url} title={sample[language][0]} zh={zh} />
      <p><strong>{zh?"看点":"What to look for"}</strong>　{sample[language][2]}</p>
      {benchmark.id === "osworld" && <><a className="case-link" href={`/studies/osworld-v21/${language}/ubuntu-044.html`}>{zh ? "查看榜单原测成绩 · 第 044 题" : "Original leaderboard run · Task 044"}</a> · </>}
      <a href={benchmark.datasetUrl} target="_blank" rel="noreferrer">{t("Dataset")} ↗</a>
    </div> : example && <>
      <p className="example-source"><span>{t("Task")} <code>{example.taskId}</code></span><a href={example.sourceUrl} target="_blank" rel="noopener noreferrer">{t("View source task")} <ArrowUpRight size={13} aria-hidden="true" /><span className="sr-only"> ({t("opens in a new tab")})</span></a></p>
      {example.referenceUrl && <a className="example-reference" href={example.referenceUrl} target="_blank" rel="noopener noreferrer">{t("View reference")} ↗<span className="sr-only"> ({t("opens in a new tab")})</span></a>}
      <div className="example-flow">
        <section><h3><span>1</span>{t("Input")}</h3><pre>{example.input}</pre></section>
        <section><h3><span>2</span>{t("Run")}</h3><ol>{example.steps.map(step => <li key={step}>{t(step)}</li>)}</ol></section>
        <section><h3><span>3</span>{t(example.outputLabel)}</h3><pre>{example.output}</pre><p>{t(example.check)}</p></section>
      </div>
      {example.recording ? <p className="example-note">{example.recording.provider} · {t("Recorded response excerpt.")} <a href={example.recording.reportUrl} target="_blank" rel="noopener noreferrer">{t("View evaluation report")} ↗</a></p> : null}
    </>}
  </ResultDialog>;
}
