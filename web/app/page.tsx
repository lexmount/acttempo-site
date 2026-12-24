import HomePage from "../components/home-page";

const url = "https://livestage.lexmount.io/";
const description = "LiveStage tests how agents use apps, play games and respond to interruptions.";
export const metadata = {
  alternates: { canonical: url, languages: { en: url, zh: url + "zh" } },
  openGraph: { url, title: "LiveStage", description },
};

export default function Page() {
  return <HomePage language="en" />;
}
