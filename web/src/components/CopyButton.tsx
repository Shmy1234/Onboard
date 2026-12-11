import { useState } from "react";

export function CopyButton(props: {
  readonly text: string;
  readonly label: string;
  readonly accessibleName?: string;
}) {
  const { text, label, accessibleName } = props;
  const [status, setStatus] = useState("");
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setStatus("Copied");
    } catch {
      setStatus("Copy failed");
    }
  };
  return (
    <button
      type="button"
      className="button ghost small"
      aria-label={accessibleName ?? label}
      onClick={() => {
        void copy();
      }}
      onBlur={() => {
        setStatus("");
      }}
    >
      <span aria-hidden="true">{status || label}</span>
      <span className="visually-hidden" role="status">
        {status}
      </span>
    </button>
  );
}
