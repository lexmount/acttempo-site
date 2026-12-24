"use client";


import type { Language } from "../lib/i18n";
import { localizedReport } from "../lib/overview";

import { useState } from 'react';
import { ArrowUpRight, SlidersHorizontal } from 'lucide-react';
import { rankableMetric, bestValueLabel, canonicalVersion, formatMetric, type Catalog, type Snapshot } from '../lib/results';
import { comparisonAxes, chartable, coverage, orderComparison, trackComparison, type Choices, type ComparisonRow } from '../lib/track-comparison';
import { benchmarkHref } from '../lib/overview';
import {TimingSummary} from './timing';
import Insights from './insights';
import { SampleButtons } from './overview-bars';
import {methodColor} from './method-selector';
import InfoTooltip from './info-tooltip';
import ProductDetails from './product-details';
import MethodCell, {methodCaption} from './method-label';
import {EvaluationOrigin} from './evaluation-source';
import ResultsTable, {type TableColumn} from './results-table';

type Props = {language:Language; catalog:Catalog; snapshots:Snapshot[]; trackId:string; layer:string; t:(text:string)=>string;};

export default function TrackResults({language,catalog,snapshots,trackId,layer,t}:Props) {
  const [choices,setChoices]=useState<Choices>({});
  const comparison = trackComparison(catalog,snapshots,trackId,layer,choices);
  const [sort,setSort] = useState<{id:string;direction:'asc'|'desc'}|null>(null);
  const [completeOnly,setCompleteOnly] = useState(false);
  const [selected,setSelected] = useState<string|null>(null);
  if (!comparison) return <p>{t('No results for this benchmark')}</p>;
  const {columns,rows,profile} = comparison;
  const sortColumn=columns.find(column=>column.info.id===sort?.id) ?? columns[0];
  const direction=sort?.direction ?? sortColumn.metric.direction;
  const ordered=orderComparison(rows.filter(row=>!completeOnly||coverage(row,columns)===columns.length),sortColumn,direction);
  const partial = rows.some(row=>coverage(row,columns)<columns.length);
  const chartColumns = columns.filter(chartable);

  const comparableRows=ordered.filter(row=>coverage(row,chartColumns)>0);
  const byId = new Map(profile.providers.map(provider=>[provider.id,provider]));
  const providers = comparableRows.flatMap(row=>byId.get(row.id) ?? []);
  const colors = Object.fromEntries([...rows].sort((a,b)=>a.id.localeCompare(b.id)).map((row,i)=>[row.id,methodColor(i,row.id)]));
  const product=rows.find(row=>row.id===selected);
  return <>
    <ResultsTable caption={`${t(comparison.track.name)} ${t('Overview')}`} rows={ordered} columns={columns.map((col):TableColumn<ComparisonRow>=>({
      id:`benchmark:${col.info.id}`,label:t(col.info.name).replace(/^LexBench /,''),direction:col.metric.direction,value:row=>row.results[col.info.id]?.provider.scores[col.metric.id],rankable:rankableMetric(col.benchmark??{}),
      highlight:rankableMetric(col.benchmark??{}) && col.metric.highlightBest !== false,winnerLabel:t(bestValueLabel(col.benchmark??{},col.metric.direction,col.metric)),
      details:<InfoTooltip label={`${t(col.info.name)} · ${col.snapshot?canonicalVersion(col.snapshot.version):t('No published results')}`} description={t(col.metric.description??'')} sources={[{label:t('Evaluation report'),url:localizedReport(col.snapshot?.id,col.benchmark?.reportUrl??col.info.reportUrl,language)}]} sourcesLabel={t('Reports')} detailsLabel={t('details')}/>,
      after:<><a className="overview-benchmark-link" href={`${benchmarkHref(col.info.id)}${col.snapshot?'&version='+canonicalVersion(col.snapshot.version):''}`}><span>{t(col.metric.label)}</span><ArrowUpRight size={11} aria-hidden="true"/></a>
        <SampleButtons bench={col.info} t={t} language={language} /></>,
      render:row=>{
        const cell=row.results[col.info.id],value=cell?.provider.scores[col.metric.id];
        if(typeof value!=='number')return '—';
        const name=cell.provider.name;
        const fallback=name===row.name?t('Default'):name;
        const config=methodCaption(cell.provider,row.name,trackId,t);
        return <>
          <a href={`${benchmarkHref(col.info.id)}&version=${canonicalVersion(col.snapshot!.version)}&metric=${col.metric.id}`} title={name} aria-label={`${name} · ${formatMetric(value,col.metric.unit,col.metric.decimals)}`}>{formatMetric(value,col.metric.unit,col.metric.decimals)}</a>
          {cell.variants.length>1?<button className="config-choice" aria-haspopup="dialog" onClick={()=>setSelected(row.id)} aria-label={`${row.name} · ${t(col.info.name)} · ${t('Configuration')} · ${name}`}><SlidersHorizontal size={12}/>{config || fallback} ({cell.variants.length})</button>
            :config&&<small className="measured-configuration">{config}</small>}
          <TimingSummary data={col.snapshot?.performance} product={cell.provider.id} t={t}/>
          <EvaluationOrigin resultId={col.snapshot?.id} providerId={cell.provider.id} t={t}/>
        </>;
      },
    }))} sortId={`benchmark:${sortColumn.info.id}`} direction={direction} onSort={(id,direction)=>setSort({id:id.slice('benchmark:'.length),direction})} identity={`${trackId}:${layer}`} overview t={t} tie={(a,b)=>a.name.localeCompare(b.name)}
      empty={t(completeOnly?'No products have results for every benchmark.':'No published results')}
      summary={<>{ordered.length} {t(ordered.length===1?'product':'products')} · {columns.length} {t(columns.length===1?'benchmark':'benchmarks')}</>}
      controls={partial && <>
          <button aria-pressed={!completeOnly} onClick={()=>setCompleteOnly(false)}>{t('All products')}</button>
          <button aria-pressed={completeOnly} onClick={()=>setCompleteOnly(true)}>{t('All benchmarks')}</button>
      </>}
      method={row=><MethodCell id={row.id} name={row.name} tags={byId.get(row.id)?.tags} t={t} onOpen={()=>setSelected(row.id)}>
      </MethodCell>}
    />
    {columns.some(c => c.snapshot?.performance?.freefall.times.silence) && <details className="speech-check audio-context">
      <summary>{language === "zh" ? "操作和语音分别测什么？" : "What do the action and audio tests measure?"}</summary>
      <p>{language === "zh"
        ? "操作测试看点击是否随指令改变。语音列显示检测到语音的录音占比。没有语音时，无法测量停声时间。"
        : "The action test checks whether clicks changed as instructed. The audio column shows the share of clips with speech. Without speech, we can’t measure how long it takes to stop."}</p>
    </details>}
    {chartColumns.length>0 && (providers.length
      ? <Insights benchmark={{...profile,providers,providerCount:providers.length}} overview chartAxes={comparisonAxes(profile,chartColumns,rows)} colors={colors} t={t}/>
      : <p id="charts" role="status">{t('No products have results for every benchmark.')}</p>)}
    {product&&<ProductDetails language={language} row={product} catalog={catalog} t={t} onClose={()=>setSelected(null)}
      onChoose={(benchmark,provider)=>setChoices(previous=>({...previous,[benchmark]:{...previous[benchmark],[product.id]:provider}}))}/>}
  </>;
}
