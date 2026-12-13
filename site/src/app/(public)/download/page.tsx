import { LinkButton } from "@/components/ui/Button";
import { Download } from "@/components/ui/icons";

export const metadata = { title: "Download" };

const RELEASES = "https://github.com/Shmy1234/Onboard/releases/latest";

export default function DownloadPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-14 sm:px-6">
      <h1 className="font-display text-3xl font-semibold tracking-tight sm:text-4xl">Run Onboard on your own repository</h1>
      <p className="mt-3 text-lg text-muted">The website shows pre-computed runs over two fixture repositories. To ask questions about your own code, use the desktop app or the command line. Both run the same Python engine locally.</p>
      <section aria-labelledby="desktop" className="mt-10 border-t border-divider pt-8">
        <h2 id="desktop" className="font-display text-xl font-semibold">Desktop app for Windows</h2>
        <p className="mt-2 text-muted">A portable Electron 45 app with a bundled Python runtime. It shows this same interface, adds a folder picker, and checks that the folder is a clean Git checkout before it answers.</p>
        <ol className="mt-4 list-decimal space-y-2 pl-5">
          <li>Download the zip from the latest release and extract it.</li>
          <li>Run Onboard.exe. The build is unsigned, so Windows SmartScreen may warn you: choose More info, then Run anyway.</li>
          <li>Sign in to the site inside the app, then choose Sign in with a code. The app approves the code for you; from another browser you can enter it under Settings, Desktop sign-in.</li>
          <li>Pick a folder, ask a question, and press Push to Library to save the answer to your account. Nothing uploads unless you press it.</li>
        </ol>
        <LinkButton href={RELEASES} variant="primary" icon={<Download />} className="mt-6">Download for Windows</LinkButton>
      </section>
      <section aria-labelledby="cli" className="mt-10 border-t border-divider pt-8">
        <h2 id="cli" className="font-display text-xl font-semibold">Command line</h2>
        <p className="mt-2 text-muted">Python 3.11 or later, standard library only, no network access.</p>
        <pre className="mt-4 overflow-x-auto bg-surface p-4 font-mono text-sm leading-relaxed"><code>{`git clone https://github.com/Shmy1234/Onboard
cd Onboard
python -m pip install -e .
onboard ask path/to/repo "How do I run the tests?"`}</code></pre>
      </section>
    </div>
  );
}
