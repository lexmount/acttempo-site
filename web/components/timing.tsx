import EvidenceNote from "./evidence-note";
import type {Observation} from "../lib/results";
import type {Performance} from "../lib/results";
import type {Language} from "../lib/i18n";

import {seconds,intervals} from "../lib/timing";
import type {ProductTiming} from "../lib/results";

export function TimingCell({value,language}:{value?:ProductTiming["times"][string];language:Language}) {
  if (!value) return <>—</>;
  if (!value.n) return <span>{language==="zh"?"不适用":"Not applicable"}</span>;
  return <span className="time-value">{seconds(value.medianMs)}
    <small>P95 {seconds(value.p95Ms)} · n={value.n}</small></span>;
}

const glideClock: [string,string] = ["Glide starts at the same point as Skydive but ran on a different Mac.","Glide 与 Skydive 的计时起点相同，但在另一台 Mac 上运行。"];
const glideSwitch: [string,string] = ["Glide ran on a different Mac.","Glide 在另一台 Mac 上运行。"];
const notes: Record<string,[string,string]> = {
  session:["Session duration includes early stops and timeouts. First action time excludes sessions with no input.","会话耗时包括提前停止和超时的任务。未执行操作的会话不计入首次操作耗时。"],
  typed:["Includes failures. Skydive starts before input. Freefall starts after the first frame. The two clocks do not support a speed ranking.","含失败会话。Skydive 从输入前计时，Freefall 从首帧就绪后计时。计时起点不同，不作速度排名。"],
  first:["From runner start to the frame returned after the first action, including setup and transport. Screenshot-only sessions are excluded.","从执行器启动到首次操作后的画面返回，包含初始化和传输。不计仅截图的会话。"],
  switch:["Successful interruptions only. Timing includes listening to the cue. Backchannels require continued clicking and have no switch time.","只计成功切换的打断题，包含听指令的时间。简短附和要求保持点击，不计切换时间。"],
  silence:["We first check for audio just before and after the user cuts in. A silent track has no stop time. For Freefall, we time the start of at least 250 ms of silence within 100 ms of its interruption signal. The median covers verified stops only.","先确认用户插话前后都有代理声音。若全程无声，就没有可测的停声时间。Freefall 连续静音至少 250 毫秒，且静音起点与打断信号相差不超过 100 毫秒，才计为有效停声。延迟从用户插话算起，中位数只统计有效停声。"],
};

function share(count:number,total:number) {
  return `${count}/${total} (${(count*100/total).toFixed(1)}%)`;
}

export default function Timing({data,language,observation}:{observation?:Observation;data:Performance;language:Language}){
  const zh=language==="zh";
  const lang=zh?1:0;
  const {times,clips,detected,within1s,overlap,usage}=data.freefall;
  const key=Object.keys(times)[0];
  return <section className="timing" aria-labelledby="timing-title">
    <h2 id="timing-title">{zh?"计时与费用说明":"How to read the timings and costs"}</h2>
    {clips && typeof within1s==="number" && typeof overlap==="number" &&
      <p><strong>Freefall</strong>{detected !== undefined && (zh ? ` · 检出声音 ${detected}/${clips}` : ` · Audio detected ${detected}/${clips}`)} · {zh?"有效停声":"Matched stops"} {share(times.silence.n,clips)} · {zh?"一秒内停声":"Within 1 second"} {share(within1s,clips)} · {zh?"确认声音重叠":"Verified overlaps"} {overlap}/{clips}</p>}
    {data.skydive.detected===0 && <p>Skydive · {zh?"未检出语音，停声延迟不适用":"No voice detected. Stop latency does not apply."} (0/{data.skydive.clips})</p>}
    <p>{zh?"P50 为中位数，P95 为第 95 百分位，n 为计时样本数。":"P50 is the median, P95 the 95th percentile and n the number of timed cases."}</p>
    {key==="session" && <p>{zh
      ? "两款产品在 Mac 浏览器里操作远程 Ubuntu。每次操作或请求截图后，页面才更新桌面画面。等待期间，应用即使加载完毕，旧画面仍会保留。雷达图用最快的首次操作中位耗时除以各自的中位耗时。会话时长受提前退出和超时影响，不参与雷达图比较。"
      : "Both agents controlled Ubuntu through a Mac browser. The desktop image refreshed after a command or screenshot request. An app could finish loading while the panel still showed the old screen. The first-action axis divides the fastest median by each agent’s median. Session length includes early exits and timeouts, so it stays off the radar."} <a href="https://openai.com/index/meet-skydive/">{zh?"Skydive 的实时视频输入":"How Skydive uses live video"} ↗</a></p>}
    <p>{notes[key][lang]}{data.glide && " " + (key==="switch" ? glideSwitch : glideClock)[lang]}</p>
    {observation && <EvidenceNote lines={observation[language]} />}
    {usage.audio_s!==undefined && usage.frames!==undefined && usage.tools!==undefined &&
      <p>Freefall · {usage.audio_s} {zh?"秒输入音频":"s of input audio"} · {usage.frames} {zh?"帧":"frames"} · {usage.tools} {zh?"次工具调用":"tool calls"}</p>}
    <p>{zh?"各产品都没有逐题账单或完整计费明细，无法核算实际费用。":"No product recorded an itemized bill or a complete billable token breakdown. Cost is unknown."}</p>
    {data.freefall.inputAudioReferenceUsd!==undefined && <p>≈ ${data.freefall.inputAudioReferenceUsd.toFixed(2)} · {zh?"仅估算 Freefall 输入音频。每秒按 10 个 token、每百万 token 32 美元计一次，未考虑静音过滤、上下文复用、图像、文字和输出。":"Freefall input audio alone, priced once at 10 tokens/s and $32 per million tokens. Excludes silence filtering, context reuse, images, text and output."} <a href="https://developers.openai.com/api/docs/models/gpt-realtime-2.1">GPT-Realtime-2.1</a> · <a href="https://developers.openai.com/api/docs/guides/voice-latency-cost?voice-api=realtime">{zh?"音频计量":"Audio tokens"}</a></p>}
  </section>;
}

export function TimingSummary({data,product,t,median=true}:{data?:Performance;product:string;t:(key:string)=>string;median?:boolean}) {
  const record = data?.[product as keyof Performance];
  if (!record) return null;
  return <span className="time-summary">{Object.entries(record.times).map(([key,value])=>
    value.n>0 && <small key={key}>{t(intervals[key])}{median && " · P50"} <span>{seconds(value.medianMs)}</span></small>
  )}</span>;
}
