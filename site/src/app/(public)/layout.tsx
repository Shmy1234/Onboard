import type { ReactNode } from "react";
import { Footer, PublicNav } from "@/components/shell/PublicNav";

export default function PublicLayout({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-col">
      <PublicNav />
      <main id="main" className="flex-1">{children}</main>
      <Footer />
    </div>
  );
}
