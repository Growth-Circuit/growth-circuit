---
title: "How we write the weekly NYC marketing events newsletter"
description: "Every week about 560 marketers get our short list of NYC marketing events. Here's how we crawl roughly 900 listings, run them through our Jev classifier, and turn them into 12 events worth going to."
publishDate: 2026-12-14
updatedDate: 2026-12-14
authors: [nick]
featured: true
category: Community ops
heroImage: /blog/how-our-weekly-newsletter-system-works/img/hero.png
heroImageAlt: "Title card reading How we write the weekly NYC marketing events newsletter, with 892 events in and 14 includes out"
tools: [grok-bot, jev, notion, loops, luma]
---

Every week Lucy and I send a short email with the NYC marketing events actually worth going to.

From the outside it looks super simple. A dozen links, a few short notes, hit send. In reality, 95% of the job is throwing stuff out.

Our Dec 14 issue started with **892 events**. The email we scheduled has **12**. Here's the exact system we use to write it every week, what we let a machine handle, and what I still read myself.

## Where we pull the events from

Almost every good marketing event in NYC lives on Luma, so we start there. Every Friday a script crawls **2,380 Luma calendars** (hosts, communities, brands, venues) and pulls everything upcoming. For Dec 14 that was 2,439 raw events. The week before, 3,339.

Then we layer in the stuff those calendars miss:

- The Luma NYC discover feed (57 events on Dec 14, 81 on Dec 7)
- Partiful's NYC explore page (135 and 152)
- A handful of hub calendars we watch closely: Luma NYC, GenAI NY, Girls in Growth, and our own Growth Circuit calendar
- Anything people send me directly or drop on my calendar

