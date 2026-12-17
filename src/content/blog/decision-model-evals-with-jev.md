---
title: "I tested three decision models on my own CRM. My questions were the problem."
description: "I ran 13,770 eval requests across Jev 1.14, Gemini Decision 2, and GPT-6 Luna on my CRM. Rewriting vague questions beat swapping models."
publishDate: 2026-12-16
updatedDate: 2026-12-17
authors:
  - nick
featured: false
category: Evals
tools:
  - jev
  - gemini
  - openai
  - openrouter
---

I ran an eval this week and the first thing it caught was me.

Quick context. I built a personal CRM over the last couple of weeks. It has about 13,000 people in it, and it uses a decision model to answer yes/no questions about each one. Is this person a marketer? Do they lead a marketing team? Does their company sell software? Those answers feed a score, and the score decides who shows up when I'm building an invite list.

I've been using [Jev](https://typesafe.ai/) from TypeSafe for this (the same model we use to [score events for our weekly newsletter](/blog/how-our-weekly-newsletter-system-works)). Then Google shipped Gemini Decision 2 on Monday, OpenAI has GPT-6 Luna Decisions, and all three sit behind the same [OpenRouter](https://openrouter.ai/) endpoint with the same request format. So I figured I'd spend an afternoon finding out if I was using the right one.

I did find out. Just not the way I expected.

## Best practices for decision model evals

If you only take one thing from this post, most eval gains come from tightening your rules and skipping the model when a plain column already has the answer, not from swapping models.

After testing three models across 13,770 requests and rewriting almost every prompt in my CRM, here's the playbook I'd use next time:

1. **Check your existing columns before calling a model.** Headcount, follower count, and clean industry labels beat all three models on employer type (78% vs. 65% to 67%) and now handle 56% of my CRM without an API call. Save models for real judgment calls.
2. **Write the rule down before you label.** If you can't explain your rule in two sentences, the model can't follow it either. Spelling out which marketing titles count and which don't moved Jev from 81% to 98%.
3. **Read the errors, one by one.** A single accuracy score won't tell you a question is vague or overlaps with another filter. Twenty misses that all look the same will.
4. **Assume your own labels have mistakes.** Mine had 11 across 885 rows (plus four more on VC titles). Run more than one model and audit every row where they all confidently disagree with you.
5. **Re-test on unseen people after every rewrite.** My first rewrite of the marketing leader question hit 92% on the set I tuned it on, then dropped to 77% to 84% on 80 unseen contacts. Always hold out fresh rows.

Here's how all five lessons showed up in the actual numbers.

## The setup

I tested Jev 1.14, Gemini Decision 2, and GPT-6 Luna Decisions across 330 people from my LinkedIn connections, running 13,770 total requests for $1.42 with zero failed requests.

- **3 models:** Jev 1.14, Gemini Decision 2, GPT-6 Luna Decisions
- **330 people** from my LinkedIn connections, across four test sets
- **885 labels**, all by hand, all by me, all blind (I couldn't see any model's answer while labeling)
- **13,770 requests**, three trials per person per model
- **Total cost: $1.42.** Zero failed requests.

Every model got the identical input: public profile facts only. Title, headline, career history, and what their company does.

One note on the test sets. I built the first one by picking people Jev had been unsure about, on purpose, so I'd have hard cases. That turned out to be unfair to Jev (more on that below), so I drew a second set of 100 completely at random.

## Round one: Jev lost

On my original marketing-role question, Jev finished last at 81% accuracy on the random sample, behind GPT-6 Luna (85%) and Gemini Decision 2 (91%).

I started with `"Is the current job of this person a marketing or growth role?"` That's the question exactly as it sat in my CRM.

On the random set of 100:

| Model | Accuracy |
|---|---|
| Gemini Decision 2 | 91% |
| GPT-6 Luna | 85% |
| Jev 1.14 | 81% |

On the hard set it was worse. Jev hit 75% against 92% for Gemini.

Not a great start for the model I'd already run on 13,000 people.

So I went and read the errors, one by one. That's where it got interesting.

## The errors were mostly mine

Almost every miss across all three models was the same kind of miss: the model said "marketer" and I said no, because I never wrote down my actual rule.

The people the models were "wrong" about looked like this:

- Founder of a marketing agency
- GTM Engineer
- Fractional growth consultant
- VP of Business Development
- Associate Account Manager, Affiliate Marketing

Are those marketing or growth roles? Honestly, kind of! A reasonable person could say yes to every one of them.

