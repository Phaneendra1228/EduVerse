import type { Metadata } from "next";
import "./icons/icons.css";
import "./globals.css";
import "./discover.css";
import "./interaction.css";
import MainLayoutWrapper from "@/components/MainLayoutWrapper";
import GoogleTranslate from "@/components/GoogleTranslate";
import Providers from "@/components/Providers";

export const metadata: Metadata = {
  title: "EduVerse — Future of Learning",
  description: "EduVerse - Your gateway to world-class education, career guidance, and professional development. Learn, grow, and succeed with us.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en" suppressHydrationWarning
      className="h-full antialiased"
    >
      <head>
        <script dangerouslySetInnerHTML={{__html:"try{document.documentElement.classList.toggle('night',localStorage.getItem('theme')==='dark')}catch{}"}} />

      </head>
      <body className="min-h-full flex flex-col">
        <Providers>
          <MainLayoutWrapper>
            {children}
          </MainLayoutWrapper>
          <GoogleTranslate />
        </Providers>
      </body>
    </html>
  );
}
