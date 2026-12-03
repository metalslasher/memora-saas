import { Unbounded } from "next/font/google";
import { ConceptB } from "@/components/memora/concepts/concept-b";

const display = Unbounded({ subsets: ["latin", "cyrillic"], variable: "--font-b-display", display: "swap" });

export const dynamic = "force-static";

export default function Page() {
  return (
    <div className={display.variable}>
      <ConceptB />
    </div>
  );
}
