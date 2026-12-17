---
title: "I tested four decision models on my own CRM. My questions were the problem."
description: "I ran 29,460 eval requests across Jev, Gemini, GPT-6, and Perplexity's free model on my CRM. Better rules beat swapping models."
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
  - perplexity
  - openrouter
---

I ran an eval this week and the first thing it caught was me.

I built a personal CRM over the last couple of weeks. It has about 13,000 people in it, and it uses a decision model to answer yes/no questions about each one. Is this person a marketer? Do they lead a marketing team? Does their company sell software? Those answers feed a score, and the score decides who shows up when I'm building an invite list.

I've been using [Jev](https://typesafe.ai/) from TypeSafe for this (the same model we use to [score events for our weekly newsletter](/blog/how-our-weekly-newsletter-system-works)). Then Google shipped Gemini Decision 2 on Monday, OpenAI has GPT-6 Luna Decisions, and all three sit behind the same [OpenRouter](https://openrouter.ai/) endpoint with the same request format. So I figured I'd spend an afternoon finding out if I was using the right one.

I did find out. Just not the way I expected.

## Best practices for decision model evals

If you only take one thing from this post, most eval gains come from tightening your rules and skipping the model when a plain column already has the answer, not from swapping models.

After running 29,460 requests across four models (including a free one from Perplexity) and rewriting almost every prompt in my CRM, here's the playbook I'd use next time:

1. **Check your existing columns before calling a model.** Headcount, follower count, and clean industry labels beat all three paid models on employer type (78% vs. 65% to 67%) and now handle 56% of my CRM without an API call. Save models for real judgment calls.
2. **Benchmark a free model and plain rules first.** Perplexity's free decision model on OpenRouter (Decider V1.3) hit 95.7% across 1,061 labels (virtually tied with Jev at 95.8%), and simple keyword rules hit 93.3% for $0. Always know what you're actually paying for.
3. **Write the rule down before you label.** If you can't explain your rule in two sentences, the model can't follow it either. Spelling out which marketing titles count and which don't moved Jev from 81% to 98%.
4. **Read the errors, one by one.** A single accuracy score won't tell you a question is vague or overlaps with another filter. Twenty misses that all look the same will.
5. **Assume your own labels have mistakes.** Mine had 11 across 885 rows (plus four more on VC titles). Run more than one model and audit every row where they all confidently disagree with you.
6. **Re-test on unseen people and trim the fields you send.** My first rewrite of the marketing leader question hit 92% on the set I tuned it on, then dropped to 77% to 84% on 80 unseen contacts. And sending career history added nothing while inflating cost by a third.

Here's how all six lessons showed up in the actual numbers.

## The setup

The CRM is a personal database of 13,146 people from my LinkedIn network that I enrich with public profile and company data, then score with a decision model to build targeted invite lists for events.

### What's in the CRM and what I use it for

Every row is someone from my LinkedIn connections. On the person side, I have their name, current title, headline and bio, career history, and follower count. On the company side, I enrich profiles with Firecrawl and Deepline to pull employer name, employee count, LinkedIn industry label, and facts about what the company does (though about a third of contacts still have no company data).

I use it to build invite lists without manually clicking through thousands of LinkedIn tabs. When I'm putting together a Growth Circuit dinner or NYC meetup, I want to filter for specific slices of my network: hands-on marketers, marketing leaders (Head of, Director, VP, or CMO), people at AI or software companies, or full-time investors.

To make those filters work, the CRM sends each person's public profile facts to a decision model in a single request covering all seven questions (marketer, marketing leader, investor, AI company, software company, employer type, and so on). Those answers feed a score that decides who floats to the top of my lists.

### How I ran the evals

I started by benchmarking Jev 1.14, Gemini Decision 2, and GPT-6 Luna Decisions across 330 people from the CRM, then added Perplexity's free decision model (Decider V1.3), plain regex rules, and a profile-field ablation test (testing one piece of profile data at a time to see which fields actually moved accuracy), totaling 29,460 requests for $2.73 with zero failed requests.

- **4 models + rules baseline:** Jev 1.14, Gemini Decision 2, GPT-6 Luna Decisions, Perplexity Decider V1.3 (the free tier on OpenRouter), plus plain keyword/column rules
- **330 people** from my LinkedIn connections, across four test sets
- **1,061 total yes/no labels** (plus 100 multi-class employer labels), all by hand, all by me, all blind (I couldn't see any model's answer while labeling)
- **29,460 requests** across every experiment this week, three trials per person on the main evals
- **Total OpenRouter bill: $2.73.** Zero failed requests.

