import HomePage from "../../components/home-page";

const url = "https://livestage.lexmount.io/";
const description = "LiveStage 评测智能体使用应用、玩游戏和响应打断的能力。";
export const metadata = {
  description,
  alternates: { canonical: url + "zh", languages: { en: url, zh: url + "zh" } },
  openGraph: { url: url + "zh", title: "LiveStage", description },
};

export default function Page() {
  return <HomePage language="zh" />;
}
