"use client";

import { useRef, useState } from "react";
import { ArrowRight, ArrowUpRight, Bot, Clipboard, Database, FileJson2, Gamepad2, Globe2, MousePointerClick } from "lucide-react";
import { evaluationReports, featuredReport as feature, reportQuestions, DATASETS_URL, EVALUATION_URL, EVALUATION_SKILL, SUBMISSION_SKILL, SUBMISSION_URL, WEBSTONE_REPOSITORY_URL, trackOverview } from "../lib/overview";
import { OverviewBars } from "./overview-bars";
import { rate } from "./score-radar";
import type { Language } from "../lib/i18n";
import type { ReportReference } from "../lib/overview";
import type { BenchmarkInfo, Catalog } from "../lib/results";

type Props = { catalog: Catalog; snapshots: ReportReference[]; language?: Language; t: (value: string) => string };
export const TRACK_ICONS: Record<string, typeof Globe2> = { browser: MousePointerClick, games: Gamepad2, interruption: Bot };

function ReportScores({bench,zh}: {bench: BenchmarkInfo; zh: boolean}) {
  return <dl className="report-scores">{(bench.overview ?? []).map(row=>{
    const value = rate(bench,row.id);
    return <div key={row.id} data-product={row.id}><dt><span className="score-dot" />{row.name}</dt>
      <dd>{value===null ? (zh?"不适用":"N/A") : (value*100).toFixed(1)+"%"}</dd></div>;
  })}</dl>;
}

export function EvaluationReports({catalog,snapshots,t,language="en",articles}:Props & {articles?:ReturnType<typeof evaluationReports>}) {
  const studies = articles ?? evaluationReports(catalog,snapshots,undefined,language);
  const zh = language==="zh";
  // Follow the order of the score table, so a reader can go from a row to its report.
  const order = trackOverview(catalog).flatMap(track=>track.benchmarks.map(bench=>bench.id));
  const ordered = [...studies].sort((a,b)=>order.indexOf(a.benchmarks[0].id)-order.indexOf(b.benchmarks[0].id));
  return <section className="evaluation-articles" id="reports" aria-labelledby="reports-heading">
    <h2 id="reports-heading">{t("Reports")}</h2>
    <p>{zh?"综合报告讲整体差距和原因。各项评测报告可以逐题查看得分和判分依据。":"The full comparison explains the overall gap. Each benchmark report shows how every task was scored."}</p>
    <div className="report-grid">
      {studies.some(item=>["miniwob-standalone","mac-desktop","osworld-v21","cekura-action","fdb-action"].includes(item.source)) &&
        <a className="report-card report-feature" href={feature[language].url} hrefLang={language} target="_blank" rel="noreferrer">
          <span className="report-topic">{zh?"综合报告":"Full comparison"}<ArrowUpRight size={15} aria-hidden="true"/></span>
          <h3>{feature[language].title}</h3>
          <p>{feature[language].summary}</p>
        </a>}
      {ordered.map(item=>{
        const [bench] = item.benchmarks;
        const Icon = TRACK_ICONS[bench.trackId] ?? Globe2;
        return <a className="report-card" key={item.source} data-report={item.source} href={item.href} hrefLang={item.language}>
          <span className="report-topic"><Icon size={15} aria-hidden="true"/>{t(bench.name)}<ArrowRight size={15} aria-hidden="true"/></span>
          <h3>{reportQuestions[item.source]?.[language] ?? t(item.title)}</h3>
          <ReportScores bench={bench} zh={zh}/>
          <small>{zh?"发布于":"Published"} <time dateTime={item.date}>{item.date}</time></small>
        </a>;})}
    </div>
  </section>;
}

