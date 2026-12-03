import type { Metadata } from "next";
import { AuthRoot } from "@/components/memora/landing/auth-island";
import "@/components/memora/concepts/concepts.css";

// Temporary landing concepts for the owner to compare (batch 13); removed once one is chosen.
export const metadata: Metadata = {
  robots: { index: false, follow: false },
};

export default function ConceptsLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      {children}
      <AuthRoot />
    </>
  );
}
