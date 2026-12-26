import type { Metadata } from "next";
import "@fontsource-variable/bricolage-grotesque";
import "./globals.css";
import Navbar from "@/components/Navbar";
import StoreProvider from "@/components/StoreProvider";

export const metadata: Metadata = {
  title: "SeatHold - Event booking",
  description: "Book event seats without double booking.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen overflow-x-clip bg-stone-50 text-stone-900 antialiased">
        <StoreProvider>
          <Navbar />
          <main className="mx-auto max-w-5xl px-4 py-8">{children}</main>
        </StoreProvider>
      </body>
    </html>
  );
}
