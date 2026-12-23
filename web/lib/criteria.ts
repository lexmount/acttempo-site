import type { Language } from "./i18n";

const criteria: Record<string, [string, string]> = {
  miniwob: ["Follow typed and spoken instructions on 130 web tasks", "130 道网页题，各用文字和语音测一次"],
  macosworld: ["Check the result of 217 tasks in Mac apps", "检查 217 道 Mac 任务的最终状态"],
  cekura: ["Switch to red for an interruption. Keep clicking blue for a brief “mm-hmm”.", "听到打断改点红色，听到附和继续点蓝色"],
  "full-duplex-bench": ["Repeat the click test with 400 interruptions and 98 acknowledgements", "用 400 次打断和 98 次附和测试是否该停下点击"],
  "full-duplex-audio": ["Audio check · How often could we verify a stop after a cut-in?", "声音检测 · 插话后能确认停声的录音占比"],
};

export function criterion(id: string, language: Language) {
  return criteria[id]?.[language === "zh" ? 1 : 0];
}
