import { LocalLinter, SuggestionKind } from "harper.js";
import { binary } from "harper.js/binary";
import type { Issue } from "./learning";
const engine = new LocalLinter({ binary });
export async function analyze(text: string, linter = engine) {
  const results: Issue[] = [];
  function add(
    at: number,
    from: string,
    to: string,
    kind: string,
    why: string,
    rule = "",
  ) {
    const end = at + from.length;
    if (
      !from ||
      from === to ||
      !text.startsWith(from, at) ||
      results.some((i) => at < i.at + i.from.length && end > i.at)
    )
      return;
    const before = text
      .slice(0, at)
      .split(/[.!?\n]/)
      .pop()!
      .slice(-80);
    const after = text
      .slice(end)
      .split(/[.!?\n]/)[0]
      .slice(0, 80);
    results.push({
      at,
      from,
      to,
      kind,
      why,
      rule,
      context: (before + "___" + after).trim(),
    });
  }
  for (const m of text.matchAll(
    /\b(doesn['’]t) (works|likes|needs|wants|plays|looks|runs|costs|helps|makes|seems|opens)\b/gi,
  )) {
    add(
      m.index,
      m[0],
      m[0].slice(0, -1),
      "Grammar",
      "After “doesn’t”, use the base form of the verb.",
      "base",
    );
  }
  for (const m of text.matchAll(
    /\b(he|she|it) (want|need|like|look|work|play|run|help)\b/gi,
  )) {
    if (
      !/(?:does|did|can|will|would|should|could|may|might|must|let|make|watch|see|do)\s+$/i.test(
        text.slice(0, m.index),
      )
    )
      add(
        m.index,
        m[0],
        m[0] + "s",
        "Grammar",
        "In the simple present, add s for he, she or it.",
        "third",
      );
  }

  for (const lint of await linter.lint(text, { language: "plaintext" })) {
    const span = lint.span(),
      options = lint.suggestions();
    try {
      const suggestion = options[0];
      if (!suggestion) continue;
      const at = span.start;
      let from = lint.get_problem_text(),
        to = suggestion.get_replacement_text();
      if (
        /(?:does|did|can|will|would|should|could|may|might|must)\s+(?:he|she|it)\s+$/i.test(
          text.slice(0, at),
        ) &&
        to === from + "s"
      )
        continue;
      if (suggestion.kind() === SuggestionKind.Remove) to = "";
      else if (suggestion.kind() !== SuggestionKind.Replace) to = from + to;
      let start = at;
      if (!to.trim() || !from.trim() || to.trim() === from.trim()) {
        const left = text.slice(0, at).match(/\S+\s*$/)?.[0] ?? "";
        const right = text.slice(at + from.length).match(/^\s*\S+/)?.[0] ?? "";
        start -= left.length;
        from = left + from + right;
        to = left + to + right;
      }
      if (to.trim() && to.trim() !== from.trim())
        add(
          start,
          from,
          to,
          lint.lint_kind_pretty(),
          to === "received"
            ? "In “received”, the letters after c are e, then i."
            : lint.message().replaceAll("`", ""),
        );
    } finally {
      span.free();
      options.forEach((o) => o.free());
      lint.free();
    }
  }
  return results.sort((a, b) => a.at - b.at);
}
