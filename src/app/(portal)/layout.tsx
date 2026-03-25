import { WalletProvider } from "@/hooks/useWallet";

export default function PortalLayout({ children }: { children: React.ReactNode }) {
  return <WalletProvider>{children}</WalletProvider>;
}
