import { isSpelling, lesson, memoryWords } from "./spellings";
import { Effect, Schema as S } from "effect";
import { Command, UiSchema } from "effect/ui";
import { Dexie } from "dexie";
import {
  wordKey,
  validWord,
  withoutKnownWords,
  Book,
  Issue,
  profile,
  day,
  attempt,
  key,
  learn,
  isDue,
  starter,
  sample,
  type Profile,
} from "./learning";
import { review, replaceChoice } from "./choices";
import { analyze } from "./check";

const db = new Dexie("reword-notebooks");
db.version(1).stores({ books: "id" });
const table = db.table<{ id: string; book: Book }, string>("books");
export const openBook = Effect.gen(function* () {
  const row = yield* Effect.tryPromise(() => table.get("local"));
  if (row) return yield* S.decodeUnknownEffect(Book)(row.book);
  return { revision: 0, active: 0, profiles: [profile("Guest", Date.now())] };
});
export const Model = S.Struct({
  stage: S.Number,
  lastTry: S.String,
  search: S.String,
  selected: S.String,
  note: S.String,
  saved: S.Number,
  book: Book,
  page: S.String,
  answer: S.String,
  name: S.String,
  word: S.String,
  errors: S.String,
  feedback: S.String,
  choices: S.Array(Issue),
  issues: S.Array(Issue),
  skips: S.Array(S.Number),
  queue: S.Array(S.String),
  now: S.Number,
});
export interface Model extends S.Schema.Type<typeof Model> {}
export function initial(book: Book, now: number): Model {
  return {
    stage: 0,
    lastTry: "",
    search: "",
    selected: "",
    note: "",
    saved: book.revision,
    book,
    page: "Write",
    answer: "",
    name: "",
    word: "",
    errors: "",
    feedback: "",
    choices: [],
    issues: [],
    skips: [],
    queue: [],
    now,
  };
}
export const Msg = UiSchema.TaggedEnum({
  Go: { action: S.String, index: S.Number, now: S.Number },
  Field: { field: S.String, value: S.String },
  Checked: { issues: S.Array(Issue) },
  Failed: {},
  StorageError: {},
  Saved: { revision: S.Number },
});
export type Message = typeof Msg.Type;
export const Check = Command.make(
  "Check",
  { args: { text: S.String } },
  ({ text }) =>
    Effect.tryPromise(() => analyze(text)).pipe(
      Effect.match({
        onSuccess: (issues) => Msg.Checked({ issues }),
        onFailure: () => Msg.Failed(),
      }),
    ),
);
export const Save = Command.make("Save", { args: { book: Book } }, ({ book }) =>
  Effect.tryPromise(() =>
    db.transaction("rw", table, async () => {
      const last = await table.get("local");
      if ((last?.book.revision ?? 0) !== book.revision - 1)
        throw Error("Stale notebook");
      await table.put({ id: "local", book });
    }),
  ).pipe(
    Effect.match({
      onSuccess: () => Msg.Saved({ revision: book.revision }),
      onFailure: () => Msg.StorageError(),
    }),
  ),
);
export function reduce(m: Model, msg: Message): Model {
  const b = m.book,
    p = b.profiles[b.active];
  function change(patch: Partial<Profile>, extra: Partial<Model> = {}): Model {
    return {
      ...m,
      ...extra,
      book: {
        ...b,
        profiles: b.profiles.map((v, i) =>
          i === b.active ? { ...p, ...patch } : v,
        ),
      },
    };
  }
  switch (msg._tag) {
    case "Saved":
      return { ...m, saved: Math.max(m.saved, msg.revision) };
    case "StorageError":
      return {
        ...m,
        errors:
          "Changes could not be saved. Copy your draft and reload. Check browser storage and close other Reword tabs.",
      };
    case "Failed":
      return {
        ...m,
        page: "Write",
        feedback: "Could not load the checker. Connect once and reload.",
      };
    case "Checked":
      return {
        ...m,
        page: "Review",
        ...review(
          p.draft,
          withoutKnownWords(msg.issues, p.vocabulary ?? []),
          p.vocabulary ?? [],
        ),
        skips: [],
        feedback: "",
      };
    case "Field":
      if (msg.field === "note") return { ...m, note: msg.value, feedback: "" };
      if (msg.field === "search") return { ...m, search: msg.value };

      if (msg.field === "word") return { ...m, word: msg.value, feedback: "" };
      return msg.field === "draft"
        ? change({ draft: msg.value }, { feedback: "" })
        : msg.field === "answer"
          ? { ...m, answer: msg.value }
          : { ...m, name: msg.value, feedback: "" };
  }
  const submitted = m.answer;
  const { action: a, index: i, now } = msg;
  m = { ...m, now, feedback: "", answer: "" };
  function select(profiles: readonly Profile[], active: number) {
    return { ...initial({ ...b, profiles, active }, now), errors: m.errors };
  }
  function start(cards: Profile["cards"], queue: readonly string[]) {
    return change(
      {
        cards: cards.map((c) =>
          queue.includes(key(c)) ? { ...c, score: c.score % 5 } : c,
        ),
      },
      { page: "Drill", queue, stage: 0, lastTry: "" },
    );
  }
  const words = p.vocabulary ?? [];
  const current = p.cards.find((c) => key(c) === m.queue[0]);
  switch (a) {
    case "backToBook":
      return { ...m, page: "Memory" };
    case "Memory":
      return { ...m, page: "Memory", search: "" };
    case "openLesson": {
      const selected = memoryWords(p.cards, p.notes ?? [])[i];
      const note =
        p.notes?.find((n) => wordKey(n.word) === wordKey(selected))?.text ?? "";
      return { ...m, selected, note, page: "Lesson" };
    }
    case "saveNote": {
      const notes = (p.notes ?? []).filter(
        (n) => wordKey(n.word) !== wordKey(m.selected),
      );
      const text = m.note.trim();
      if (text) notes.push({ word: m.selected, text });
      return change(
        { notes },
        {
          note: text,
          feedback: text ? "Memory trick saved." : "Personal trick removed.",
        },
      );
    }
    case "cover":
      return { ...m, feedback: "Now type the whole word from memory." };
    case "choose": {
      if (!current || m.stage !== 5) return m;
      const info = lesson(current.to, m.lastTry || current.from);
      return {
        ...m,
        feedback:
          info.options[i] === info.focus
            ? "Now type the whole word from memory."
            : "wrongChoice",
      };
    }
    case "learnChoice": {
      const choice = m.choices[i];
      if (p.cards.some((c) => key(c) === key(choice))) return m;
      return change(
        { cards: learn(p.cards, [choice]) },
        { feedback: "Saved “" + choice.to + "” for practice." },
      );
    }
    case "useChoice": {
      const choice = m.choices[i];
      const draft = replaceChoice(p.draft, choice);
      const delta = draft.length - p.draft.length;
      const shift = (x: Issue) =>
        x.at > choice.at ? { ...x, at: x.at + delta } : x;
      return change(
        { draft },
        {
          issues: m.issues.map(shift),
          choices: m.choices.filter((_, j) => j !== i).map(shift),
          feedback: "Replaced “" + choice.from + "” with “" + choice.to + "”.",
        },
      );
    }
    case "remember":
    case "addWord": {
      const word = a === "remember" ? m.issues[i].from : m.word.trim();
      if (!validWord(word))
        return {
          ...m,
          feedback: "Enter a single word containing at least one letter.",
        };
      if (words.some((x) => wordKey(x) === wordKey(word)))
        return { ...m, feedback: "That word is already in your vocabulary." };
      const vocabulary = [...words, word].sort((a, b) =>
        a.localeCompare(b, "en"),
      );
      const issues = withoutKnownWords(m.issues, vocabulary);
      const skipped = new Set(m.skips.map((j) => m.issues[j]));
      return change(
        { vocabulary, cards: withoutKnownWords(p.cards, vocabulary) },
        {
          issues,
          skips: issues.flatMap((x, j) => (skipped.has(x) ? [j] : [])),
          word: "",
          feedback: "Added “" + word + "” to your vocabulary.",
        },
      );
    }
    case "removeWord":
      return change(
        { vocabulary: words.filter((_, j) => j !== i) },
        { feedback: "Removed “" + words[i] + "”. It will be checked again." },
      );

    case "switch":
      return select(b.profiles, i);
    case "create": {
      const name = m.name.trim();
      if (
        !name ||
        b.profiles.some((x) => x.name.toLowerCase() === name.toLowerCase())
      )
        return { ...m, feedback: "Choose a unique profile name." };
      return select([...b.profiles, profile(name, now)], b.profiles.length);
    }
    case "delete":
      return select(
        b.profiles.length === 1
          ? [profile("Guest", now)]
          : b.profiles.filter((_, j) => j !== b.active),
        0,
      );
    case "prompt":
      return change({ prompt: i, day: day(now) });
    case "sample":
      return change({ draft: sample, prompt: 0, day: day(now) });
    case "clear":
      return change({ draft: "" });
    case "check":
      return p.draft.trim()
        ? { ...m, page: "Checking" }
        : { ...m, feedback: "Write a sentence or try the sample first." };
    case "skip":
      return {
        ...m,
        skips: m.skips.includes(i)
          ? m.skips.filter((x) => x !== i)
          : [...m.skips, i],
      };
    case "apply":
    case "practice": {
      const items = m.issues.filter((_, j) => !m.skips.includes(j));
      const cards = learn(p.cards, items);
      if (a === "practice") return start(cards, [...new Set(items.map(key))]);
      let draft = p.draft;
      for (const x of items.reverse())
        draft = draft.slice(0, x.at) + x.to + draft.slice(x.at + x.from.length);
      return change(
        { cards, draft },
        {
          page: "Write",
          feedback: "Draft updated. Corrections saved for practice.",
        },
      );
    }
    case "starter": {
      const cards = withoutKnownWords(starter(), words);
      return start(cards, cards.map(key));
    }
    case "one":
      return start(p.cards, [key(p.cards[i])]);
    case "all":
      return start(p.cards, p.cards.filter((c) => isDue(c, now)).map(key));
    case "hint":
      return {
        ...m,
        stage:
          current && isSpelling(current)
            ? Math.min(5, Math.max(2, m.stage + 1))
            : 0,
        answer: submitted,
        feedback: "hint",
      };
    case "answer": {
      const c = p.cards.find((c) => key(c) === m.queue[0])!;
      if (!submitted.trim()) return { ...m, feedback: "Enter your answer." };
      const updated = attempt(c, submitted, now),
        done = updated.score === 5;
      return change(
        {
          cards: p.cards.map((x) => (x === c ? updated : x)),
          completed: p.completed + Number(done),
        },
        {
          stage:
            updated.score === c.score && isSpelling(c)
              ? Math.min(m.stage + 1, 5)
              : 0,
          lastTry: updated.score === c.score ? submitted.trim() : "",
          page: done ? "Done" : "Drill",
          feedback: updated.score === c.score ? "retry" : "Correct!",
        },
      );
    }
    case "next":
      return { ...m, page: "Drill", queue: m.queue.slice(1) };
    default:
      return { ...m, page: a };
  }
}
