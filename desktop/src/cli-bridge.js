import path from "node:path";

export const EXIT_CODES = Object.freeze({
  0: "ok",
  2: "missing_folder",
  3: "stale_evidence",
});
const MAX_QUESTION = 500;

export function askArguments(folder, question) {
  if (typeof folder !== "string" || !path.isAbsolute(folder)) {
    throw new TypeError("folder must be an absolute path");
  }
  if (
    typeof question !== "string" ||
    question.trim() === "" ||
    question.length > MAX_QUESTION
  ) {
    throw new TypeError("question must be 1 to 500 characters");
  }
  return ["-m", "onboard", "ask", folder, question.trim()];
}

export function interpret(code, stdout) {
  const status = EXIT_CODES[code] ?? "failed";
  let body = null;
  try {
    body = stdout.trim() ? JSON.parse(stdout) : null;
  } catch {
    body = null;
  }
  if (status === "ok" && body) {
    return { ok: true, answer: body };
  }
  return {
    ok: false,
    error: body?.error ?? status,
    detail: body?.detail ?? "",
  };
}

export class FolderAllowlist {
  #folders = new Set();

  grant(folder) {
    const resolved = path.resolve(folder);
    this.#folders.add(resolved);
    return resolved;
  }

  require(folder) {
    const resolved = path.resolve(String(folder));
    if (!this.#folders.has(resolved)) {
      throw new Error("folder was not chosen in this session");
    }
    return resolved;
  }
}

export function runAsk(execFile, python, env, folder, question) {
  const args = askArguments(folder, question);
  return new Promise((resolve) => {
    execFile(
      python,
      args,
      {
        env,
        windowsHide: true,
        timeout: 60000,
        maxBuffer: 8 * 1024 * 1024,
        shell: false,
      },
      (error, stdout) => {
        const code = error
          ? typeof error.code === "number"
            ? error.code
            : -1
          : 0;
        resolve(interpret(code, String(stdout ?? "")));
      },
    );
  });
}
