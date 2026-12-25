"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowRight, ArrowUpRight, BookOpenText, Bot, Clipboard, Database, FileJson2, Gamepad2, Globe2, MousePointerClick } from "lucide-react";
import { evaluationReports, reportCards, trackHref, benchmarkHref, DATASETS_URL, EVALUATION_URL, EVALUATION_SKILL, SUBMISSION_SKILL, SUBMISSION_URL, WEBSTONE_REPOSITORY_URL, trackOverview } from "../lib/overview";
import { OverviewBars } from "./overview-bars";
import type { Language } from "../lib/i18n";
import type { ReportReference } from "../lib/overview";
import type { Catalog } from "../lib/results";

type Props = { catalog: Catalog; snapshots: ReportReference[]; language?: Language; t: (value: string) => string };
export const TRACK_ICONS: Record<string, typeof Globe2> = { browser: MousePointerClick, games: Gamepad2, interruption: Bot };

// Same card grid as the reports on Webstone: two rows a page, with aligned titles, dates and tags.
export function EvaluationReports({catalog,snapshots,t,language="en",articles}:Props & {articles?:ReturnType<typeof evaluationReports>}) {
  const reports = reportCards(catalog, articles ?? evaluationReports(catalog,snapshots,undefined,language), language);
  const [page, setPage] = useState(0);
  const grid = useRef<HTMLDivElement>(null);
  const [columns, setColumns] = useState(3);
  useEffect(() => {
    const node = grid.current;
    if (!node) return;
    const measure = () => setColumns(Math.max(1, window.getComputedStyle(node).gridTemplateColumns.split(" ").filter(Boolean).length));
    measure();
    const observer = new window.ResizeObserver(measure);
    observer.observe(node);
    return () => observer.disconnect();
  }, []);
  const pageCount = Math.ceil(reports.length / (columns * 2));
  const selectedPage = Math.min(page, pageCount - 1);
  const visible = reports.slice(selectedPage * columns * 2, (selectedPage + 1) * columns * 2);
  const rows = [visible.slice(0,columns), visible.slice(columns)].filter(row=>row.length);
  return <section className="evaluation-articles" id="reports" aria-labelledby="reports-heading">
    <h2 id="reports-heading">{t("Reports")}</h2>
    <div className="article-grid" ref={grid}>
      {rows.map(row=><div key={row[0].id} className="article-row">{row.map(report=>{
        const Icon = report.tracks.length>1 ? BookOpenText : TRACK_ICONS[report.tracks[0].id] ?? BookOpenText;
        // The last word stays with the arrow, so the arrow never wraps onto a line of its own.
        const end = report.title.match(/(?:[!-~]+|.)$/u)?.[0] ?? "";
        return <article key={report.id} className="article-card" data-report={report.id}>
          <div className="article-topic"><Icon size={18} aria-hidden="true"/><span>{report.tracks.map(track=>t(track.name)).join(" · ")}</span></div>
          <h3><a href={report.href} hrefLang={language} target="_blank" rel="noreferrer">{report.title.slice(0,report.title.length-end.length)}<span className="article-title-end">{end}{"\u00a0"}<ArrowUpRight size={15} aria-hidden="true"/></span><span className="sr-only"> ({t("opens in a new tab")})</span></a></h3>
          <p>{report.summary}</p>
          <div className="article-date">{t("Published")} <time dateTime={report.date}>{report.date}</time></div>
          <div className="article-related"><span>{t("Track")}</span>{report.tracks.map(track=><a key={track.id} href={track.overview ? trackHref(track.id) : benchmarkHref(report.benchmarks[0].id)}>{t(track.name)} <ArrowRight size={12} aria-hidden="true"/></a>)}</div>
          <div className="article-tags">
            <span className="article-related-label">{t("Benchmarks")}</span>
            {report.benchmarks.map(bench=><a key={bench.id} href={benchmarkHref(bench.id)}>{t(bench.name)} <ArrowRight size={12} aria-hidden="true"/></a>)}
          </div>
        </article>;
      })}</div>)}
    </div>
    {pageCount>1 && <nav className="report-pagination" aria-label={t("Report pages")}>
      <button disabled={selectedPage===0} onClick={()=>setPage(selectedPage-1)}>{t("Previous")}</button>
      <span role="status">{selectedPage+1} / {pageCount}</span>
      <button disabled={selectedPage+1===pageCount} onClick={()=>setPage(selectedPage+1)}>{t("Next")}</button>
    </nav>}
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
