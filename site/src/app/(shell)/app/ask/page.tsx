import { Copilot } from "@/components/ai/Copilot";
import { PageHeader } from "@/components/ui/Page";
import { aiConfigured } from "@/server/ai/copilot";
import { usageFor } from "@/server/ai/usage";
import { providers } from "@/server/auth/config";
import { requireViewer } from "@/server/auth/session";

export const metadata = { title: "Ask AI" };

export default async function AskPage() {
  const viewer = await requireViewer();
  const usage = await usageFor(viewer);
  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader
        title="Ask AI"
        description={
          <>
            The copilot retrieves cited evidence first, then {aiConfigured() ? "a language model writes a short answer that may only use those sources" : "assembles an answer straight from those sources, because no model key is configured"}. Press Ctrl J anywhere to open it in a side panel.
          </>
        }
      />
      <Copilot turnstileKey={viewer.isGuest ? providers().turnstile : null} initialRemaining={usage.remaining} />
      <p className="mt-8 border-t border-divider pt-4 text-xs text-muted">{usage.limit} questions a day {viewer.isGuest ? "shared by everyone using the guest account" : "per account"}. Read how the AI works on the AI page.</p>
    </div>
  );
}
