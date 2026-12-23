"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowRight, ArrowUpRight, BookOpenText, Bot, Clipboard, Database, FileJson2, Gamepad2, Globe2, MousePointerClick } from "lucide-react";
import { trackHref, benchmarkHref, evaluationReports, DATASETS_URL, EVALUATION_URL, EVALUATION_SKILL, SUBMISSION_SKILL, SUBMISSION_URL, FEEDBACK_URL, WEBSTONE_REPOSITORY_URL, trackOverview } from "../lib/overview";
import { OverviewBars } from "./overview-bars";
import type { Language } from "../lib/i18n";
import type { ReportReference } from "../lib/overview";
import type { BenchmarkInfo, Catalog } from "../lib/results";

type Props = { catalog: Catalog; snapshots: ReportReference[]; language?: Language; t: (value: string) => string };
export const TRACK_ICONS: Record<string, typeof Globe2> = { browser: MousePointerClick, games: Gamepad2, interruption: Bot };

export function EvaluationReports({ catalog, snapshots, t, current, language = "en", articles }: Props & { current?: BenchmarkInfo; articles?: ReturnType<typeof evaluationReports> }) {
  const reports = articles ?? evaluationReports(catalog, snapshots, current, language);
  const [page, setPage] = useState(0);
  const grid = useRef<HTMLDivElement>(null);
  const [pageSize, setPageSize] = useState(6);
  useEffect(() => {
    const node=grid.current;
    if (!node) return;
    const measure = () => {
      const columns = window.getComputedStyle(node).gridTemplateColumns.split(" ").filter(Boolean).length;
      const size=Math.max(1,columns)*2;
      setPageSize(size);
      setPage(current=>Math.min(current,Math.max(0,Math.ceil(reports.length/size)-1)));
    };
    measure();
    const observer = new window.ResizeObserver(measure);
    observer.observe(node);
    return () => observer.disconnect();
  }, [reports.length]);
  const pageCount = Math.ceil(reports.length / pageSize);
  const selectedPage = Math.min(page, Math.max(0, pageCount - 1));
  const visible = reports.slice(selectedPage * pageSize, (selectedPage + 1) * pageSize);
  const columns = pageSize / 2;
  const rows = [visible.slice(0,columns),visible.slice(columns)].filter(row=>row.length);
  if (reports.length === 0) return null;
  return <section className="evaluation-articles" id="reports" aria-labelledby="reports-heading">
    <h2 id="reports-heading">{t("Reports")}</h2>
    <div className="article-grid" ref={grid} data-page-size={pageSize}>
      {rows.map(row=><div key={row[0].source} className="article-row">{row.map(article => {
      const Icon = TRACK_ICONS[article.track.id] ?? BookOpenText;
      return <article key={article.source} className="article-card" data-report={article.source} data-track={article.track.id}>
        <div className="article-topic"><Icon size={18} aria-hidden="true" /><span>{t(article.track.name)}{article.groupLabel && " · "+t(article.groupLabel)}</span></div>
        <h3><a href={article.href} hrefLang={article.language} target="_blank" rel="noreferrer">{t(article.title)}{"\u00a0"}<ArrowUpRight size={15} aria-hidden="true" /><span className="sr-only"> ({t("opens in a new tab")})</span></a></h3>
        <p>{t(article.summary)}</p>
        <div className="article-date">{t("Published")} <time dateTime={article.publishedAt}>{article.date}</time>{article.yours && <> · <a href={article.yours} target="_blank" rel="noreferrer" hrefLang={article.language}>Yours ↗</a></>}</div>
        <div className="article-related"><span>{t("Track")}</span><a href={article.track.overview ? trackHref(article.track.id) : benchmarkHref(article.trackLanding.id)}>{t(article.track.name)} <ArrowRight size={12} aria-hidden="true" /></a></div>
        <div className="article-tags">
          <span className="article-related-label">{t("Benchmarks")}</span>
          {article.benchmarks.map(benchmark => <a key={benchmark.id} href={benchmarkHref(benchmark.id)}>{t(benchmark.name)} <ArrowRight size={12} aria-hidden="true" /></a>)}
        </div>
      </article>;
    })}</div>)}
    </div>
    {pageCount > 1 && <nav className="report-pagination" aria-label={t("Report pages")}>
      <button disabled={selectedPage === 0} onClick={() => setPage(selectedPage - 1)}>{t("Previous")}</button>
      <span role="status">{selectedPage + 1} / {pageCount}</span>
      <button disabled={selectedPage + 1 === pageCount} onClick={() => setPage(selectedPage + 1)}>{t("Next")}</button>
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
        <div><dt>{t("Reports")}</dt><dd>{evaluationReports(catalog, snapshots).length}</dd></div>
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
    <OverviewBars catalog={catalog} t={t} language={language}/>
    <EvaluationReports catalog={catalog} snapshots={snapshots} t={t} language={language} />
    <p className="overview-feedback"><a href={FEEDBACK_URL} target="_blank" rel="noreferrer">{t("Report bugs or request features on GitHub")} <ArrowUpRight size={13} aria-hidden="true" /></a></p>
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
