import { it, expect } from "vitest";
import { attempt, starter, learn, question, isDue } from "./learning";
import { LocalLinter } from "harper.js";
import { binaryInlined } from "harper.js/binaryInlined";
import { analyze } from "./check";
it("schedules five correct answers and shortens the interval on a miss", () => {
  const now = new Date(2026, 1, 1, 10).getTime();
  let card = starter()[1];
  for (let i = 0; i < 5; i++) card = attempt(card, question(card)[1], now);
  expect(card.score).toBe(5);
  expect(isDue(card, now)).toBe(false);
  expect(isDue(card, new Date(2026, 1, 2, 10).getTime())).toBe(true);
  card = attempt({ ...card, score: 0 }, "works", card.due);
  expect([card.score, card.level, card.misses]).toEqual([0, 0, 1]);
});
it("merges repeated patterns without losing partial progress", () => {
  const c = starter()[0];
  expect(learn([{ ...c, score: 2 }], [c, c])).toMatchObject([{ score: 2 }]);
});
it("checks real prose and locates corrections after emoji", async () => {
  const issues = await analyze(
    "🌻 I recieved your letter. It doesn’t works. Does he want tea?",
    new LocalLinter({ binary: binaryInlined }),
  );
  expect(issues.map((x) => x.to)).toEqual(["received", "doesn’t work"]);
  expect(issues[0].at).toBe(5);
});

import { review, replaceChoice } from "./choices";
it("protects personal vocabulary and avoids unsafe substitutions", () => {
  expect(
    review(
      "I run very fast. Make sure to leave. We use Good Idea.",
      [],
      ["Good"],
    ).choices,
  ).toHaveLength(0);
});
it("offers a voluntary vocabulary drill with two contexts and correct articles", () => {
  const text = "It was a very good day.";
  const { choices, issues } = review(text, [], []);
  expect(issues).toHaveLength(0);
  expect(replaceChoice(text, choices[0])).toBe("It was an excellent day.");
  const c = learn([], choices)[0];
  expect(question(c)[0]).toContain("museum");
  expect(question(attempt(c, "Excellent", 0))[0]).toBe("It was an ___ day");
});

import { lesson, library, difference } from "./spellings";
it("builds complete distinct spelling lessons and recoverable choices", () => {
  expect(new Set(library.map((x) => x.word)).size).toBe(120);
  for (const x of library) {
    const l = lesson(x.word, "");
    expect(l.pattern && l.trick && l.examples.length).toBeTruthy();
    expect(l.left + l.focus + l.right).toBe(x.word);
    expect(new Set(l.options).size).toBe(2);
    expect(l.options).toContain(l.focus);
  }
});
it("locates swapped, missing and extra letters including words outside the collection", () => {
  expect(difference("recieved", "received")).toEqual({
    start: 3,
    wrong: "ie",
    correct: "ei",
  });
  expect(difference("leter", "letter").correct).toBe("t");
  expect(difference("letterr", "letter").wrong).toBe("r");
  expect(lesson("letter", "leter").focus).toBe("t");
});
