const assert = require("node:assert/strict");
const { execFileSync } = require("node:child_process");
const { writeFileSync } = require("node:fs");
const path = require("node:path");

const question = "How do I install and set up the project?";
const file = "README.md";

function fixtureGit(folder) {
  return (...args) =>
    execFileSync(
      "git",
      [
        "-c",
        "user.name=Fixture",
        "-c",
        "user.email=test@example.invalid",
        "-c",
        "maintenance.auto=false",
        "-c",
        "gc.auto=0",
        "-c",
        "core.autocrlf=false",
        ...args,
      ],
      {
        cwd: folder,
        encoding: "utf8",
        env: {
          PATH: process.env.PATH,
          SystemRoot: process.env.SystemRoot,
          GIT_CONFIG_GLOBAL: process.platform === "win32" ? "NUL" : "/dev/null",
          GIT_CONFIG_NOSYSTEM: "1",
          GIT_AUTHOR_DATE: "2025-01-01T00:00:00Z",
          GIT_COMMITTER_DATE: "2025-01-01T00:00:00Z",
        },
      },
    ).trim();
}

function fixture(root, name = "demo") {
  const folder = path.join(root, name);
  const git = fixtureGit(folder);
  require("node:fs").mkdirSync(folder);
  git("init", "-q", "-b", "main");
  function edit(text, title = "") {
    writeFileSync(
      path.join(folder, file),
      (title ? "# " + title + "\n\n" : "") +
        "## Install\n\n```sh\n" +
        text +
        "\n```\n",
    );
  }
  function commit(text, title) {
    edit(text, title);
    git("add", file);
    git("commit", "-qm", "setup");
    const revision = git("rev-parse", "HEAD");
    const lines = git("show", revision + ":" + file).split("\n");
    const line = lines.indexOf(text) + 1;
    assert(line > 0);
    return {
      commit: revision,
      path: file,
      line_start: line,
      line_end: line,
      text: lines[line - 1],
    };
  }
  return { folder, git, edit, commit };
}

module.exports = { fixture, question };
