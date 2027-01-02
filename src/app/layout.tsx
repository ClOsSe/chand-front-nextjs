import { ReactNode } from "react";
import localFont from "next/font/local";
import "./globals.css";

// Has both Persian and Latin letters.
const vazir = localFont({
  src: [
    { path: "./fonts/Vazir-Thin.woff2", weight: "100" },
    { path: "./fonts/Vazir.woff2", weight: "400" },
    { path: "./fonts/Vazir-Medium.woff2", weight: "500" },
    { path: "./fonts/Vazir-Bold.woff2", weight: "700" },
  ],
  fallback: ["system-ui", "sans-serif"],
});

export const metadata = {
  icons: {
    icon: "/fav.png",
    shortcut: "/fav.png",
    apple: "/fav.png",
  },
};

// Applies the theme before <body> exists, so a refresh never paints the wrong one first.
// Keep it in step with ThemeProvider (storage key, default theme, class names).
const themeScript = `(function(){try{var t=localStorage.getItem("theme")||"system";if(t==="system")t=matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light";var d=document.documentElement;d.classList.add(t);d.style.colorScheme=t}catch(e){}})()`;

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body className={vazir.className}>{children}</body>
    </html>
  );
}