I had a rule in my head. I wanted people whose actual job title names a marketing discipline. Founders don't count unless the title says marketing. Sales doesn't count. GTM engineers don't count.

I never wrote that rule down. I wrote one vague sentence and then graded three models on whether they could read my mind.

Gemini guessed what I meant most often. Jev read the question the most generously. On the random set it said yes to 77% of people when the real number was 58%. It was answering the question I asked.

## I was also just wrong sometimes

Running three models against my own labels caught 11 mistakes in my answer key.

When all three models confidently disagreed with one of my labels, I went back and looked:

- I marked three software startups as "not software." No idea why. Tired, probably.
- I marked a Head of Product Marketing as not a marketer.
- I marked Meta and Adobe as "AI companies," which broke my own definition.

This one is worth sitting with. I was the answer key, and the answer key had typos. I only caught them because three different models pushed back on the same rows.

If you're grading with one model against your own labels, you'd never see this. You'd just see "errors."

## Round two: I rewrote the question

Rewriting the marketing-role question with explicit rules shrank the 10-point spread between models to 3 points, and Jev went from last place (81%) to first (98%).

Here's the new version, trimmed a little:

> Is this person's current job a hands-on marketing role, meaning their title names a marketing discipline such as marketing, growth marketing, demand gen, SEO, content, brand, product marketing, lifecycle, paid media, social, community or creative? Agency and freelance marketers count. Answer no for founders and CEOs whose title doesn't name a marketing discipline, and for sales, business development, partnerships, customer success, product, GTM engineering, and investors.

Same people. Same labels. Same models.

![Grouped horizontal bar chart comparing vague versus clear question accuracy across three decision models on the random 100-person sample: Jev 1.14 jumped from 81% to 98%, GPT-6 Luna from 85% to 97%, and Gemini Decision 2 from 91% to 95%](/blog/decision-model-evals-with-jev/img/accuracy-vague-vs-clear.png)

| Model | Vague question | Clear question |
|---|---|---|
| Jev 1.14 | 81% | 98% |
| GPT-6 Luna | 85% | 97% |
| Gemini Decision 2 | 91% | 95% |

Fair warning: I wrote that question after staring at my own labels, so some of that jump is the question being fitted to the test. To check, I labeled 80 more people that neither I nor the models had seen. All three landed between 96% and 98%. It held.

Then I did the same thing to three more questions.

| Question | Jev | GPT-6 Luna | Gemini |
|---|---|---|---|
| Leads marketing | 75% → 97% | 81% → 96% | 88% → 95% |
| Company is an AI company | 84% → 97% | 85% → 97% | 94% → 94% |
| Works as an investor | 98% → 100% | 98% → 100% | 98% → 100% |

Same pattern every time. Vague question, big gap between models. Clear question, basically a tie.

Then I checked the leader question on the 80 people nobody had seen, and it was humbling.

My first rewrite did not hold up. On the set I'd tuned it on, it scored 92%. On unseen people it scored 77% to 84%. Every miss was the same: titles like "Senior Marketing Manager" and "GTM Lead" that my own written rule said should count, and that I'd marked as no.

So the rule I wrote down still wasn't the rule I was grading by. I'd told the model "senior manager and up." What I meant was Head of, Director, VP or CMO, or the most senior marketer at a small company. Senior managers and leads don't count.

I wrote that down instead, in about one sentence, and ran it again on the same unseen people. 92% to 98%, up from 69% to 82% with the original wording.

![Three-stage progression chart of the Leads marketing question on 80 unseen people: original vague wording scored 69% to 82%, first rewrite scored 77% to 84% on unseen people despite hitting 92% on the tuned set, and the final rewrite excluding senior managers and leads reached 92% to 98%](/blog/decision-model-evals-with-jev/img/leader-question-three-versions.png)

It took me three versions of the question to earn that. (The table above shows that final wording on my first set.)

The AI company question held too (95% to 100% on unseen people), but only 21 of them had a label, so I'd call that encouraging and leave it there.

## What it changed in the real CRM

Swapping the rewritten marketing question into my live CRM cut about 1,700 false positives and dropped Jev's unsure pile by more than half.

This wasn't just a scoreboard thing. I swapped the new marketer question into the live CRM and re-ran everyone.

![Before and after chart of running the rewritten marketer question across the 13,000-person CRM: people tagged as marketers dropped from 6,410 to 4,708, Jev unsure calls dropped from 1,480 to 622, and founders tagged as marketers fell to 42 out of more than 2,100](/blog/decision-model-evals-with-jev/img/crm-impact-before-after.png)

