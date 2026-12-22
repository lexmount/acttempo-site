import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "LiveStage by Lexmount",
  icons: {icon:"/brand/livestage.svg"},
  description: "How fast can an agent act on your screen and respond when you change your mind?",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en" suppressHydrationWarning><body>{children}</body></html>;
}
