import { Unbounded } from "next/font/google";
import { Landing } from "@/components/memora/landing/landing";

// The landing's display face; the app itself stays on Geist.
const display = Unbounded({ subsets: ["latin", "cyrillic"], weight: "600", variable: "--font-display", display: "swap" });

// Static page: sign-in state is read on the client, ?next= is handled by the proxy.
export const dynamic = "force-static";

export default function Home() {
  return (
    <div className={display.variable}>
      <Landing />
    </div>
  );
}
