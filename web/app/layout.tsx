import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "LiveArena by Lexmount",
  icons: {icon:"/brand/livearena.svg"},
  description: "How fast can an agent act on your screen and respond when you change your mind?",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en" suppressHydrationWarning><body>{children}</body></html>;
}