We filter down to NYC plus online events over the next five weeks (that's why every issue has a **Coming up** section) and de-dupe the list.

For Dec 14, that left **892 candidates**. Dec 7 was **1,190**. Nobody on earth should be opening 892 Luma tabs on a Sunday afternoon, least of all me.

![Funnel diagram from 892 events down to 859 skips, 19 for review and 14 includes](/blog/how-our-weekly-newsletter-system-works/img/jev-filter-funnel.png)

## Step one: dumb hard rules first

Before any AI touches the list, plain Python handles the obvious yeses and nos:

- Skip anything outside NYC (Jersey City, Hoboken, Stamford, etc.)
- Skip Climate Week and climate-first events
- Skip hard tech (robotics, quantum, Kubernetes, chips, biotech)
- Always include our own stuff (Growth Circuit, Marketing Engineer Meetup)
- Only show Good Friends Run Club for the next upcoming Friday
- Always include Ramp events

On Dec 14, those rules knocked out 25 events before a single model call: a Blind Dinner Date in Jersey City, an RL Meetup, a Climate Cafe in Brooklyn, a Kubernetes meetup.

Are these rules blunt? Yep. On Dec 14 the "climate" rule accidentally caught a founders coworking day, and the "infrastructure" rule caught a women's longevity event about care infrastructure. On Dec 7 the Ramp rule let in two Ramp events about raising capital and breaking into Ramp as a PM, which aren't really for marketers.

I don't mind. Dumb rules are super easy to debug, and stage two cleans up almost everything that slips through.

## Step two: Jev scores the judgment calls

Everything that survives stage one (867 events on Dec 14) goes to **Jev**, the classifier from TypeSafe.

For each event, Jev scores four things on a five-point scale:

- How relevant is the **host company** to marketers?
- How strong are the **speakers**?
- Is the **location** actually easy for someone in NYC?
- How much is this **built for marketers and GTM folks**?

It also flags stuff our readers don't want: crypto and finance networking, art/lifestyle parties, nightlife, generic coworking, pitchy sales training, and founder pitch nights.

Here's the part I like most: Jev only scores. Our code makes the actual include/skip call using plain thresholds I can read and tweak anytime:

- Composite score is 45% audience, 20% host, 20% location, 15% speakers
- Auto-include at 0.62+ as long as audience is at least 0.6
- Auto-skip below 0.5, or whenever the audience clearly isn't marketers
- Online events have a higher bar (there are way too many webinars)
- Anything close to the line with low confidence goes to a **review pile** for me

![Terminal style table of real classifier output showing include, review and skip decisions with reasons](/blog/how-our-weekly-newsletter-system-works/img/jev-classifier-output.png)

Those are real rows straight from our Dec 14 run. A few good ones:

- **Slack AMA: The Superpath Team** hit 0.824 and went straight in. Superpath is a host marketers actually know.
- **Clay in NYC: Mad Skills** went to review. Host score was 0.93, audience was 0.58 (just shy of the 0.6 floor), so it landed on my yes/no list.
- **Roar: Creator Growth Training** scored 0.732 overall and still got skipped because Jev tagged it as pitchy sales training (0.8).
- **New Year's Eve at Standard Biergarten** scored 0.206. No shock there.

Out of 892 events on Dec 14, we ended up with **14 includes, 19 for review, and 859 skips**. Roughly 1.6% in, 2.1% for me to eyeball, and 96% tossed. Eleven of the 14 includes were online, which makes sense for a quiet holiday week.

And it's cheap to run: 867 model calls, ~1.4M input tokens, ~180K output tokens.

## Why the review pile is the best part

Jev isn't always right, and I don't want it pretending to be.

When we first back-tested it on Dec 7 against 26 events I'd picked by hand, Jev agreed on 13, put 5 in review, and skipped 8. Some of those skips were totally fair (a happy hour, a gallery party). Some I overruled.

More importantly, it found **20 events I had missed completely**. A bunch of them made the final email: Desis Who Listen, a ChatGPT ads webinar, Tactical Growth, and The 2027 AI Playbook.

Same thing on Dec 14. Jev skipped the York Effect + All Things Advertising ugly sweater party as nightlife (0.73, just under the 0.75 override). That's a great ad industry crowd, so I put it back in.

The classifier never touches Loops or Notion. It just spits out a decisions file with a plain-English reason next to every event. I scan the includes, say yes or no on the review pile, and then we write the draft.

## How we write and stage the draft

We keep the format tight and consistent every week: **NYC Events This Week**, **Coming up**, one thing I read, sign off `Nick`. Date and time first, event name bolded and linked, then neighborhood (or online) and whether it's free, paid, or approval-only.

![Loops campaign editor showing the staged newsletter draft](/blog/how-our-weekly-newsletter-system-works/img/loops-draft.png)

Once the copy is written, we stage it in two places:

- A **Draft** campaign in **Loops** (subject: `NYC marketing events this week`, audience: all contacts)
- A row in our **Notion** newsletter tracker so we can see status at a glance

Hard rule: it always stays a Draft until I sign off. I read every line, make tweaks (like adding a quick blurb up top when we have news), and either hit send or schedule it. Nothing goes out to ~560 people without my eyes on it.

## What happens after we hit send

This used to be an annoying Monday chore list. Now it runs automatically after every issue goes out:

1. **Web archive.** We turn the email into a public page at `growthcircuit.club/newsletter` with the date in the title (way better to share than a raw email link).
2. **X thread.** We queue a thread of the week's events (including the Coming up ones) in Buffer. Dec 7 was 15 posts.
3. **Notion.** The issue row flips to Sent with the date and live archive link.
4. **Loops cleanup.** We drop `DRAFT` from the campaign name.
5. **Welcome email sync.** New subscribers get the latest issue in their welcome email, so we pause the Loops welcome workflow, swap in the new issue, verify it, and turn it back on.

![The live archive page for the Dec 7 issue on growthcircuit.club](/blog/how-our-weekly-newsletter-system-works/img/archive-page.png)

We sent the Dec 7 issue to 547 people, and we're up to ~560 subscribers now.

## What still needs me

Honestly, a lot. I still read every single line, sanity-check dates and links, make the calls on the review pile, and pick the best thing I read that week. Every week there's at least one obvious call a machine misses until a human looks at it.

And I'm totally fine with that. I'm not trying to remove myself from the newsletter. I just want to spend 15 minutes looking at 14 great events and a short yes/no list instead of drowning in 892 browser tabs.

## Steal it

We put the classifier up on GitHub at [Growth-Circuit/newsletter-events](https://github.com/Growth-Circuit/newsletter-events). The hard rules, the Jev rubric, the thresholds, and our weekly decision logs are all in there. Drop in your own TypeSafe API key as an environment variable (don't commit it!) and point it at your own city and audience.

If you spin this up for another city, hit reply on any issue and show me. Would love to see it :)

Nick
