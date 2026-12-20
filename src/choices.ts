import type { Issue } from "./learning";

// Match phrases with a clear meaning. Each example doubles as a recall prompt.
const entries: [string, string, string, string][] = [
  [
    "very good",
    "excellent",
    "Use this for unusually high quality.",
    "The museum has an ___ collection.",
  ],
  [
    "very bad",
    "terrible",
    "A strong, informal way to express disapproval.",
    "The service was ___.",
  ],
  [
    "very important",
    "crucial",
    "Use this when the outcome depends on it.",
    "Clean water is ___ for survival.",
  ],
  [
    "very interesting",
    "fascinating",
    "Use this for something that holds your attention.",
    "The story behind the discovery was ___.",
  ],
  [
    "very tired",
    "exhausted",
    "Stronger than tired. You have almost no energy left.",
    "By the end of the hike we were ___.",
  ],
  [
    "very happy",
    "delighted",
    "Expresses particular pleasure about something.",
    "We were ___ to hear the news.",
  ],
  [
    "very sad",
    "heartbroken",
    "Use this for deep sadness after a loss.",
    "She was ___ when her dog died.",
  ],
  [
    "very angry",
    "furious",
    "Expresses intense anger.",
    "He was ___ about the delay.",
  ],
  [
    "very surprised",
    "astonished",
    "Use this for an unexpected event that amazes you.",
    "They were ___ by the result.",
  ],
  [
    "very scared",
    "terrified",
    "Use this for intense fear.",
    "I was ___ of the storm.",
  ],
  [
    "very hungry",
    "ravenous",
    "Describes intense hunger.",
    "After the race I was ___.",
  ],
  [
    "very busy",
    "swamped",
    "Informal. Use it when you have more work than you can handle.",
    "We are ___ with requests.",
  ],
  [
    "very easy",
    "effortless",
    "Use this for something that takes almost no effort.",
    "The dancer made the jump look ___.",
  ],
  [
    "very hard",
    "challenging",
    "Use this for a difficult task, rather than a solid surface.",
    "The final puzzle was ___.",
  ],
  [
    "very difficult",
    "demanding",
    "Use this when something requires sustained effort.",
    "Training for a marathon is ___.",
  ],
  [
    "very big",
    "enormous",
    "Emphasizes exceptional size or scale.",
    "The building has an ___ courtyard.",
  ],
  [
    "very small",
    "tiny",
    "Emphasizes how little space something takes up.",
    "We found a ___ key.",
  ],
  [
    "very cold",
    "freezing",
    "An informal way to describe intense cold.",
    "It was ___ outside.",
  ],
  [
    "very hot",
    "scorching",
    "Use this for extreme heat, especially the weather.",
    "We walked home in the ___ sun.",
  ],
  [
    "very fast",
    "rapid",
    "Use this before a noun to describe quick change or movement.",
    "The city experienced ___ growth.",
  ],
  [
    "very slow",
    "sluggish",
    "Suggests a frustrating lack of speed or energy.",
    "The app felt ___ on older phones.",
  ],
  [
    "very clear",
    "unambiguous",
    "Use this when only one interpretation is possible.",
    "The instructions were ___.",
  ],
  [
    "very useful",
    "invaluable",
    "Use this for something you would struggle to do without.",
    "Her advice was ___ during the move.",
  ],
  [
    "very beautiful",
    "stunning",
    "Describes something impressive enough to make you stop and look.",
    "The view was ___.",
  ],
  [
    "very expensive",
    "costly",
    "Highlights a high price or a serious consequence.",
    "It was a ___ mistake.",
  ],
  [
    "very careful",
    "meticulous",
    "Describes close attention to every detail.",
    "He kept ___ records.",
  ],
  [
    "very clever",
    "ingenious",
    "Use this for an inventive idea or solution.",
    "It was an ___ solution.",
  ],
  [
    "very quiet",
    "silent",
    "Use this only when there is no sound at all.",
    "The room fell ___.",
  ],
  [
    "very funny",
    "hilarious",
    "Describes something that makes you laugh a lot.",
    "Her impression was ___.",
  ],
  [
    "very different",
    "distinct",
    "Emphasizes a clear difference between things.",
    "The two teams have ___ goals.",
  ],
  [
    "big problem",
    "major problem",
    "Emphasizes the seriousness of a problem.",
    "Flooding is a ___ in the valley.",
  ],
  [
    "big difference",
    "substantial difference",
    "More formal. Emphasizes the size of a change.",
    "The upgrade made a ___.",
  ],
  [
    "good idea",
    "promising idea",
    "Suggests potential, even if the outcome is uncertain.",
    "The proposal sounds like a ___.",
  ],
  [
    "good example",
    "clear example",
    "Emphasizes how easily the example illustrates a point.",
    "This chart is a ___ of seasonal demand.",
  ],
  [
    "bad weather",
    "severe weather",
    "Use this for dangerous or unusually harsh conditions.",
    "The airport closed due to ___.",
  ],
  [
    "a lot of time",
    "considerable time",
    "A more formal way to describe a large time investment.",
    "We spent ___ on the design.",
  ],
  [
    "make better",
    "improve",
    "Use this direct verb when raising the quality of something.",
    "Practice can ___ your writing.",
  ],
  [
    "make sure",
    "ensure",
    "A more formal choice before a clause.",
    "Please ___ that the door is locked.",
  ],
  [
    "look into",
    "investigate",
    "Use this when examining a problem systematically.",
    "We will ___ the cause of the outage.",
  ],
  [
    "find out",
    "discover",
    "Use this when learning something previously unknown.",
    "We hope to ___ what happened.",
  ],
  [
    "get rid of",
    "remove",
    "A concise choice for taking something away.",
    "Please ___ the duplicate entry.",
  ],
  [
    "come up with",
    "devise",
    "Use this for creating a plan through careful thought.",
    "We need to ___ a safer route.",
  ],
  [
    "helpful feedback",
    "constructive feedback",
    "Suggests specific advice that helps someone improve.",
    "My editor gave me ___.",
  ],
  [
    "fix the problem",
    "resolve the issue",
    "A more formal choice for a work update.",
    "We hope to ___ before noon.",
  ],
  [
    "because of this",
    "as a result",
    "Signals a consequence, often at the start of a sentence.",
    "The train was late. ___, I missed lunch.",
  ],
];
const bank = new Map(entries.map((entry) => [entry[0], entry]));
const pattern = new RegExp(
  "\\b(?:" + entries.map(([phrase]) => phrase).join("|") + ")\\b",
  "gi",
);
const optional = /^(enhancement|style|word choice|wordchoice|readability)$/i;
export function review(
  text: string,
  found: readonly Issue[],
  words: readonly string[],
) {
  const issues = found.filter((x) => !optional.test(x.kind));
  const choices: Issue[] = [];
  const protectedWords = new Set(words.map((w) => w.toLowerCase()));
  function offer(x: Issue) {
    const overlaps = (y: Issue) =>
      y.at < x.at + x.from.length && x.at < y.at + y.from.length;
    if (
      issues.some(overlaps) ||
      choices.some(overlaps) ||
      x.from
        .toLowerCase()
        .split(/\s+/)
        .some((w) => protectedWords.has(w))
    )
      return;
    choices.push({
      ...x,
      kind: "Vocabulary",
      rule: "word:" + x.to.toLowerCase(),
    });
  }
  for (const match of text.matchAll(pattern)) {
    const from = match[0],
      at = match.index;
    if (from === from.toUpperCase()) continue;
    const [, to, why] = bank.get(from.toLowerCase())!;
    if (
      to === "rapid" &&
      !/^\s+(growth|progress|increase|change|development|expansion|decline|response|pace|recovery)\b/i.test(
        text.slice(at + from.length),
      )
    )
      continue;
    if (to === "ensure" && /^\s+to\b/i.test(text.slice(at + from.length)))
      continue;
    const context =
      text
        .slice(0, at)
        .split(/[.!?\n]/)
        .pop()!
        .slice(-80) +
      "___" +
      text
        .slice(at + from.length)
        .split(/[.!?\n]/)[0]
        .slice(0, 80);
    offer({
      from,
      at,
      to:
        from[0] === from[0].toUpperCase()
          ? to[0].toUpperCase() + to.slice(1)
          : to,
      why,
      context: adjustArticle(context.trim(), to),
      kind: "",
      rule: "",
    });
  }
  for (const suggestion of found)
    if (optional.test(suggestion.kind)) offer(suggestion);
  return { issues, choices: choices.sort((a, b) => a.at - b.at) };
}
export function example(x: Issue) {
  const entry = bank.get(x.from.toLowerCase());
  return entry?.[1] === x.to.toLowerCase() ? entry[3] : undefined;
}
function adjustArticle(context: string, to: string) {
  return /^[aeiou]/i.test(to)
    ? context.replace(/\b([Aa]) (?=___|$)/, "$1n ")
    : context;
}
export function replaceChoice(text: string, x: Issue) {
  const prefix = text.slice(0, x.at);
  // Only adjust the article for curated replacements with a known vowel sound.
  const start = example(x) ? adjustArticle(prefix, x.to) : prefix;
  return start + x.to + text.slice(x.at + x.from.length);
}
