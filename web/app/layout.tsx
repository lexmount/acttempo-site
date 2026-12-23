import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "LiveStage",
  icons: {icon:"/brand/livestage.svg"},
  description: "LiveStage tests how agents use apps, play games and respond to interruptions.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en" suppressHydrationWarning><body>{children}</body></html>;
}
