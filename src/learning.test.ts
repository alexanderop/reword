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
