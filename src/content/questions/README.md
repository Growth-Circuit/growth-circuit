# Question pages

Each `.yaml` file here becomes one page at `/q/<filename>`, plus a plain text copy at `/q/<filename>.md`.

- **Filename:** two to five words, lowercase, hyphenated. It is the permanent URL, so never rename it. Reword `question` instead.
- **Question:** write it the way someone would type it into a search box.
- **Answer:** lead with the answer and put a number next to the claim. It has to make sense without the rest of the page.
- **First-hand experience:** every page needs at least one `member` entry with `firsthand: true`. The build fails without one.
- **Entries:** only real words from real people, with a link to where they said it. Get the person's approval before posting anything from WhatsApp.
- **Order:** newest entry first.
- **News:** add it only when it supports, challenges or changes the answer, and say why in `why`.
- **Updates:** change `updatedDate` only when the page's content changed, and add a matching line at the top of `history`. The build checks that they agree.
- **Research:** `research.lookingFor` tells Grok Bot what to find, and changing it sends a new request. `research.topicMeans` says what counts as the topic, for Jev's grading. `research.autoPublish` lets good sources go live without review. Sources from the inbox show up on the page without being added here.
- **Builds:** set `builders` to a heading to get a section for things people made.
