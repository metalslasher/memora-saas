import { Literata } from "next/font/google";
import { ConceptA } from "@/components/memora/concepts/concept-a";

const serif = Literata({ subsets: ["latin", "cyrillic"], variable: "--font-a-serif", display: "swap" });

export const dynamic = "force-static";

export default function Page() {
  return (
    <div className={serif.variable}>
      <ConceptA />
    </div>
  );
}
