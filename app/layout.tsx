import type { Metadata } from "next";
import type { ReactNode } from "react";
import ClientLayout from "@/components/client-layout";
import "./globals.css";

export const metadata: Metadata = {
  title: "CRM Console",
  description: "CRM 销售增长工作台",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: ReactNode;
}>) {
  return (
    <html lang="zh-CN">
      <body>
        <ClientLayout>{children}</ClientLayout>
      </body>
    </html>
  );
}
