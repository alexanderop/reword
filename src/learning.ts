import { example } from "./choices";
import { Schema as S } from "effect";

export const prompts = [
  [
    "What did you ship this week?",
    "Write a short update for a teammate who was away.",
  ],
  ["What surprised you today?", "Describe a moment that changed your plans."],
  ["What would you teach a friend?", "Explain a skill in three simple steps."],
  ["How was your weekend?", "Tell a friend what you did and what you enjoyed."],
  [
    "What should your team try next?",
    "Suggest a small improvement and explain why it matters.",
  ],
  [
    "Where would you go for a month?",
    "Describe your ideal trip and who would come along.",
  ],
  ["What are you reading?", "Recommend a book or article to a friend."],
  [
    "What went wrong?",
    "Explain a problem you solved and how you found the cause.",
  ],
  [
    "What would you change about your city?",
    "Make a case for one change in your neighbourhood.",
  ],
  [
    "What have you learned recently?",
    "Describe what you used to think and what changed.",
  ],
  ["Free writing", "Write about anything, or paste your own text."],
];
export const sample =
  "Yesterday I recieved helpful feedback on the new dashboard. My teammate wants to test it again because the search still doesn’t works on mobile. We’ll ship the fix tomorrow.";
export const Issue = S.Struct({
  at: S.Number,
  from: S.String,
  to: S.String,
  kind: S.String,
  why: S.String,
  context: S.String,
  rule: S.String,
});
export interface Issue extends S.Schema.Type<typeof Issue> {}
export const Card = S.Struct({
  ...Issue.fields,
  score: S.Number,
  level: S.Number,
  due: S.Number,
  misses: S.Number,
});
export interface Card extends S.Schema.Type<typeof Card> {}
export const Profile = S.Struct({
  name: S.String,
  notes: S.optionalKey(S.Array(S.Struct({ word: S.String, text: S.String }))),
  vocabulary: S.optionalKey(S.Array(S.String)),
  draft: S.String,
  prompt: S.Number,
  day: S.String,
  cards: S.Array(Card),
  completed: S.Number,
});
export interface Profile extends S.Schema.Type<typeof Profile> {}
export const Book = S.Struct({
  active: S.Number,
  profiles: S.Array(Profile),
  revision: S.Number,
});
export interface Book extends S.Schema.Type<typeof Book> {}

export const day = (now: number) => new Date(now).toDateString();
export function profile(name: string, now: number): Profile {
  return {
    name,
    draft: "",
    prompt: new Date(now).getDay(),
    day: day(now),
    cards: [],
    completed: 0,
  };
}
export const normalize = (s: string) =>
  s.trim().replaceAll("’", "'").replace(/\s+/g, " ");
export const key = (i: Issue) =>
  i.rule || JSON.stringify([i.kind, normalize(i.from), normalize(i.to)]);
export function learn(cards: readonly Card[], items: readonly Issue[]) {
  const map = new Map(cards.map((c) => [key(c), c]));
  for (const i of items) {
    const old = map.get(key(i));
    map.set(key(i), {
      ...i,
      score: old?.score === 5 ? 0 : (old?.score ?? 0),
      level: 0,
      due: 0,
      misses: old?.misses ?? 0,
    });
  }
  return [...map.values()];
}
export function attempt(c: Card, answer: string, now: number): Card {
  const compare = c.kind === "Vocabulary" ? wordKey : normalize;
  if (compare(answer) !== compare(question(c)[1]))
    return { ...c, misses: c.misses + 1, level: 0 };
  if (c.score < 4) return { ...c, score: c.score + 1 };
  const next = new Date(now);
  next.setDate(next.getDate() + [1, 3, 7, 14, 30][Math.min(4, c.level)]);
  return { ...c, score: 5, level: c.level + 1, due: next.getTime() };
}
const verbs = [
  ["Search doesn’t ___ on mobile. (work)", "work"],
  ["He doesn’t ___ coffee. (drink)", "drink"],
  ["This button doesn’t ___ the menu. (open)", "open"],
  ["She doesn’t ___ on Fridays. (work)", "work"],
  ["It doesn’t ___ much. (cost)", "cost"],
];
const third = [
  ["He ___ tea. (want)", "wants"],
  ["She ___ help. (need)", "needs"],
  ["It ___ great. (look)", "looks"],
  ["He ___ fast. (run)", "runs"],
  ["She ___ coffee. (want)", "wants"],
];
export function question(c: Card) {
  const n = c.score % 5;
  if (c.kind === "Vocabulary")
    return [n % 2 === 0 ? (example(c) ?? c.context) : c.context, c.to];
  if (c.rule === "base") return verbs[n];
  if (c.rule === "third") return third[n];
  if (c.to === "received")
    return [
      [
        "We ___ your order.",
        "Have you ___ my email?",
        "I ___ a call at noon.",
        "She ___ the package.",
        "They ___ our feedback.",
      ][n],
      c.to,
    ];
  return [c.context, c.to];
}
export const label = (c: Issue) =>
  c.rule === "base"
    ? "Verbs after “doesn’t”"
    : c.rule === "third"
      ? "Third-person verbs"
      : c.to;
export const isDue = (c: Card, now: number) => c.score < 5 || c.due <= now;
export const starter = (): Card[] =>
  learn(
    [],
    [
      {
        at: 0,
        from: "recieved",
        to: "received",
        kind: "Spelling",
        why: "After c, write ei in received.",
        rule: "",
        context: "I ___ a message.",
      },
      {
        at: 0,
        from: "doesn’t works",
        to: "doesn’t work",
        kind: "Grammar",
        why: "Use the base verb after doesn’t.",
        rule: "base",
        context: "Search ___ on mobile.",
      },
    ],
  );

export const wordKey = (word: string) =>
  normalize(word).normalize("NFC").toLowerCase();
export const validWord = (word: string) =>
  word.length <= 80 && /\p{L}/u.test(word) && !/\s/u.test(word);
export const canSave = (issue: Issue) =>
  /^(spelling|typo|capitalization)$/i.test(issue.kind) && validWord(issue.from);
export function withoutKnownWords<T extends Issue>(
  items: readonly T[],
  words: readonly string[],
) {
  const known = new Set(words.map(wordKey));
  return items.filter(
    (item) => !canSave(item) || !known.has(wordKey(item.from)),
  );
}
