import { ArrowUpRight } from "lucide-react";
import type { Language } from "../lib/i18n";

export function BrowserTools({ language }: { language?: Language }) {
  const zh = language === "zh";
  const tools = [
    ["Lexmount Browser", "https://browser.lexmount.com/", zh ? "通过 API 在云端操作浏览器" : "Control a cloud browser via API"],
    ["Moli", "https://github.com/lexmount/moli", zh ? "在本地运行开源无头浏览器" : "Run an open-source headless browser locally"],
    ["Webstone", "https://webstone.lexmount.io/", zh ? "对比网页抓取和浏览器操作的成功率" : "Compare web fetching and browser automation results"],
  ];
  return <nav className="browser-tools" aria-label={zh ? "浏览器工具" : "Browser tools"}>
    {tools.map(([name, href, description]) => (
      <a key={name} href={href} target="_blank" rel="noopener" referrerPolicy="origin">
        <span>{name} <ArrowUpRight size={14} aria-hidden="true" /></span>
        {description}
      </a>
    ))}
  </nav>;
}
