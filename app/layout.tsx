import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "EnigmaMeet — tu espacio conectado",
  description: "Chats, eventos y reuniones en un mismo lugar.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="es"><body>{children}</body></html>;
}