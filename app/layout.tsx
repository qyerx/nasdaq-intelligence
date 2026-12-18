import type { Metadata } from "next";
import "./globals.css";
export const metadata: Metadata = {
  title: "Nasdaq Intelligence",
  description: "Nasdaq-100 news intelligence dashboard",
  manifest: "/manifest.json",
  themeColor: "#08080b",
  icons: { icon: "/icon.svg", apple: "/icon.svg" },
  appleWebApp: { capable: true, statusBarStyle: "black-translucent", title: "Nasdaq Intel" }
};
export default function RootLayout({ children }: Readonly<{children: React.ReactNode}>) {
  return <html lang="en"><body>{children}</body></html>;
}