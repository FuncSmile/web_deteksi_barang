import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Deteksi Barang — YOLOv8 Dashboard",
  description: "Real-time object detection dashboard powered by YOLOv8",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id" className="dark">
      <body className="antialiased">{children}</body>
    </html>
  );
}