- People tagged as marketers: **6,410 → 4,708**
- People Jev was unsure about: **1,480 → 622**
- Founders tagged as marketers: down to 42, out of more than 2,100

About 1,700 people who were never marketers had been floating to the top of my invite lists. That's the actual cost of a lazy question.

## Cost and speed

Jev 1.14 was the cheapest and fastest of the three models at $0.05 per 1,000 people and a 181 ms median response time, asking all seven of my questions in one request.

![Side-by-side horizontal bar chart of cost per 1,000 people and median latency across all seven CRM questions: Jev 1.14 costs $0.05 at 181 ms, Gemini Decision 2 costs $0.12 at 279 ms, and GPT-6 Luna costs $0.19 at 314 ms](/blog/decision-model-evals-with-jev/img/cost-and-speed.png)

| Model | Cost per 1,000 | Median response |
|---|---|---|
| Jev 1.14 | $0.05 | 181 ms |
| Gemini Decision 2 | $0.12 | 279 ms |
| GPT-6 Luna | $0.19 | 314 ms |

To run my whole database: about $0.70 on Jev, $1.50 on Gemini, and $2.50 on GPT-6.

So cost isn't the deciding factor at my size. Nothing here is expensive. But Jev is half the price of Gemini, under a third of GPT-6, and the fastest of the three.

Two other things I noticed:

- **Consistency.** I asked every question three times. Gemini and GPT-6 never changed their answer. Jev flipped on 1 to 2% of people.
- **Confidence.** GPT-6 almost never says "unsure." That sounds good until you notice that when it was 80%+ sure on the vague question, it was right 82% of the time. Jev hedges more, and once the question was clear, its stated confidence lined up with reality about as well as anyone's.

## The one that took three tries

My trick set of 30 VC firm titles started at 46% to 64% accuracy and took three tries, plus fixing four of my own labels, to reach 68% to 71%.

I built that small edge-case set for the investor question out of people with titles like "Operating Partner," "Partner, New Media," and "Head of Marketing" at a VC firm. On my original question, the models scored between 46% and 64%. Basically a coin flip. My first rewrite ("investing is their main job") barely moved it.

So I looked at my own labels again. I had marked one Operating Partner as an investor and another, same firm, same title, as not. I didn't know what I meant yet.

What I actually want is people whose full-time job is making investments. GPs, partners, principals. Operating partners don't count. Neither does the marketing team at a fund, even when the title says Partner. I fixed four of my labels, wrote that down, and ran it a third time.

All three landed between 68% and 71%. Better. Still my weakest question, and the misses that are left are small firms where I can't tell from the title either.

## The question I didn't need a model for

Putting plain rules on existing CRM columns ahead of a decision model jumped accuracy on employer type from 67% to 81% and handled 56% of my database without calling a model at all.

After all that, I had one more vague question to fix: "Does this person work in-house at a company that sells its own product?"

Before rewriting it, I checked what it was actually doing. Across 12,400 people, "in-house" was just "not an agency" 95% of the time. I had three questions (in-house, agency, software company) that were all asking the same thing from different angles: what kind of place does this person work?

So I replaced all three with one multiple-choice question. Seven options: software company, non-software product company, agency, investor, media, public sector, or independent.

I labeled 100 people. All three models scored about the same.

| Model | Picked the right one of seven |
|---|---|
| Jev 1.14 | 67% |
| Gemini Decision 2 | 66% |
| GPT-6 Luna | 65% |

Not great. Then I read the misses, and I felt a little silly.

I had marked 21 people as "independent." One-person consultancies, mostly. Things like "Dahlin SEO Agency" with exactly one employee. The models called nearly every one of them an agency, which is fair, because that's what the company page says.

But I already had the employee count. It was sitting in a column.

A company with three or fewer people is somebody working for themselves. No model required.

That got me wondering what else was already in a column. LinkedIn gives every company an industry label. "Software Development" is a software company. "Marketing Services" is an agency. "Airlines and Aviation" is neither.

So I wrote a plain rule. Industry label plus headcount, no model at all. On the first 74 people I'd labeled, it scored 78%. It beat all three models.

The rule isn't perfect. LinkedIn files Vibe.co under "Advertising Services" and it's ad software. Deel is "Human Resources Services." Anything under "Financial Services" could be a bank or a fintech startup. And a third of my contacts have no company data at all.

That's where the model earns its keep. So the version I shipped goes in this order:

1. If the company has three or fewer people, they're independent.
2. If the industry label is clear, use it.
3. If the label is one of the misleading ones, or there's no company data, ask the model.

