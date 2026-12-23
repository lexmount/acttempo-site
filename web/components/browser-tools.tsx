import { ArrowUpRight } from "lucide-react";
import type { Language } from "../lib/i18n";

export function BrowserTools({ language }: { language?: Language }) {
  const zh = language === "zh";
  const tools = [
    ["Lexmount Browser", "https://browser.lexmount.com/", zh ? "云端浏览器 API" : "A cloud browser API"],
    ["Moli", "https://github.com/lexmount/moli", zh ? "可在本地运行的开源浏览器" : "An open-source browser you can run locally"],
    ["Webstone", "https://webstone.lexmount.io/", zh ? "对比浏览器和网页工具的表现" : "Compare browsers and web tools"],
  ];
  return <section className="about-lexmount">
    <h2>{zh ? "关于 Lexmount" : "About Lexmount"}</h2>
    <p>{zh ? "Lexmount 开发了 LiveStage，也为智能体开发者提供以下工具。" : "Lexmount builds LiveStage and tools for developers working on browser agents."}</p>
    <nav className="browser-tools" aria-label={zh ? "浏览器工具" : "Browser tools"}>
      {tools.map(([name, href, description]) => (
        <a key={name} href={href} target="_blank" rel="noopener" referrerPolicy="origin">
          <span>{name} <ArrowUpRight size={13} aria-hidden="true" /></span>
          {description}
        </a>
      ))}
    </nav>
  </section>;
}
