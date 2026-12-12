---
title: "How we write the weekly NYC marketing events newsletter"
description: "Every week about 560 marketers get our short list of NYC marketing events. Here's how we pull roughly 900 listings, score them with Jev, and narrow them down to 12."
publishDate: 2026-12-14
updatedDate: 2026-12-14
authors: [nick]
featured: true
category: Community ops
heroImage: /blog/how-our-weekly-newsletter-system-works/img/hero.png
heroImageAlt: "Title card reading How we write the weekly NYC marketing events newsletter, with 892 events in and 14 includes out"
tools: [grok-bot, jev, notion, loops, luma]
---

Every week Lucy and I send a short email to around 560 marketers with the NYC events worth going to. The email itself is only a dozen links and a few quick notes, so almost all of the work is filtering. For our Dec 14 issue we started with 892 listings and scheduled 12.

Here's how we put it together each week, what we let code handle, and what I still review myself.

![End-to-end flow of the weekly Growth Circuit newsletter pipeline from Luma crawl and Jev scoring to Loops send and post-send automation](/blog/how-our-weekly-newsletter-system-works/img/newsletter-flow-diagram.png)

## Where the events come from

Most good marketing events in NYC end up on Luma, so that's where we start. Every Friday a script crawls 2,380 Luma calendars (hosts, communities, brands, and venues) and grabs everything upcoming. For Dec 14 that came to 2,439 raw listings, compared to 3,339 the week before.

To catch what those calendars miss, we pull in a few more sources:

- The Luma NYC discover feed (57 events on Dec 14, 81 on Dec 7)
- Partiful's NYC explore page (135 and 152)
- A few hub calendars we watch closely: Luma NYC, GenAI NY, Girls in Growth, and our own Growth Circuit calendar
- Anything people send me directly or put on my calendar

From there we filter down to NYC and online events happening over the next five weeks (which feeds the "Coming up" section of the email) and dedupe the list. On Dec 14 that left 892 candidates, and on Dec 7 it was 1,190. Opening 892 Luma tabs on a Sunday afternoon isn't happening, so we filter them in two passes.

![Funnel diagram from 892 events down to 859 skips, 19 for review and 14 includes](/blog/how-our-weekly-newsletter-system-works/img/jev-filter-funnel.png)

## First pass: simple Python rules

Before any model sees the list, a plain Python script handles the obvious calls:

- Skip anything outside NYC (Jersey City, Hoboken, Stamford, etc.)
- Skip Climate Week and climate-focused events
- Skip hard tech like robotics, quantum, Kubernetes, chips, and biotech
- Always include our own events (Growth Circuit, Marketing Engineer Meetup)
- Only include Good Friends Run Club for the upcoming Friday
- Always include Ramp events

On Dec 14 those rules cut 25 events right away, including a Blind Dinner Date in Jersey City, an RL Meetup, a Climate Cafe in Brooklyn, and a Kubernetes meetup.

The rules are pretty blunt, so they occasionally misfire. On Dec 14 the "climate" rule caught a founders coworking day, and the "infrastructure" rule caught a women's longevity event about care infrastructure. The week before, the Ramp rule let through two Ramp events about raising capital and breaking into Ramp as a PM, which aren't really for marketers. That's fine with me because keyword rules are easy to debug, and the next pass catches almost everything that slips through.

## Second pass: scoring with Jev

Everything that gets past the first pass (867 events on Dec 14) goes to Jev, TypeSafe's classifier.

Jev scores each event on a 5-point scale across four questions:

- How relevant is the host company to marketers?
- How strong are the speakers?
- Is the location convenient for someone in NYC?
- How much is this actually built for marketers and GTM folks?

It also flags things our readers generally don't want: crypto and finance networking, art or lifestyle parties, nightlife, generic coworking, pitchy sales training, and founder pitch nights.

Jev only outputs scores. Our own code makes the include or skip call using thresholds I can easily read and adjust:

- The composite score is 45% audience, 20% host, 20% location, and 15% speakers
- Auto-include at 0.62 or higher, as long as the audience score is at least 0.6
- Auto-skip below 0.5, or whenever the audience clearly isn't marketers
- Higher bar for online events, since there are way too many webinars
- Anything borderline with low confidence goes into a review pile for me

