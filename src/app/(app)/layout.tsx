import { WalletProvider } from "@/hooks/useWallet";
import { PlayerProvider } from "@/hooks/usePlayer";
import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import PlayerBar from "@/components/player/PlayerBar";

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <WalletProvider>
      <PlayerProvider>
        <Navbar />
        <div className="flex-1 pb-14">{children}</div>
        <Footer />
        <PlayerBar />
      </PlayerProvider>
    </WalletProvider>
  );
}
