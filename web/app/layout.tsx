import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "LiveStage",
  icons: {icon:"/brand/livestage.svg"},
  description: "LiveStage benchmarks real-time computer-use agents. We test whether they finish tasks, stop when you say “wait” and keep going when you say “mm-hm”.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en" suppressHydrationWarning><body>{children}</body></html>;
}