![Terminal style table of real classifier output showing include, review and skip decisions with reasons](/blog/how-our-weekly-newsletter-system-works/img/jev-classifier-output.png)

Those rows are straight from the Dec 14 run. A few examples of how it plays out:

- **Slack AMA: The Superpath Team** scored 0.824 and went straight in. Superpath is a host marketers actually know.
- **Clay in NYC: Mad Skills** went to the review pile. The host score was 0.93, but audience came in at 0.58 (just under the 0.6 floor), so it landed on my list to check.
- **Roar: Creator Growth Training** scored 0.732 overall and still got skipped because Jev flagged it as pitchy sales training (0.8).
- **New Year's Eve at Standard Biergarten** scored 0.206 and got tossed.

Out of 892 events on Dec 14, we ended up with 14 includes, 19 for review, and 859 skips (about 96% cut). Eleven of the 14 includes were online, which tracks for a slow holiday week. The whole run took 867 model calls, roughly 1.4M input tokens and 180K output tokens, so it's cheap to run.

## The review pile

The classifier gets things wrong sometimes, which is fine as long as I can see why.

When we back-tested Jev on Dec 7 against 26 events I had picked myself, it agreed on 13, put 5 in review, and skipped 8. A few of those skips made sense (a happy hour and a gallery party), and a few I overruled. The bigger win was that it surfaced 20 events I had missed completely, several of which went into the email: Desis Who Listen, a ChatGPT ads webinar, Tactical Growth, and The 2027 AI Playbook.

Something similar happened on Dec 14. Jev skipped the York Effect + All Things Advertising ugly sweater party as nightlife (0.73, just below our 0.75 override threshold). That's a good ad industry crowd, so I added it back.

Jev never writes to Loops or Notion. It just outputs a decisions file with a short plain-English reason next to every event. I scan the includes, go through the review list, and then we draft the email.

## Writing and staging the draft

We use the same format every week: NYC Events This Week, Coming up, one thing I read, and sign off `Nick`. Each listing has the date and time first, the event name bolded and linked, the neighborhood (or online), and whether it's free, paid, or approval-only.

![Loops campaign editor showing the staged newsletter draft](/blog/how-our-weekly-newsletter-system-works/img/loops-draft.png)

Once the draft is written, it gets staged in two places: a Draft campaign in Loops (subject `NYC marketing events this week`, sent to all contacts) and a row in our Notion tracker so we can see where the issue stands.

It always stays in Draft until I review it. I read every line, add a quick note at the top if we have news to share, and either send or schedule it myself.

## What happens after we send

A bunch of cleanup steps run automatically once an issue goes out:

- The email gets published as a public archive page at [growthcircuit.club/newsletter](https://growthcircuit.club/newsletter) with the date in the title, which is much easier to share than a forwarded email.
- An X thread of the week's events (including the Coming up section) gets queued in Buffer. The Dec 7 thread was 15 posts.
- The Notion tracker row flips to Sent with the send date and archive link.
- `DRAFT` gets removed from the Loops campaign name.
- Because new subscribers get the latest issue in their welcome email, we pause the Loops welcome workflow, swap in the new issue, double-check it, and turn the workflow back on.

![The live archive page for the Dec 7 issue on growthcircuit.club](/blog/how-our-weekly-newsletter-system-works/img/archive-page.png)

[The Dec 7 issue](https://growthcircuit.club/newsletter/2026-12-07/) went out to 547 people, and we're at around 560 subscribers now.

## What I still do by hand

I still read every line before it goes out, check dates and links, go through the review pile, and pick whatever I read that week. Every issue has at least one obvious call the classifier misses until I look at it.

That's the trade I want. Spending 15 minutes reviewing 14 solid events and a short maybe list beats clicking through 892 browser tabs.

## Try it for your own city

The whole setup is on GitHub at [Growth-Circuit/newsletter-events](https://github.com/Growth-Circuit/newsletter-events), including the Python rules, the Jev rubric, our thresholds, and the weekly decision logs. Add your own TypeSafe API key as an environment variable and point it at whatever city and audience you care about.

If you set this up for another city, reply to any issue and send it over. I'd love to see it.

Nick
