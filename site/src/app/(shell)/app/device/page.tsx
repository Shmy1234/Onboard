import { DeviceApprove } from "@/components/shell/DeviceApprove";
import { PageHeader } from "@/components/ui/Page";
import { requireViewer } from "@/server/auth/session";

export const metadata = { title: "Desktop sign-in" };

export default async function DevicePage({ searchParams }: { searchParams: Promise<{ code?: string }> }) {
  const [viewer, { code }] = await Promise.all([requireViewer(), searchParams]);
  return (
    <div className="mx-auto max-w-xl">
      <PageHeader title="Desktop sign-in" description="Enter the code the desktop app shows. The app can then push answers to your library; it cannot read anything else." />
      {viewer.isGuest ? <p className="rounded-lg border border-divider bg-surface p-4">The guest account cannot connect the desktop app. Create an account first.</p> : <DeviceApprove initial={code ?? ""} />}
    </div>
  );
}
