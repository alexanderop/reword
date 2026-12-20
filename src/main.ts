import { isSpelling, lesson, library, memoryWords } from "./spellings";
import { example } from "./choices";
import type { View } from "effect/ui";
import { Effect, Layer } from "effect";
import { BrowserHost, Html } from "effect/ui/html";
import {
  Check,
  Save,
  openBook,
  Msg,
  Model,
  initial,
  reduce,
  type Message,
} from "./state";
import {
  canSave,
  day,
  prompts,
  key,
  question,
  isDue,
  label,
  type Book,
} from "./learning";
import "./style.css";

const paths = {
  Write: "M4 20l5-1L21 7l-4-4L5 15zM14 6l4 4",
  Practice: "M4 7h15l-4-4M20 17H5l4 4M20 7v4M4 17v-4",
  Profile: "M5 19v-5M12 19V5M19 19V9",
  right: "M4 12h16m-7-7 7 7-7 7",
  more: "M9 6l6 6-6 6",
  change:
    "M3 6h3c6 0 6 12 12 12h3m-4-4 4 4-4 4M3 18h3q2 0 4-3m4-6q2-3 4-3h3m-4-4 4 4-4 4",
  lock: "M6 10h12v11H6zM8 10V7a4 4 0 1 1 8 0v3",
  check: "M4 12l5 5L20 6",
  spark: "M12 2Q12 12 2 12Q12 12 12 22Q12 12 22 12Q12 12 12 2Z",
};
const go =
  (action: string, index = 0) =>
  () =>
    Msg.Go({ action, index, now: Date.now() });
const field =
  (field: string) =>
  ({ value }: { value: string }) =>
    Msg.Field({ field, value });
const date = (n: number) =>
  new Date(n).toLocaleDateString("en", { month: "short", day: "numeric" });
