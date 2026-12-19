import type { Metadata } from "next";
import type { ReactNode } from "react";
import { Plus_Jakarta_Sans } from "next/font/google";
import { QueryProvider } from "@/components/providers/QueryProvider";
import { ThemeProvider } from "@/components/providers/ThemeProvider";
import "./globals.css";

const plusJakartaSans = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
  variable: "--font-plus-jakarta-sans",
  display: "swap",
});

export const metadata: Metadata = {
  title: "REKSA STIMI | Platform Rekognisi Pembelajaran Lampau STIMI YAPMI Makassar",
  description: "Ubah pengalaman kerja, pelatihan, dan keahlian Anda menjadi SKS sah untuk meraih gelar Sarjana Manajemen (S.M.) di STIMI YAPMI Makassar melalui program RPL Tipe A resmi.",
  icons: {
    icon: "/icon-logo-reksa.png",
  },
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="id" data-mode="light" className={plusJakartaSans.variable} suppressHydrationWarning>
      <head>
        {/* Anti-flash mode inline script */}
        <script
          dangerouslySetInnerHTML={{
            __html: `
              (function() {
                try {
                  var savedMode = localStorage.getItem('reksa_mode_theme') || 'light';
                  document.documentElement.setAttribute('data-mode', savedMode);
                  if (savedMode === 'dark') {
                    document.documentElement.classList.add('dark');
                  } else {
                    document.documentElement.classList.remove('dark');
                  }
                } catch (e) {}
              })();
            `,
          }}
        />
      </head>
      <body>
        <QueryProvider>
          <ThemeProvider>{children}</ThemeProvider>
        </QueryProvider>
      </body>
    </html>
  );
}
