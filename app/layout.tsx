import type { Metadata } from "next";
import { Onest } from "next/font/google";
import "./globals.css";

const onest = Onest({
  variable: "--font-onest",
  subsets: ["latin", "cyrillic"],
});

export const metadata: Metadata = {
  title: "Hirify — тренажёр собеседований",
  description: "Репетиция собеседования с ИИ в роли HR и честный разбор ответов",
};

// Applies the saved theme before first paint, so a dark-theme user never sees a white flash.
// Static string, no user input inside.
const themeInitScript = `try{var s=JSON.parse(localStorage.getItem("hirify:settings")||"{}");if(s.theme==="dark")document.documentElement.dataset.theme="dark"}catch(e){}`;

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="ru" className={`${onest.variable} antialiased`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
      </head>
      <body>{children}</body>
    </html>
  );
}
