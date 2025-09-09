// D:\ICT_Final\EduTrack\frontend\app\layout.tsx
import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { ChakraProvider } from "@chakra-ui/react"; // <-- Make sure this import is there

const inter = Inter({ subsets: ["latin"] });

export const metadata: Metadata = {
  title: "EduTrack",
  description: "Student Management System",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className={inter.className}>
        <ChakraProvider> {/* <-- Yahan ChakraProvider wrap kiya hua ho */}
          {children}
        </ChakraProvider>
      </body>
    </html>
  );
}