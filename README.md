# Reword

[Open Reword](https://alexanderop.github.io/reword/)

A dark, installable English writing trainer built with Effect UI. Write a draft, check it on your device, skip unwanted suggestions and practice your own corrections. Start with **Try sample** or select **Create profile** to keep a separate notebook.

## How practice works

Five correct answers schedule another review in 1, 3, 7, 14 and then 30 days. A miss resets the interval. Some grammar patterns use five different sentences. Other drills use the original context and the selected correction. The checker uses Harper (American English) plus a small set of extra rules. Review its first suggestion before accepting it. It can miss mistakes or flag valid writing.

## Spelling help

Try **Start drills** with a fresh profile. After consecutive misses, the spelling coach highlights the difference, shows a pattern, suggests a memory trick, splits the word into chunks and offers a missing-letter exercise. **Show hint** also lets you ask for help. Only a complete typed answer advances the score. A correct answer resets the hints.

Open **Profile → Memory Book** for 120 offline lessons and words from your own spelling drills. Save your own reminder to replace a lesson’s mnemonic during practice. Words outside the collection get a letter-based fallback. Adaptive hints apply to single English words in spelling and typo drills.

## Word choice

Check the sample or try “It was a very good idea.” Optional alternatives appear separately from corrections. **Use** changes one occurrence in your draft. **Save for practice** adds a vocabulary drill without editing your writing. Curated alternatives include a usage note and an example, and the drill alternates between that example and your own sentence. The local phrase list and Harper suggestions have limited context, so check that the new word fits your intended meaning.

## Personal vocabulary

Choose **Add to vocabulary** beside a spelling suggestion or open **Profile → My vocabulary** to add and remove individual words. Matching ignores case. Saved words stop triggering spelling, typo and capitalization suggestions and matching drills are removed. Grammar checks remain active. Remove a word to check it again in future drafts.

## Storage

Dexie stores the current draft, correction excerpts, review dates and progress in IndexedDB. Profiles are local labels, without authentication, encryption or sync. They share the browser's site storage. Other users of the same browser profile and scripts on the same origin can access it. Clearing site data removes notebooks. Open one editing tab at a time. No analytics, account server or external writing API.

After the initial download (including the roughly 20 MB Harper WebAssembly file), the service worker caches the app for offline use. Use the browser's install option to open it in a desktop window.

## Development

Use Node 26 and pnpm 12. Run `pnpm install --frozen-lockfile`, then `pnpm dev`. Run `pnpm test` and `pnpm build` for the logic tests and production build. With Playwright Chromium installed, run `pnpm exec vite preview --port 4391` and `pnpm e2e` in another terminal. Set REWORD_URL to exercise a deployed build in an isolated browser context.

Pushes to main run the Pages workflow. The app runs under a relative base path.