**On all 100 labeled people, that combination scores 81%.** That's against 67% for the best model on its own.

![Two-panel comparison chart showing rules-first plus model-second beating every standalone model on employer type (81% vs 65% to 67%) and lifting derived CRM filters: in-house to 90%, agency to 90%, and software company to 86%, while handling 56% of the CRM without calling a model](/blog/decision-model-evals-with-jev/img/rules-first-vs-model-only.png)

It also fixed the three filters I started with:

| Filter | Asked as its own yes/no question | Rules first, model second |
|---|---|---|
| In-house | 79% to 86% | 90% |
| Agency | 71% to 74% | 90% |
| Software company | 79% to 85% | 86% |

In my real CRM, the rule now decides 56% of people without calling a model. About 1,860 people moved into "independent," most of whom had been counted as agencies or as in-house somewhere.

Honest caveats: I wrote the rule after looking at my first 74 labels, and 100 people is a small test. The 81% includes 26 people the rule had never seen, which is some comfort, but I'd want a few hundred before I bragged about it.

The lesson, though, I'm confident in. **Before you ask a model, check whether a column you already have answers the question.** I'd done this once before without noticing. I had a "creator with an audience" question, and replaced it with "has more than 10,000 followers." Same idea. A number I already had was better than a judgment call.

Models are for the judgment calls. A surprising amount of what I was asking them wasn't one.

## So which one am I keeping?

I'm keeping Jev. Once my questions were clear, it tied or led on every question I tested, it's the cheapest and fastest of the three, and it's already wired in.

But I'd be lying if I said round one didn't matter. **If your questions are a little vague, Jev will fall short of the other two.** It takes you literally. Gemini was the best mind reader of the three by a wide margin, and if I knew I'd never go back and tighten my questions, I'd pick Gemini.

I'd rather just write better questions.

## Wrapping up

The model comparison is what I set out to do, but the real finding was that my first eval measured my own sloppiness as much as it measured the models.

Most of the accuracy jump came from two unglamorous fixes: checking whether a column I already had could answer the question, and writing down the exact rule I had in my head for the judgment calls that were left.

The whole thing cost $1.42 and one afternoon of pressing Y and N. Cheap lesson.

If you've run evals like this and landed somewhere different, come talk about it at one of our [NYC events](https://growthcircuit.club/events) or reply to any issue of the [Growth Circuit newsletter](https://growthcircuit.club/newsletter). I'd love to compare notes.

Nick

## FAQ

### How much did it cost to run this decision model eval?

Running 13,770 requests across Jev 1.14, Gemini Decision 2, and GPT-6 Luna Decisions cost $1.42 total with zero failed requests. At production scale asking all seven CRM questions per person, Jev costs about $0.05 per 1,000 people ($0.70 for the full 13,000-person database), compared with $0.12 for Gemini Decision 2 and $0.19 for GPT-6 Luna.

### Why did Jev lose in round one and win in round two?

Jev takes questions literally. When the prompt only asked whether someone had a "marketing or growth role," Jev said yes to 77% of people (including agency founders, GTM engineers, and BD leaders) and scored 81% against the stricter mental rule, while Gemini Decision 2 guessed intent more often at 91%. Once the question spelled out which disciplines count and which roles to exclude, Jev jumped to 98% and all three models landed between 96% and 98% on an unseen 80-person holdout set.

### How do you catch mistakes in your own hand-labeled eval set?

Run more than one model on the same rows and check every case where all models confidently disagree with your label. Across 885 blind labels in this eval, auditing unanimous model disagreements caught 11 mistakes in the answer key, including marking a Head of Product Marketing as not a marketer and tagging three software startups as not software.

### When should you pick Gemini Decision 2 over Jev 1.14?

Pick Gemini Decision 2 if your questions will stay loose and you want a model that guesses unstated intent, since it beat Jev 91% to 81% on the vague prompt and never flipped answers across three trials. Pick Jev 1.14 if you are willing to write explicit rules, since it matched or led the other models once the prompt was clear while running faster (181 ms median) and at less than half the cost ($0.05 per 1,000 people).

### When should you use rules instead of a decision model?

Use plain rules whenever an existing data column already answers the question cleanly, and only fall back to a decision model for ambiguous or missing rows. On employer type across 100 labeled contacts, checking headcount (three or fewer employees as independent) and clear LinkedIn industry labels first before calling a model raised 7-way accuracy from 67% to 81%, lifted the agency filter to 90%, and decided 56% of the CRM without an API call.
