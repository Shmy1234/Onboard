const state = { folder: null, request: 0 };
const $ = (id) => document.getElementById(id);

function element(tag, text, className) {
  const node = document.createElement(tag);
  node.textContent = text;
  if (className) node.className = className;
  return node;
}

function render(result) {
  const target = $("result");
  target.replaceChildren();
  if (!result.ok) {
    const box = element("div", "", "error");
    box.append(
      element("h2", "Not answered: " + result.error),
      element("p", result.detail),
    );
    target.append(box);
    return;
  }
  const answer = result.answer;
  target.append(element("p", "Commit " + answer.commit));
  if (answer.abstained) {
    target.append(
      element("p", "No supporting evidence found. Onboard abstained."),
    );
    return;
  }
  const list = element("ul", "");
  for (const statement of answer.statements)
    list.append(element("li", statement.text));
  target.append(list);
  for (const cite of answer.cited_evidence) {
    target.append(
      element(
        "p",
        `${cite.path}:${cite.line_start} @ ${cite.commit.slice(0, 12)}`,
        "citation",
      ),
    );
  }
}

$("pick").addEventListener("click", async () => {
  const folder = await window.onboard.pickFolder();
  if (!folder) return;
  state.request++;
  state.folder = folder;
  $("result").replaceChildren();
  $("question").focus();
  $("folder").textContent = "Folder: " + folder;
  $("submit").disabled = false;
});

$("ask").addEventListener("submit", async (event) => {
  event.preventDefault();
  if (!state.folder) return;
  $("result").replaceChildren(element("p", "Working..."));
  const request = ++state.request;
  const result = await window.onboard.ask(state.folder, $("question").value);
  if (request !== state.request) return;
  render(result);
  if (
    (!result.ok || result.answer.abstained) &&
    document.activeElement === $("submit")
  ) {
    $("question").focus();
  }
});
