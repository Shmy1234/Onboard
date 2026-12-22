import { useEffect, useRef, useState } from "react";
import { shortSource } from "./shared";
import { importRepository, type ImportResult, type PickedFile } from "../lib/localImport";

function picked(files: FileList): PickedFile[] {
  return Array.from(files, (file) => ({
    path: file.webkitRelativePath || file.name,
    size: file.size,
    read: async () => new Uint8Array(await file.arrayBuffer()),
  }));
}

function Message(props: { readonly message: { text: string; error: boolean } | null }) {
  const { message } = props;
  if (!message) return <p role="status" />;
  return (
    <p role={message.error ? "alert" : "status"} className={message.error ? "error" : ""}>
      {message.text}
    </p>
  );
}

function describe(result: ImportResult): { text: string; error: boolean } {
  if (result.status === "ready") {
    return {
      text: `Imported ${result.name} from ${shortSource(result.data.brief)}.`,
      error: false,
    };
  }
  return { text: `Not imported (${result.reason}): ${result.detail}`, error: true };
}

export function ImportRepository(props: {
  readonly onImported: (result: Extract<ImportResult, { status: "ready" }>) => void;
}) {
  const input = useRef<HTMLInputElement>(null);
  const [message, setMessage] = useState<{ text: string; error: boolean } | null>(null);
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    input.current?.setAttribute("webkitdirectory", "");
  }, []);
  return (
    <section className="import" aria-label="Import a local repository">
      <button
        type="button"
        className="button"
        aria-disabled={busy}
        onClick={() => {
          if (!busy) input.current?.click();
        }}
      >
        Import local repository
      </button>
      <input
        id="import-folder"
        ref={input}
        type="file"
        hidden
        multiple
        disabled={busy}
        onChange={(event) => {
          const files = event.currentTarget.files;
          if (!files || files.length === 0) return;
          setBusy(true);
          setMessage({ text: "Reading files in this browser...", error: false });
          importRepository(picked(files))
            .then((result) => {
              setMessage(describe(result));
              if (result.status === "ready") props.onImported(result);
            })
            .catch((error: unknown) => {
              setMessage({ text: `Import failed: ${String(error)}`, error: true });
            })
            .finally(() => {
              setBusy(false);
              if (input.current) input.current.value = "";
            });
        }}
      />
      <p className="muted">
        Files stay on this device. Only tracked files that match the git index are used.
      </p>
      <Message message={message} />
    </section>
  );
}