function view(h: Html.H<Message>, m: Model) {
  const { book: b, page, feedback } = m,
    p = b.profiles[b.active],
    vocabulary = p.vocabulary ?? [],
    cards = p.cards,
    due = cards.filter((c) => isDue(c, m.now));
  const icon = (name: keyof typeof paths) =>
    h.svg
      .attrs({
        width: "18",
        height: "18",
        viewBox: "0 0 24 24",
        fill: "none",
        stroke: "currentColor",
        "stroke-width": "1.9",
        "stroke-linecap": "round",
        "stroke-linejoin": "round",
        "aria-hidden": "true",
      })
      .children(h.path.attr("d", paths[name]));
  const button = (a: string, t: string, cls = "", i = 0) =>
    h.button
      .attr("type", "button")
      .class(cls)
      .on("click", go(a, i))
      .children(t, cls === "primary" ? icon("right") : "");
  const title = (t: string) => h.h2.children(t);
  const sub = (t: string) => h.p.class("sub").children(t);
  const row = (...content: View.Input<Message, never>[]) =>
    h.div.class("row").children(...content);
  const hero = (tag: string, t: string, desc: string, shuffle = false) =>
    h.div.class("hero").children(
      h.img.attrs({ src: "./bird.svg", alt: "" }),
      h.div.class("eyebrow").children(
        icon("spark"),
        tag,
        shuffle
          ? h.button
              .attr("aria-label", "Change prompt")
              .on("click", go("prompt", (prompt + 1) % (prompts.length - 1)))
              .children(icon("change"))
          : "",
      ),
      h.h1.children(t),
      h.p.children(desc),
    );
  const alert = h.p.attr("role", "status").class("notice").children(feedback);
  const prompt =
    p.day === day(m.now) || p.draft ? p.prompt : new Date(m.now).getDay();
  const heading = (t: string) => h.div.class("heading").children(title(t));
  const tiles = (list: typeof cards) =>
    h.article.children(
      ...list.map((c) =>
        h.button
          .class("tile")
          .on("click", go("one", cards.indexOf(c)))
          .children(
            h.span
              .class(/spell|typo/i.test(c.kind) ? "badge gold" : "badge")
              .children(/spell|typo/i.test(c.kind) ? "Aa" : "V₁"),
            h.span
              .class("grow")
              .children(
                label(c),
                h.small.children(
                  c.kind +
                    " · " +
                    (isDue(c, m.now) ? c.score % 5 : c.score) +
                    "/5 correct",
                ),
              ),
            h.span
              .class(isDue(c, m.now) ? "pill" : "pill green")
              .children(
                isDue(c, m.now)
                  ? c.score % 5
                    ? "Continue"
                    : "Practice"
                  : "Due " + date(c.due),
              ),
            icon("more"),
          ),
      ),
    );
  const starter = h.article
    .class("starter")
    .children(
      h.span.class("badge").children(icon("spark")),
      h.div
        .class("grow")
        .children(
          title("Try a warm-up"),
          sub("Practice spelling and verbs in two short drills."),
        ),
      button("starter", "Start drills", "secondary"),
    );
  const personal = (word: string) =>
    p.notes?.find((n) => n.word.toLowerCase() === word.toLowerCase())?.text;
  const examples = (info: ReturnType<typeof lesson>) =>
    info.examples.length
      ? h.div
          .class("family")
          .children(...info.examples.map((x) => h.span.children(x)))
      : "";
  function coach(word: string, original: string) {
    const typed = m.lastTry || original;
    const info = lesson(word, typed);
    const { diff, left, focus, right } = info;
    const titles = [
      "",
      "Spot the difference",
      "Look for a pattern",
      "Make it memorable",
      "Look, say, cover, write",
      "Fill the gap",
    ];
    const split = (value: string, part: string) =>
      h.span.children(
        value.slice(0, diff.start),
        h.mark.children(part || "·"),
        value.slice(diff.start + part.length),
      );
    return h.section
      .class("coach")
      .attr("aria-live", "polite")
      .children(
        h.div
          .class("group")
          .children(
            h.img.attrs({ src: "./bird.svg", alt: "" }),
            title(titles[m.stage]),
          ),
        m.stage === 1
          ? h.div
              .class("contrast")
              .children(
                h.del.children(split(typed, diff.wrong)),
                " → ",
                h.ins.children(split(word, diff.correct)),
              )
          : "",
        m.stage === 2
          ? h.div.children(h.p.children(info.pattern), examples(info))
          : "",
        m.stage === 3
          ? h.div.children(
              h.p.children(personal(word) || info.trick),
              personal(word) ? sub("Your memory trick") : "",
            )
          : "",
        m.stage === 4
          ? h.div.children(
              h.div
                .class("chunks")
                .children(
                  ...[left, focus, right]
                    .filter(Boolean)
                    .map((part) => h.span.children(part)),
                ),
              sub(
                "Say each part aloud. Hide the word, then spell it without looking.",
              ),
            )
          : "",
        m.stage === 5
          ? h.div
              .class("guide")
              .children(
                h.strong.children(left + "_".repeat(focus.length) + right),
                ...info.options.map((o, i) =>
                  button("choose", o, "secondary", i),
                ),
                feedback === "wrongChoice"
                  ? h.p.children("Try the other spelling.")
                  : "",
              )
          : "",
        m.stage < 5 ? button("cover", "Cover and try", "secondary") : "",
      );
  }
  function content() {
    switch (page) {
      case "Memory": {
        const words = memoryWords(cards, p.notes ?? []);
        const query = m.search.trim().toLowerCase();
        const learned = new Set(
          cards.filter(isSpelling).map((c) => c.to.toLowerCase()),
        );
        const hits = words
          .map((word, i) => ({ word, i }))
          .filter(({ word }) => word.toLowerCase().includes(query));
        return h.article.class("pad stack").children(
          row(
            h.h1.children("Memory Book"),
            button("Profile", "Back to profile", "secondary"),
          ),
          sub(
            "Your practice words and personal tricks come first. Explore " +
              library.length +
              " spelling lessons below.",
          ),
          h.input
            .attrs({
              "aria-label": "Search spelling lessons",
              placeholder: "Search for a word…",
              type: "search",
            })
            .value(m.search)
            .on("input", field("search")),
          h.div.class("lessons").children(
            ...hits.map(({ word, i }) =>
              h.button
                .class("tile")
                .on("click", go("openLesson", i))
                .children(
                  h.span.class("grow").children(word),
                  h.small.children(
                    personal(word)
                      ? "My trick"
                      : learned.has(word.toLowerCase())
                        ? "In practice"
                        : "Lesson",
                  ),
                  icon("more"),
                ),
            ),
          ),
          hits.length
            ? ""
            : sub("No matching lessons. New spelling drills also appear here."),
        );
      }
      case "Lesson": {
        const word = m.selected;
        const info = lesson(
          word,
          cards.find((c) => isSpelling(c) && c.to === word)?.from ?? "",
        );
        return h.article.class("pad stack").children(
          row(
            h.h1.children(info.left, h.mark.children(info.focus), info.right),
            button("backToBook", "Back to book", "secondary"),
          ),
          h.div
            .class("coach")
            .children(
              title("Spelling pattern"),
              h.p.children(info.pattern),
              examples(info),
            ),
          h.div.children(title("Memory trick"), h.p.children(info.trick)),
          h.form
            .class("stack")
            .on("submit", go("saveNote"))
            .children(
              title("My memory trick"),
              sub(
                "Use your own reminder during practice. Save an empty note to restore the original trick.",
              ),
              h.input
                .attrs({
                  "aria-label": "My memory trick",
                  placeholder: "Write a reminder…",
                  maxlength: "240",
                })
                .value(m.note)
                .on("input", field("note")),
              row(alert, h.button.class("primary").children("Save trick")),
            ),
        );
      }
      case "Vocabulary":
        return h.article.class("pad stack").children(
          row(
            h.h1.children("My vocabulary"),
            button("Profile", "Back to profile", "secondary"),
          ),
          sub(
            "Save brands, names and specialist terms for " +
              p.name +
              ". Reword ignores spelling and capitalization for these words. Grammar checks stay on.",
          ),
          h.form
            .class("row")
            .on("submit", go("addWord"))
            .children(
              h.input
                .attrs({
                  "aria-label": "Vocabulary word",
                  placeholder: "Enter a word",
                  maxlength: "80",
                  spellcheck: "false",
                  autocapitalize: "off",
                })
                .value(m.word)
                .on("input", field("word")),
              h.button.class("primary").children("Add word"),
            ),
          feedback ? alert : "",
          title("Saved words (" + vocabulary.length + ")"),
          vocabulary.length
            ? vocabulary.map((word, i) =>
                h.div.class("fix").children(
                  row(
                    h.strong.children(word),
                    h.button
                      .class("link")
                      .attr("aria-label", "Remove " + word)
                      .on("click", go("removeWord", i))
                      .children("Remove"),
                  ),
                ),
              )
            : sub("You can also add a word while reviewing your writing."),
        );
      case "Accounts":
        return h.article.class("pad stack").children(
          row(h.h1.children("Local profiles"), button("Write", "Close")),
          sub(
            "Each profile has its own draft and practice history in this browser. Anyone using this browser can open it. Clearing site data removes all profiles.",
          ),
          ...b.profiles.map((x, j) =>
            h.button
              .class("tile")
              .on("click", go("switch", j))
              .children(
                h.span
                  .class("avatar")
                  .children(Array.from(x.name)[0].toUpperCase()),
                x.name,
                j === b.active ? icon("check") : "",
              ),
          ),
          h.form
            .class("row")
            .on("submit", go("create"))
            .children(
              h.input
                .attrs({
                  "aria-label": "Profile name",
                  placeholder: "New profile name",
                  maxlength: "32",
                })
                .value(m.name)
                .on("input", field("name")),
              h.button.class("primary").children("Create profile"),
            ),
          alert,
          button("Delete", "Delete current profile", "danger"),
        );
      case "Delete":
        return h.article
          .class("pad stack")
          .children(
            title("Delete " + p.name + "?"),
            sub(
              "This will permanently remove this profile, its draft and practice history.",
            ),
            row(
              button("Accounts", "Cancel", "secondary"),
              button("delete", "Delete permanently", "danger"),
            ),
          );
      case "Checking":
        return h.article
          .class("pad stack")
          .attr("role", "status")
          .children(
            title("Checking your writing…"),
            sub(
              "The first check loads a 20 MB English dictionary and grammar engine on your device.",
            ),
          );
      case "Review": {
        const n = m.issues.length - m.skips.length;
        let end = 0;
        const parts = m.issues.map((x, i) => {
          const before = p.draft.slice(end, x.at);
          end = x.at + x.from.length;
          return h.span.children(
            before,
            m.skips.includes(i)
              ? x.from
              : h.span.children(
                  h.del.children(x.from),
                  " ",
                  h.ins.children(x.to),
                ),
          );
        });
        return h.article.class("pad stack").children(
          row(
            h.h1.children(
              n
                ? n + " suggestion" + (n > 1 ? "s" : "")
                : m.issues.length
                  ? "All skipped"
                  : "No issues flagged",
            ),
            button("Write", "Back to draft", "secondary"),
          ),
          h.div.class("quote").children(...parts, p.draft.slice(end)),
          m.issues.length
            ? sub(
                "Review each suggestion before saving. Names, style and context can fool the checker.",
              )
            : "",
          feedback ? alert : "",
          ...m.issues.map((x, i) =>
            h.div
              .class("fix")
              .children(
                row(
                  h.strong.children(x.from + " → " + x.to),
                  canSave(x)
                    ? button("remember", "Add to vocabulary", "secondary", i)
                    : "",
                  button(
                    "skip",
                    m.skips.includes(i) ? "Undo" : "Skip",
                    "link",
                    i,
                  ),
                ),
                sub(x.kind + " · " + x.why),
              ),
          ),
          n
            ? row(
                button("apply", "Apply & save for later", "secondary"),
                button("practice", "Practice corrections", "primary"),
              )
            : "",
          m.choices.length
            ? h.section.class("choices").children(
                title("Word choice"),
                sub(
                  "Your wording works. Try an alternative if it fits your meaning, or save it for practice.",
                ),
                ...m.choices.map((x, i) => {
                  const sample = example(x);
                  const saved = cards.some((c) => key(c) === key(x));
                  return h.div
                    .class("choice")
                    .children(
                      h.div.children(x.from + " → ", h.strong.children(x.to)),
                      sub(x.why),
                      sample
                        ? h.p
                            .class("example")
                            .children(sample.replace("___", x.to.toLowerCase()))
                        : "",
                      row(
                        button(
                          "useChoice",
                          "Use “" + x.to + "”",
                          "secondary",
                          i,
                        ),
                        saved
                          ? h.span
                              .class("success")
                              .children("✓ Saved for practice")
                          : button(
                              "learnChoice",
                              "Save for practice",
                              "link",
                              i,
                            ),
                      ),
                    );
                }),
              )
            : "",
        );
      }
      case "Drill":
      case "Done": {
        const c = cards.find((x) => key(x) === m.queue[0])!;
        if (page === "Done")
          return h.article.children(
            hero(
              "5 of 5 correct",
              "Nicely done!",
              "Next review for “" + label(c) + "” on " + date(c.due) + ".",
            ),
            h.div
              .class("pad")
              .children(
                row(
                  button("Write", "Back to writing"),
                  m.queue.length > 1
                    ? button("next", "Next pattern", "primary")
                    : button("Profile", "View profile", "primary"),
                ),
              ),
          );
        const [sentence, answer] = question(c);
        const spelling = isSpelling(c);
        const showing =
          spelling &&
          m.stage > 0 &&
          ["retry", "hint", "wrongChoice"].includes(feedback);
        const guided = showing && m.stage === 5;
        return h.article.class("pad stack").children(
          row(
            h.div.class("eyebrow").children(c.kind + " practice"),
            button("Practice", "Exit drill", "secondary"),
          ),
          h.div
            .class("steps")
            .children(
              ...[0, 1, 2, 3, 4].map((n) =>
                h.i.class(n < c.score ? "yes" : ""),
              ),
            ),
          row(
            title(
              c.kind === "Vocabulary"
                ? "Recall the alternative"
                : c.rule
                  ? "Use the correct verb form"
                  : "Type the correction",
            ),
            h.strong.children(c.score + "/5"),
          ),
          c.kind === "Vocabulary"
            ? sub(
                "Instead of “" +
                  c.from +
                  "”, recall the alternative starting with “" +
                  c.to[0] +
                  "”. " +
                  c.why,
              )
            : spelling && m.stage > 0
              ? ""
              : !c.rule
                ? sub("Correct “" + c.from + "” in the sentence below.")
                : "",
          h.div.class("quote").children(sentence),
          showing ? coach(answer, c.from) : "",
          guided
            ? ""
            : h.form
                .class("stack")
                .on("submit", go("answer"))
                .children(
                  h.input
                    .attrs({
                      "aria-label": "Your answer",
                      placeholder: "Type your answer…",
                      autocomplete: "off",
                      autocapitalize: "off",
                      spellcheck: "false",
                      autofocus: "",
                    })
                    .value(m.answer)
                    .on("input", field("answer")),
                  h.p
                    .attr("role", "status")
                    .class(feedback === "Correct!" ? "success" : "notice")
                    .children(
                      showing
                        ? feedback === "retry"
                          ? "Try again."
                          : ""
                        : feedback === "retry" || feedback === "hint"
                          ? (feedback === "retry"
                              ? c.kind === "Vocabulary"
                                ? "Try the word you saved. "
                                : "Try again. "
                              : "") +
                            c.why +
                            " Answer: " +
                            answer
                          : feedback,
                    ),
                  row(
                    button("hint", showing ? "Next hint" : "Show hint", "link"),
                    h.button
                      .class("primary")
                      .children("Check answer", icon("right")),
                  ),
                ),
        );
      }
      case "Profile":
        return h.section.children(
          h.article.children(
            hero(
              "Learning profile",
              p.name,
              p.completed +
                " drills completed · " +
                cards.length +
                " saved patterns · " +
                due.length +
                " ready to practice",
            ),
            h.div
              .class("pad")
              .children(
                row(
                  h.span
                    .class("group")
                    .children(icon("lock"), "Stored in this browser"),
                  button("Memory", "Memory Book", "secondary"),
                  button("Vocabulary", "My vocabulary", "secondary"),
                  button("Accounts", "Manage profiles", "secondary"),
                ),
              ),
          ),
          heading("Your patterns"),
          cards.length
            ? tiles(cards)
            : sub(
                "Check some writing and save suggestions to build your collection.",
              ),
        );
      case "Practice":
        return h.section.children(
          h.article.children(
            hero(
              "Practice queue",
              due.length
                ? due.length + " ready to practice"
                : cards.length
                  ? "All caught up!"
                  : "Build your routine",
              "Get five answers right to schedule your next review.",
            ),
          ),
          h.div
            .class("heading")
            .children(
              title("Your drills"),
              due.length ? button("all", "Practice all", "primary") : "",
            ),
          cards.length
            ? tiles([...due, ...cards.filter((c) => !due.includes(c))])
            : starter,
        );
      default: {
        const words = p.draft.match(/\S+/g)?.length ?? 0;
        return h.section.children(
          h.article.children(
            hero(
              prompt === prompts.length - 1 ? "Open editor" : "Daily prompt",
              prompts[prompt][0],
              prompts[prompt][1],
              true,
            ),
            h.div.class("pad").children(
              h.textarea
                .attrs({
                  "aria-label": "Your writing",
                  placeholder: "Start writing here…",
                  spellcheck: "false",
                  autocorrect: "off",
                  maxlength: "15000",
                })
                .value(p.draft)
                .on("input", field("draft")),
              h.div
                .class("foot")
                .children(
                  h.div
                    .class("group")
                    .children(
                      h.small.children(
                        words + (words === 1 ? " word" : " words"),
                      ),
                      p.draft
                        ? button("clear", "Clear", "link")
                        : button("sample", "Try sample", "link"),
                      prompt === prompts.length - 1
                        ? ""
                        : button(
                            "prompt",
                            "Free write",
                            "link",
                            prompts.length - 1,
                          ),
                    ),
                  button("check", "Check writing", "primary"),
                ),
              feedback ? alert : "",
            ),
          ),
          h.div
            .class("heading")
            .children(
              title("Today’s practice"),
              button("Practice", "View all ›", "link"),
            ),
          due.length
            ? tiles(due.slice(0, 3))
            : cards.length
              ? sub(
                  "All caught up. Your next review is on " +
                    date(Math.min(...cards.map((x) => x.due))) +
                    ".",
                )
              : starter,
        );
      }
    }
  }
  const tab = ["Done", "Drill"].includes(page)
    ? "Practice"
    : ["Accounts", "Delete", "Vocabulary", "Memory", "Lesson"].includes(page)
      ? "Profile"
      : page === "Practice" || page === "Profile"
        ? page
        : "Write";
  return h.div.children(
    h.header.children(
      h.div
        .class("brand")
        .children(h.img.attrs({ src: "./icon.svg", alt: "" }), "Reword"),
      h.nav.children(
        ...(["Write", "Practice", "Profile"] as const).map((t) =>
          h.button
            .class(t === tab ? "on" : "")
            .disabled(page === "Checking")
            .on("click", go(t))
            .children(icon(t), t),
        ),
      ),
      h.button
        .class("account")
        .disabled(page === "Checking")
        .attr(
          "aria-label",
          p.name === "Guest" ? "Create or switch profile" : "Switch profile",
        )
        .on("click", go("Accounts"))
        .children(
          h.span.class("avatar").children(Array.from(p.name)[0].toUpperCase()),
          h.span.children(p.name === "Guest" ? "Create profile" : p.name),
          icon("more"),
        ),
    ),
    m.errors
      ? h.p.class("danger").attr("role", "alert").children(m.errors)
      : "",
    content(),
    h.footer.children(
      icon("lock"),
      m.errors
        ? "Not saved"
        : m.saved < b.revision
          ? "Saving…"
          : "On-device English checks · Saved in this browser",
    ),
  );
}
function run(book: Book) {
  const App = Html.component({
    name: "Reword",
    model: Model,
    message: Msg,
  }).make({
    init: () => initial(book, Date.now()),
    update: ($, msg) => {
      const m = reduce($.model, msg);
      if (m.book !== $.model.book) {
        const book = { ...m.book, revision: m.book.revision + 1 };
        return $.set({ ...m, book }).run(Save.make({ book }));
      }
      if (m.page === "Checking" && $.model.page !== "Checking")
        return $.set(m).run(
          Check.make({ text: m.book.profiles[m.book.active].draft }),
        );
      return m;
    },
    view,
  });
  return Layer.launch(
    BrowserHost.mount(App, {}, document.getElementById("app")!),
  );
}
Effect.runFork(
  openBook.pipe(
    Effect.flatMap(run),
    Effect.catchCause((cause) =>
      Effect.sync(() => {
        console.error(cause);
        document.getElementById("app")!.textContent =
          "Unable to open Reword. Allow browser storage and reload.";
      }),
    ),
  ),
);