Every model got the identical input: public profile facts only. Title, headline and bio, career history, and what their company does.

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

![Dumbbell chart of accuracy before and after rewriting three more questions, by model: Leads marketing rose from 75% to 97% on Jev 1.14, 81% to 96% on GPT-6 Luna, and 88% to 95% on Gemini Decision 2; Company is an AI company rose from 84% to 97% on Jev, 85% to 97% on GPT-6 Luna, and stayed at 94% on Gemini; Works as an investor rose from 98% to 100% on all three](/blog/decision-model-evals-with-jev/img/three-more-questions.png)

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

Running all 29,460 eval requests across the entire week cost $2.73 total on OpenRouter with zero failures, and scoring my whole 13,146-person CRM once costs $0.74 on Jev ($0 on Perplexity's free model or plain rules).

Every number below is what OpenRouter billed, read straight from the saved response of every request.

![Side-by-side horizontal bar chart of cost per 1,000 people and median latency across all seven CRM questions: Perplexity free costs $0 at 254 ms, Jev 1.14 costs $0.056 at 181 ms, Gemini Decision 2 costs $0.123 at 279 ms, and GPT-6 Luna costs $0.195 at 314 ms](/blog/decision-model-evals-with-jev/img/cost-and-speed.png)

Asking all seven questions in a single request per person across all 13,146 contacts:

| Model | Cost per 1,000 | Whole list (13,146) | Median response |
|---|---|---|---|
| Rules only, no model | $0 | $0 | Instant |
| Perplexity (free) | $0 | $0 | 254 ms |
| Jev 1.14 | $0.056 | **$0.74** | 181 ms |
| Gemini Decision 2 | $0.123 | $1.62 | 279 ms |
| GPT-6 Luna | $0.195 | $2.57 | 314 ms |

Here is what the full week of experiments cost:

![Stacked horizontal bar chart of OpenRouter spend by experiment, split by model, totaling $2.73 across 29,460 requests: rewording rounds $1.72, first comparison $0.44, profile data $0.39, kind of employer $0.19, and the free Perplexity model $0.00](/blog/decision-model-evals-with-jev/img/weekly-cost-by-experiment.png)

| Experiment | Requests | Jev | Gemini | GPT-6 | Perplexity | Total |
|---|---|---|---|---|---|---|
| First comparison, original wording | 5,130 | $0.07 | $0.13 | $0.24 | - | $0.44 |
| Rewording rounds (5 rewrites, 4 sets) | 14,580 | $0.26 | $0.55 | $0.91 | - | $1.72 |
| Kind of employer (multiple choice) | 2,970 | $0.04 | $0.07 | $0.07 | - | $0.19 |
| Free model on every question | 1,980 | - | - | - | $0.00 | $0.00 |
| Profile data, four levels | 4,800 | $0.06 | $0.12 | $0.21 | $0.00 | $0.39 |
| **Total** | **29,460** | **$0.42** | **$0.88** | **$1.43** | **$0.00** | **$2.73** |

A few practical numbers that make iterating easy:

- **Testing one rewrite across everything costs ~37 cents.** Running all four test sets (330 people, three passes each) on all three paid models runs about $0.37 and takes a few minutes. The rewording rounds made up 63% of my whole research bill.
- **Re-scoring the live CRM is cheap.** I re-scored all 13,146 contacts about six times this week as the questions changed (roughly $4.50 total at Jev's OpenRouter rate). A new contact costs about $0.00006, or six cents per thousand.
- **Profile size drives cost more than question count.** Three questions cost $0.036 per 1,000 people and seven cost $0.056. Sending only name, title, and employer drops Jev to $0.036 per 1,000 ($0.47 for the whole list) while giving up about one point of accuracy.

Two caveats on billing: the live CRM calls Jev directly at TypeSafe rather than through OpenRouter (the whole-list figure uses OpenRouter's rate for the same model), and these totals cover model calls only, not the separate Firecrawl and Deepline credits spent enriching profiles.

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

## How far can you get for $0?

Across all 1,061 yes/no labels pooled together, Perplexity's free decision model scored 95.7%, practically tying Jev (95.8%) and finishing well ahead of plain regex rules (93.3%) and the 79.0% guessing baseline.

After all that model comparing I had a nagging question. Did I need to pay for any of this?

So I added two more contestants: a free decision model from [Perplexity](https://www.perplexity.ai/) on OpenRouter (Decider V1.3, the full model, not Decider Flash), and a set of plain rules with no model at all. The rules are dumb on purpose. "Title contains marketing, isn't a founder or a salesperson." "Title says Head of, Director, VP or CMO." That kind of thing.

Here's every yes/no question I've labeled, pooled together (1,061 labels):

![Horizontal bar chart comparing pooled accuracy across 1,061 yes/no labels and cost per 1,000 people: majority-class guess 79.0% ($0), rules only 93.3% ($0), Gemini Decision 2 94.8% ($0.12), Perplexity free 95.7% ($0), Jev 1.14 95.8% ($0.06), and GPT-6 Luna 96.0% ($0.19)](/blog/decision-model-evals-with-jev/img/free-vs-paid-accuracy.png)

| Approach | Accuracy | Cost per 1,000 people |
|---|---|---|
| Always guess the common answer | 79.0% | $0 |
| Rules, no model | 93.3% | $0 |
| Perplexity (free) | 95.7% | $0 |
| Jev 1.14 | 95.8% | $0.06 |
| Gemini Decision 2 | 94.8% | $0.12 |
| GPT-6 Luna | 96.0% | $0.19 |

Yuck. The free model tied the one I pay for.

The free model does have a catch, and it's speed.

In my own runs, Perplexity's median response was 254 ms, between Jev (181 ms) and Gemini (279 ms). Fine. But my runs were a few thousand requests on a quiet afternoon.

[OpenRouter](https://openrouter.ai/perplexity/pplx-decider-v1.3:free) publishes live latency for every model across all of its users, and that tells a different story. Here's what it showed over a 30-minute window on December 17:

| Model | Median | Slowest 10% | Slowest 1% |
|---|---|---|---|
| Jev 1.14 | 74 to 77 ms | 175 to 208 ms | 310 to 340 ms |
| GPT-6 Luna | 247 ms | 451 ms | 1.1 s |
| Gemini Decision 2 | 142 to 327 ms | 0.7 to 1.0 s | 1.9 to 2.5 s |
| Perplexity Decider V1.3 (free) | 601 ms | 2.7 s | 20.8 s |

(Jev and Gemini each run on two providers, so those are ranges.)

One in a hundred Perplexity requests took over 20 seconds. Jev's slowest 1% took a third of a second.

For a one-off job, who cares. Scoring 13,000 people overnight works at either speed. For anything live, where a new contact gets scored the moment they show up, a 20-second wait is a real problem.

Two more things worth knowing. Decider V1.3 only has a free tier on OpenRouter, so there's no paid version to fall back on if it gets throttled. And I ran it on about a third as many requests as the paid models, so I trust its numbers a little less.

So the free model is as accurate as the paid ones. What the $0.06 per thousand people buys you is speed you can count on.

## Does more profile data help?

Sending a person's full enriched profile only added about one percentage point of accuracy over sending just name, title, and employer, and career history didn't help a single question.

Each person goes to the model with a title, a headline and bio, a career history, and facts about their employer. I'd never checked which of those earned their spot. So I ran an ablation test: I started with just name, title, and employer and added one layer of data at a time across five runs to isolate which fields actually improved accuracy and which didn't pull their weight. (One pass per layer, 1,003 labels, so treat differences under a point as noise.)

![Line chart of pooled accuracy on 1,003 yes/no labels as profile data is added in five steps: Jev 1.14 goes from 95.7% to 96.8% with a dip to 94.9% when career history is added, GPT-6 Luna from 94.9% to 96.8%, Perplexity free from 95.5% to 96.5%, and Gemini Decision 2 from 95.0% to 95.6%](/blog/decision-model-evals-with-jev/img/profile-data-ablation.png)

| What the model sees | Jev | GPT-6 | Gemini | Perplexity |
|---|---|---|---|---|
| Name, title, employer | 95.7% | 94.9% | 95.0% | 95.5% |
| + headline and bio | 95.9% | 95.0% | 95.7% | 96.5% |
| + career history | 94.9% | 94.8% | 95.8% | 96.7% |
| + company facts | 96.4% | 96.0% | 95.5% | 96.7% |
| Everything | 96.8% | 96.8% | 95.6% | 96.5% |

One point. The whole profile is worth about one point over a title and a company name.

It depends on the question though:

- **Marketer, leader, investor:** title only is as good as everything. For leader, more data made two of the four models worse by about 2 points and helped only one. The answer is in the title.
- **Sells software:** title only was 70% to 89%. The bio helped and company facts finished the job at 90%.
- **AI product:** company facts were worth 2 to 4 points. Nothing else moved it.
- **Career history earned nothing.** It's the longest field I send and it didn't help a single question I ask today. For Jev it cost a point.

Sending less is also about a third cheaper ($0.036 vs. $0.056 per 1,000 people on Jev), which matters very little at my list size, though it adds up if you're scoring millions of rows.

So the fields that earned it are the title for questions about the person and the company facts for questions about the company. Which, written down, sounds extremely obvious. I still had to run 4,800 requests to believe it.

## So which one am I keeping?

I'm keeping Jev for the live CRM, paired with plain rules up front. Once my questions were clear, Jev tied or led on accuracy, costs $0.74 to re-score the whole database, runs the fastest at 181 ms median, and is already wired in directly at TypeSafe.

If I were starting from scratch on OpenRouter today, I'd test Perplexity's free decision model first (it hit 95.7% across 1,061 labels for $0) and put plain column rules ahead of whatever model I picked. And I'd be lying if I said round one didn't matter: **if your questions are a little vague, Jev will fall short of the other two paid models.** It takes you literally. Gemini was the best mind reader of the bunch by a wide margin, and if I knew I'd never go back and tighten my questions, I'd pick Gemini.

I'd rather just write better questions.

## Wrapping up

The model comparison is what I set out to do, but the real finding was that my first eval measured my own sloppiness as much as it measured the models.

Most of the accuracy jump came from two unglamorous fixes: checking whether a column I already had could answer the question, and writing down the exact rule I had in my head for the judgment calls that were left.

The whole week of experiments cost $2.73 across 29,460 requests and an afternoon of pressing Y and N. Cheap lesson.

If you've run evals like this and landed somewhere different, come talk about it at one of our [NYC events](https://growthcircuit.club/events) or reply to any issue of the [Growth Circuit newsletter](https://growthcircuit.club/newsletter). I'd love to compare notes.

Nick

## FAQ

### How much did it cost to run this decision model eval?

Running all 29,460 eval requests across Jev 1.14, Gemini Decision 2, GPT-6 Luna Decisions, and Perplexity's free decision model cost $2.73 total on OpenRouter with zero failed requests, and testing one new prompt wording across all four test sets and all three paid models costs about $0.37. Scoring the full 13,146-person CRM once (all seven questions in a single request per person) costs $0 on plain rules or Perplexity's free model, $0.74 on Jev ($0.056 per 1,000), $1.62 on Gemini Decision 2 ($0.123 per 1,000), and $2.57 on GPT-6 Luna ($0.195 per 1,000).

### Why did Jev lose in round one and win in round two?

Jev takes questions literally. When the prompt only asked whether someone had a "marketing or growth role," Jev said yes to 77% of people (including agency founders, GTM engineers, and BD leaders) and scored 81% against the stricter mental rule, while Gemini Decision 2 guessed intent more often at 91%. Once the question spelled out which disciplines count and which roles to exclude, Jev jumped to 98% and all three models landed between 96% and 98% on an unseen 80-person holdout set.

### How do you catch mistakes in your own hand-labeled eval set?

Run more than one model on the same rows and check every case where all models confidently disagree with your label. Across 885 blind labels in this eval, auditing unanimous model disagreements caught 11 mistakes in the answer key, including marking a Head of Product Marketing as not a marketer and tagging three software startups as not software.

### When should you pick Gemini Decision 2 over Jev 1.14?

Pick Gemini Decision 2 if your questions will stay loose and you want a model that guesses unstated intent, since it beat Jev 91% to 81% on the vague prompt and never flipped answers across three trials. Pick Jev 1.14 if you are willing to write explicit rules, since it matched or led the other models once the prompt was clear while running faster (181 ms median) and at less than half the cost ($0.05 per 1,000 people).

### When should you use rules instead of a decision model?

Use plain rules whenever an existing data column already answers the question cleanly, and only fall back to a decision model for ambiguous or missing rows. On employer type across 100 labeled contacts, checking headcount (three or fewer employees as independent) and clear LinkedIn industry labels first before calling a model raised 7-way accuracy from 67% to 81%, lifted the agency filter to 90%, and decided 56% of the CRM without an API call.

### How well did Perplexity's free decision model perform compared with paid models?

Across 1,061 pooled yes/no labels, Perplexity's free decision model on OpenRouter (Decider V1.3) scored 95.7% at $0 cost, virtually tying Jev 1.14 (95.8% at $0.056 per 1,000 people) and GPT-6 Luna (96.0% at $0.195 per 1,000) while edging out Gemini Decision 2 (94.8% at $0.123 per 1,000). Simple regex rules with no model scored 93.3%, compared with a 79.0% baseline for always guessing the most common answer.