export default function Home({ catalog, snapshots, t, language = "en" }: Props) {
  const tracks = trackOverview(catalog);
  const count = new Set(tracks.flatMap(track => track.benchmarks.map(benchmark => benchmark.name))).size;
  const evaluationPrompt = t("Install and use the LiveStage evaluation skill at {skill} to evaluate [the tools or models I want to compare].").replace("{skill}", EVALUATION_SKILL);
  const submissionPrompt = t("Install the LiveStage submission skill at {skill} and use it to submit these benchmark results and public evidence as a pull request to lexmount/livestage-site.").replace("{skill}", SUBMISSION_SKILL);

  return <div className="overview">
    <section className="overview-hero">
      <div>
        <h1>LiveStage</h1>
        <p><strong>{t("Can an agent work and listen at the same time?")}</strong><br />{t("LiveStage tests how agents use apps, play games and respond to interruptions.")}</p>
        <div className="overview-actions">
          <a href="#overview-title" className="overview-primary">{t("Compare results")} <ArrowRight size={17} aria-hidden="true" /></a>
          <a className="overview-star" href={WEBSTONE_REPOSITORY_URL} target="_blank" rel="noreferrer">GitHub <ArrowUpRight size={16} aria-hidden="true" /></a>
        </div>
      </div>
      <dl className="overview-stats">
        <div><dt>{t("Tracks")}</dt><dd>{tracks.length}</dd></div>
        <div><dt>{t("Benchmarks")}</dt><dd>{count}</dd></div>
        <div><dt>{language==="zh"?"产品":"Products"}</dt><dd>{new Set(catalog.benchmarks.flatMap(b=>b.overview?.map(r=>r.id)??[])).size}</dd></div>
      </dl>
      <div className="brand-note">
        <section>
          <h2>{t("About the name")}</h2>
          <p><b>Live</b> {t("means agents act in real time.")} <b>Stage</b> {t("is where they face the same tasks.")}</p>
        </section>
        <section>
          <h2>{t("About Lexmount")}</h2>
          <p>{t("We build agent apps and infrastructure, starting with browser and computer use.")}</p>
        </section>
        <nav className="related-work" aria-label={t("Related work")}>
          {[
            ["Lexmount Browser", "https://browser.lexmount.com/", "Run browser sessions in the cloud."],
            ["Moli", "https://github.com/lexmount/moli", "An agent-native browser for fast, precise actions with less memory."],
            ["Webstone", "https://webstone.lexmount.io/", "Evaluation infrastructure for choosing an agent’s browser and web tools."],
          ].map(([name, href, description]) => <div key={name}>
            <a href={href} target="_blank" rel="noreferrer">{name}<ArrowUpRight size={13} aria-hidden="true" /></a>
            <span>{t(description)}</span>
          </div>)}
        </nav>
      </div>
    </section>
    <section className="getting-started" aria-label={t("Get started")}>
      <article id="run-evaluation" className="getting-started-card">
        <Bot size={23} aria-hidden="true" />
        <h2>{t("Run an evaluation")}</h2>
        <p>{t("Choose benchmarks, run tools and score results with LiveStage.")}</p>
        <div className="getting-started-actions"><AgentPrompt id="evaluation-prompt" prompt={evaluationPrompt} t={t} /><a href={EVALUATION_URL} target="_blank" rel="noreferrer">livestage <ArrowUpRight size={14} aria-hidden="true" /></a></div>
      </article>
      <article id="submit-results" className="getting-started-card">
        <FileJson2 size={23} aria-hidden="true" />
        <h2>{t("Submit results")}</h2>
        <p>{t("Send measured results and public evidence to the leaderboard.")}</p>
        <div className="getting-started-actions"><AgentPrompt id="submission-prompt" prompt={submissionPrompt} t={t} /><a href={SUBMISSION_URL} target="_blank" rel="noreferrer">livestage-site <ArrowUpRight size={14} aria-hidden="true" /></a></div>
      </article>
      <article className="getting-started-card">
        <Database size={23} aria-hidden="true" />
        <h2>{t("Get datasets")}</h2>
        <p>{t("Download the original tasks and verify the audio files.")}</p>
        <div className="getting-started-actions"><a className="dataset-action" href={DATASETS_URL} target="_blank" rel="noreferrer">{t("Get instructions")} <ArrowUpRight size={16} aria-hidden="true" /></a></div>
      </article>
    </section>
    <OverviewBars snapshots={snapshots} catalog={catalog} t={t} language={language}/>
    <EvaluationReports catalog={catalog} snapshots={snapshots} t={t} language={language} />
  </div>;
}

function AgentPrompt({ id, prompt, t }: { id: string; prompt: string; t: Props["t"] }) {
  const [copyStatus, setCopyStatus] = useState("");
  const promptRef = useRef<HTMLTextAreaElement>(null);

  async function copyPrompt() {
    try {
      await navigator.clipboard.writeText(prompt);
    } catch {
      setCopyStatus("Select and copy the prompt below.");
      promptRef.current?.focus();
      promptRef.current?.select();
      return;
    }
    setCopyStatus("Prompt copied");
  }

  return (
    <div className="prompt-panel">
      <button type="button" onClick={copyPrompt}><Clipboard size={16} aria-hidden="true" />{t(copyStatus === "Prompt copied" ? copyStatus : "Copy prompt")}</button>
      <span className="sr-only" role="status">{copyStatus && t(copyStatus)}</span>
      {copyStatus === "Select and copy the prompt below." && <textarea ref={promptRef} id={id} aria-label={t("Copy prompt")} readOnly value={prompt} autoFocus onFocus={event => event.currentTarget.select()} />}
      {copyStatus === "Select and copy the prompt below." && <p className="copy-hint">{t("Prompt selected. Use your device’s copy command.")}</p>}
    </div>
  );
}
