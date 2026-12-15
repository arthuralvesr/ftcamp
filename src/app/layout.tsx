import type { Metadata } from "next";
import "./globals.css";
import "./readability.css";
import { TournamentProvider } from "@/lib/store";
export const metadata: Metadata = { title: "Arena | Campeonato", description: "Acompanhe o campeonato ao vivo" };
export default function Layout({children}:{children:React.ReactNode}) { return <html lang="pt-BR"><body><TournamentProvider>{children}</TournamentProvider></body></html> }
