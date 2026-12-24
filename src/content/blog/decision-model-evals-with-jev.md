---
title: "I tested 4 AI decision models on 13,000 LinkedIn contacts. The $0 one was just as good."
description: "I ran 29,460 eval requests across Jev, Gemini, GPT-6, and Perplexity's free model on my CRM. Better rules beat swapping models."
publishDate: 2026-12-16
updatedDate: 2026-12-24
authors:
  - nick
featured: false
category: Evals
socialImage: /blog/decision-model-evals-with-jev/img/social-card.png
socialImageAlt: "I tested 4 AI decision models on 13,000 LinkedIn contacts. The $0 one was just as good. Accuracy and cost per 1,000 people: Perplexity free 95.7% at $0, Jev 1.14 95.8% at $0.06, Gemini Decision 2 94.8% at $0.12, GPT-6 Luna 96.0% at $0.19."
tools:
  - jev
  - gemini
  - openai
  - perplexity
  - openrouter
---

I ran an eval this week (a graded accuracy test for AI models) and the first thing it caught was me.

Over the last couple of weeks, I built a personal CRM (short for customer relationship management, a fancy name for a contact list with notes): a private database of about 13,000 people from my LinkedIn network that I use to build invite lists for dinners and meetups. To filter that list without clicking through thousands of profiles by hand, the CRM sends each person's details to a decision model. Unlike a chatbot that writes paragraphs of text, a decision model is a small, fast AI built to answer structured questions like yes, no, or unsure, along with how confident it is. Is this person a marketer? Do they lead a marketing team? Does their company sell software? Those answers feed a score, and the score decides who floats to the top of my invite lists.

The decision model I've been using for this is [Jev](https://typesafe.ai/), made by a company called TypeSafe (it's the same model we use to [score events for our weekly newsletter](/blog/how-our-weekly-newsletter-system-works)). Then Google shipped its own decision model, Gemini Decision 2, on Monday. OpenAI has one too, called GPT-6 Luna Decisions. All three are available through [OpenRouter](https://openrouter.ai/), a single service that lets you send the exact same request to models from different companies on one bill. So I figured I'd spend an afternoon running an eval (short for evaluation) to see if I was using the right model. The idea is simple: I answer a few hundred of those questions myself to make an answer key, then grade each model against it.

I did find out. Just not the way I expected. Swapping models barely moved the needle. A free fourth model I added later scored about the same as the three paid ones. Almost all of the real gains came from rewriting the sloppy questions I'd been sending the model, and from checking whether a data column I already had could answer the question without AI at all.

## The setup

My personal CRM holds 13,146 people from my LinkedIn network. Each one is enriched (filled in with extra public profile and company data) and scored by a decision model to build targeted event invite lists.

### What's in the CRM and what I use it for

Every row in the database is someone from my LinkedIn connections. On the person side, I store their name, current job title, LinkedIn headline and bio, career history, and follower count. On the company side, I enrich each profile using data tools called Firecrawl and Deepline to pull extra public details automatically: employer name, employee count, LinkedIn industry label, and short facts about what the company does (though about a third of my contacts still have no company data).

Here's every column the evals touched, and whether it gets sent to the model:

<details class="blog-collapse" data-open-desktop>
<summary>The columns in my CRM</summary>

| Column | What it holds | Sent to the model? |
|---|---|---|
| Name | First and last name | Yes |
| Title | Current job title | Yes |
| Employer | Current company name | Yes |
| Headline | LinkedIn headline | Yes |
| Bio | LinkedIn "About" text | Yes |
| Career history | Past roles with dates | Yes |
| Location | City and metro area | Yes |
| Seniority | A bucket worked out from the title, like Director or VP | Yes |
| Function | A bucket worked out from the title, like growth or content | Yes |
| Follower count | LinkedIn followers | No, a rule uses it |
| Company size | Employee count | Yes, and a rule uses it |
| Company industry | LinkedIn's industry label | Yes, and a rule uses it |
| Company description | What the company says it does | Yes |
| Company tagline | The one-line pitch | Yes |
| Latest funding round | Seed, Series A and so on, when known | Yes |
| Emails, messages and calls | Counts and dates only, never the content | No |
| My notes and tags | Things I wrote down myself | No |
| Model answers | A yes/no probability for each question | It's the output |
| Score | One number built from the answers and how well I know them | It's the output |

</details>

I use all of this to build invite lists without manually clicking through thousands of LinkedIn tabs. When I'm putting together a Growth Circuit dinner or NYC meetup, I want to pull specific slices of my network: hands-on marketers, marketing leaders (Head of, Director, VP, or CMO), people at AI or software companies, or full-time investors.

To make those filters work, the CRM sends each person's public profile facts to a decision model in a single request covering all seven questions (marketer, marketing leader, investor, AI company, software company, employer type, and so on). Those answers feed a score that decides who shows up at the top of my lists.

### How I built the answer key and ran the tests

To grade an AI model, you first need an answer key. In eval speak, building that answer key is called labeling: opening contacts one by one, reading their profile, and pressing Y or N for each question myself. Each Y or N is one label, and a model's accuracy is the share of my labels it matches.

I did every single label by hand, and I did all of it blind. Blind means I hid what every model had guessed while I was marking my answers, so their guesses couldn't sway my judgment.

Every model got the exact same input for each contact: public profile facts only (job title, headline and bio, career history, and what their company does). On the main tests, I also asked each model every question three times. AI models don't always give the same answer twice, so running three trials per person shows whether a model stays consistent or flips its mind.

I started by comparing Jev 1.14, Gemini Decision 2, and GPT-6 Luna Decisions (GPT-6 Luna or just GPT-6 from here on) on two groups of labeled contacts, or test sets:

- **A hard set:** people Jev had already marked as "unsure" in my live CRM (the real one I use every day), picked on purpose so I'd have tough edge cases. That turned out to be unfair to Jev, because hand-picking rows where one model already struggled stacked the deck against it from the start.
- **A random set:** 100 people drawn completely at random from my connections, so every model started on level ground.

As the week went on, those first results sparked follow-up tests: rewriting my questions, checking the rewrites on fresh contacts I hadn't looked at yet (the unseen set), testing a multiple-choice employer question, adding a free decision model from Perplexity, the AI search company (Decider V1.3) and plain text-matching rules, and testing which profile fields actually mattered. By the end of the week, I had hand-labeled 330 people across four test sets (1,061 yes/no labels plus 100 multiple-choice employer labels) and run 29,460 requests (a request is one call to a model) on OpenRouter for $2.73 total, with zero failed requests.

**Update, December 20:** TypeSafe released Jev 1.16 after I wrote this, so I ran it through every test in this post. Its numbers are in the tables below, marked with a footnote[^1], and there's a short summary in [Jev 1.16: the same tests, rerun](#jev-116-the-same-tests-rerun). The charts include it too.

I started with the simplest question in my CRM.

## Round one: Jev lost

The question was `"Is the current job of this person a marketing or growth role?"` That's word for word how it sat in my CRM.

On the random set of 100 people, here's how often each model matched my answer key:

| Model | Accuracy |
|---|---|
| Gemini Decision 2 | 91% |
| GPT-6 Luna | 85% |
| Jev 1.14 | 81% |
| Jev 1.16[^1] | 79% |

On the hard set it was even worse. Jev hit 75% against 92% for Gemini.

Not a great start for the model I'd already run on 13,000 people. So I opened the misses and read them, one by one. That's where it got interesting.

## The errors were mostly mine

Almost every miss across all three models was the same kind of mistake: the model said "marketer" and I said no, because I never wrote down my actual rule.

The people the models got "wrong" looked like this:

- Founder of a marketing agency
- Go-to-Market (GTM) Engineer
- Fractional growth consultant
- VP of Business Development
- Associate Account Manager, Affiliate Marketing

Honestly, a reasonable person could call any of them a marketing or growth role.

I had a strict rule in my head. I wanted people whose actual job title names a marketing discipline. Founders don't count unless their title says marketing. Sales doesn't count. GTM engineers don't count.

I just never wrote that rule down. I wrote one vague sentence and then graded three models on whether they could read my mind.

Gemini guessed what I meant most often. Jev read the question the most literally. On the random set, Jev said yes to 77% of people when the real number in my answer key was 58%. Jev was doing its job and answering the loose question I actually asked.

Reading those misses showed me how sloppy my question was. Then I noticed something weirder: rows where all three models pushed back against me at the same time.

## I was also just wrong sometimes

Running three models against my first 885 hand-labeled rows caught 11 mistakes in my own answer key.

Whenever all three models confidently disagreed with one of my labels, I went back and checked the profile myself:

- I marked three software startups as "not software." No idea why. Tired, probably.
- I marked a Head of Product Marketing as not a marketer.
- I marked Meta and Adobe as "AI companies," which broke my own definition.

This one is worth sitting with. I was the answer key, and the answer key had typos. I only caught them because three different models disagreed with me on the exact same rows.

If you're grading a single model against your own labels, you'd never see this. You'd just look at the score and blame the model.

With my answer key cleaned up and my real rule finally out of my head, I went back and rewrote the question.

## Round two: I rewrote the question

Rewriting the marketing-role question with explicit rules shrank the 10-point spread between models to 3 points, and Jev jumped from last place (81%) to first (98%).

Here is the new version of the written question (or prompt) I sent to the models, trimmed a little:

> Is this person's current job a hands-on marketing role, meaning their title names a marketing discipline such as marketing, growth marketing, demand gen, SEO, content, brand, product marketing, lifecycle, paid media, social, community or creative? Agency and freelance marketers count. Answer no for founders and CEOs whose title doesn't name a marketing discipline, and for sales, business development, partnerships, customer success, product, GTM engineering, and investors.

Same people. Same labels. Same models.

![Grouped horizontal bar chart comparing vague versus clear question accuracy across three decision models on the random 100-person sample: Jev 1.14 jumped from 81% to 98%, GPT-6 Luna from 85% to 97%, and Gemini Decision 2 from 91% to 95%. Jev 1.16 went from 79% to 99%.](/blog/decision-model-evals-with-jev/img/accuracy-vague-vs-clear.png)

| Model | Vague question | Clear question |
|---|---|---|
| Jev 1.14 | 81% | 98% |
| Jev 1.16[^1] | 79% | 99% |
| GPT-6 Luna | 85% | 97% |
| Gemini Decision 2 | 91% | 95% |

Fair warning: I wrote that new wording after staring at the misses in my first 100 contacts, so I could easily have tailored the rule just to pass those specific examples. To check whether the fix held up in the real world, I hand-labeled 80 fresh contacts I hadn't looked at while tuning the wording. This is the unseen set. On those unseen people, all three models landed between 96% and 98%. It held.

Then I ran the same rewrite exercise on three more questions in my CRM:

![Dumbbell chart of accuracy before and after rewriting three more questions, by model: Leads marketing rose from 75% to 97% on Jev 1.14, 81% to 96% on GPT-6 Luna, and 88% to 95% on Gemini Decision 2; Company is an AI company rose from 84% to 97% on Jev, 85% to 97% on GPT-6 Luna, and stayed at 94% on Gemini; Works as an investor rose from 98% to 100% on all three. Jev 1.16 went from 68% to 98% on Leads marketing, 87% to 97% on AI company, and 98% to 100% on investor.](/blog/decision-model-evals-with-jev/img/three-more-questions.png)

| Question | Jev 1.14 | GPT-6 Luna | Gemini | Jev 1.16[^1] |
|---|---|---|---|---|
| Leads marketing | 75% → 97% | 81% → 96% | 88% → 95% | 68% → 98% |
| Company is an AI company | 84% → 97% | 85% → 97% | 94% → 94% | 87% → 97% |
| Works as an investor | 98% → 100% | 98% → 100% | 98% → 100% | 98% → 100% |

Same pattern every time. Vague question, big gap between models. Clear question, basically a tie.

Then I checked the marketing-leader question on those 80 unseen people, and it was humbling.

My first rewrite did not hold up. On the set I'd tuned it on, it scored 89% to 92%. On unseen people, it dropped to 76% to 84%. Every miss looked the same: titles like "Senior Marketing Manager" and "GTM Lead" that my own written rule said should count, even though I had marked them as no.

The rule I wrote down still wasn't the rule I was grading by. I had told the models "senior manager and up." What I actually meant was Head of, Director, VP, or CMO, or the most senior marketer at a small company. Senior managers and leads don't count.

I wrote that down instead, in about one sentence, and ran it again on the exact same 80 unseen people. Accuracy jumped to 92% to 98%, up from 57% to 82% with my original wording.

![Three-stage progression chart of the Leads marketing question on 80 unseen people: original vague wording scored 57% to 82%, first rewrite scored 76% to 84% on unseen people despite hitting 89% to 92% on the tuned set, and the final rewrite excluding senior managers and leads reached 92% to 98%.](/blog/decision-model-evals-with-jev/img/leader-question-three-versions.png)

It took three versions of the question to earn that score. (The summary table above reflects that final third wording on my first test set.)

The AI company question held up on unseen people too (95% to 100%), though only 21 of those 80 contacts had company data I could label, so I'd call that encouraging and leave it there.

Good test scores are nice, but I built this CRM to run real invite lists. Next, I pushed the rewritten marketer question into the live database to see what actually changed.

## What it changed in the real CRM

Swapping the rewritten marketing question into my live CRM cut about 1,700 false positives (people wrongly tagged as marketers) and dropped Jev's unsure pile by more than half.

I updated the prompt in my live CRM and re-ran all 13,146 contacts.

![Before and after chart of running the rewritten marketer question across the 13,000-person CRM: people tagged as marketers dropped from 6,410 to 4,708, Jev unsure calls dropped from 1,480 to 622, and founders tagged as marketers fell to 42 out of more than 2,100](/blog/decision-model-evals-with-jev/img/crm-impact-before-after.png)

- People tagged as marketers: **6,410 → 4,708**
- People Jev was unsure about: **1,480 → 622**
- Founders tagged as marketers: down to 42, out of more than 2,100

About 1,700 people who were never marketers had been floating to the top of my invite lists. That's the actual cost of a lazy question.

Tightening the wording worked on my main questions, and the investor question had even hit 100% on the regular sample. That looked almost too clean, so I went looking for the contacts most likely to break it.

## The one that took three tries

On a dedicated trick set of 30 venture capital firm titles, all three models started at 46% to 64% accuracy and took three tries, plus fixing four of my own labels, to reach 68% to 71%.

On a random slice of my LinkedIn network, the investor question was easy because almost nobody works at a venture capital (VC) fund, and the few who do have obvious titles. To really stress-test it, I built a small 30-person edge-case set out of murky titles at VC firms: "Operating Partner," "Partner, New Media," and "Head of Marketing."

On my original question, the models scored between 46% and 64%. Basically a coin flip. My first rewrite ("investing is their main job") barely moved it.

So I looked at my own labels again. I had marked one Operating Partner as an investor and another, same firm, same title, as not. I didn't know what I meant yet.

What I actually want is people whose full-time job is making investments: general partners (GPs), partners, and principals. Operating partners (who advise portfolio companies rather than write checks) don't count. Neither does the marketing team at a fund, even when the title says Partner. I fixed four of my own labels, wrote that exact rule down, and ran it a third time.

All three models landed between 68% and 71%. Better, though still my weakest question. The misses that are left are small firms where I can't tell from the job title either.

At that point, I had cleaned up the marketer, leader, AI company, and investor questions. I had one messy filter left in the CRM, and trying to fix it taught me a completely different lesson.

## The question I didn't need a model for

Putting plain rules on existing CRM columns ahead of a decision model jumped accuracy on employer type (what kind of place someone works) from 67% to 81% and handled 56% of my database without calling an AI model at all.

The last vague question in my CRM was: "Does this person work in-house at a company that sells its own product?" (meaning directly for a product company, rather than at an agency serving clients).

Before rewriting it, I checked what it was actually doing. Across 12,400 people, "in-house" just meant "not an agency" 95% of the time. I had three separate yes/no questions (in-house, agency, and software company) that were all asking the same underlying thing from different angles: what kind of place does this person work?

So I replaced all three with one multiple-choice question with seven options: software company, non-software product company, agency, investor, media, public sector, or independent.

I hand-labeled 100 people across those seven categories. All three models scored about the same:

| Model | Picked the right one of seven |
|---|---|
| Jev 1.14 | 67% |
| Gemini Decision 2 | 66% |
| GPT-6 Luna | 65% |
| Jev 1.16[^1] | 65% |

Not great. Then I read the misses, and I felt a little silly.

I had marked 21 people as "independent." One-person consultancies, mostly. Things like "Dahlin SEO Agency" with exactly one employee. The models called nearly every one of them an agency, which is fair, because that's what the company page says.

But I already had the employee count. It was sitting right there in a column.

A company with three or fewer people is somebody working for themselves. No model required.

That got me wondering what else was already sitting in a column. LinkedIn gives every company an industry label. "Software Development" is a software company. "Marketing Services" is an agency. "Airlines and Aviation" is neither.

So I wrote a plain rule: check the employee count and the LinkedIn industry label, with no AI model at all. On the first 74 people I'd labeled, that plain rule scored 78%. It beat all three paid models.

The rule isn't perfect. LinkedIn files Vibe.co under "Advertising Services" even though it's ad software. Deel is listed under "Human Resources Services" even though it's HR and payroll software. Anything under "Financial Services" could be a traditional bank or a fintech startup. And a third of my contacts have no company data at all.

That's where the decision model earns its keep. So the version I shipped runs in this order:

1. If the company has three or fewer people, mark them independent.
2. If the LinkedIn industry label is clear, use it.
3. If the label is one of the misleading ones, or there's no company data, ask the model.

**On all 100 labeled people, that combination scores 81%.** That's against 67% for the best model on its own.

![Two-panel comparison chart showing rules-first plus model-second beating every standalone model on employer type (81% vs 65% to 67%) and lifting derived CRM filters: in-house to 90%, agency to 90%, and software company to 86%, while handling 56% of the CRM without calling a model. Jev 1.16 scored 65% on employer type.](/blog/decision-model-evals-with-jev/img/rules-first-vs-model-only.png)

It also improved all three filters I started with:

| Filter | Asked as its own yes/no question | Rules first, model second |
|---|---|---|
| In-house | 79% to 86% | 90% |
| Agency | 71% to 74% | 90% |
| Software company | 79% to 85% | 86% |

In my live CRM, plain rules now decide 56% of people without calling an AI model at all. About 1,860 people moved into "independent," most of whom had been miscounted as agencies or as in-house employees somewhere.

Honest caveats: I wrote the rule after looking at my first 74 labels, and 100 people is a small test. The 81% includes 26 people the rule had never seen, which is some comfort, though I'd want a few hundred before I bragged about it.

The lesson, though, I'm confident in. **Before you ask a model, check whether a column you already have answers the question.** I'd done this once before without noticing: I used to have a "creator with an audience" question, and replaced it with "has more than 10,000 followers." Same idea. A number I already had beat a judgment call.

Models are for judgment calls. A surprising amount of what I was asking them wasn't one.

Watching plain column rules beat three paid AI models left me with a nagging question: did I need to pay for any of this?

## How far can you get for $0?

Combining all 1,061 yes/no labels from my tests, Perplexity's free decision model (Decider V1.3) scored 95.7%, practically tying Jev (95.8%) and finishing well ahead of plain keyword rules (93.3%) and the 79.0% you'd get by always guessing the most common answer.

To find out what $0 could buy, I added two new contestants to the test: a free decision model from [Perplexity](https://www.perplexity.ai/) on OpenRouter (Decider V1.3, the full model, not Decider Flash), and a set of simple text-matching rules (sometimes called regex) with no AI model at all. The rules were dumb on purpose: "title contains marketing, isn't a founder or a salesperson," or "title says Head of, Director, VP, or CMO."

To keep the accuracy numbers honest, I also calculated a guessing baseline: the score you'd get if you ignored every profile and simply guessed the most common answer for each question. For example, almost nobody in my network is a full-time investor, so blindly guessing "no" on that question is right 99% of the time. Across all 1,061 yes/no labels combined, dumb guessing still gets you 79.0%.

Here is every yes/no question I labeled, combined into one scorecard of 1,061 labels. This is pooled accuracy: every label from every question and test set goes into one pile, and each model gets one score for the whole pile.

![Horizontal bar chart comparing pooled accuracy across 1,061 yes/no labels and cost per 1,000 people: majority-class guess 79.0% ($0), rules only 93.3% ($0), Gemini Decision 2 94.8% ($0.12), Perplexity free 95.7% ($0), Jev 1.14 95.8% ($0.06), and GPT-6 Luna 96.0% ($0.19). Jev 1.16 scored 96.3% at $0.03.](/blog/decision-model-evals-with-jev/img/free-vs-paid-accuracy.png)

| Approach | Accuracy | Cost per 1,000 people |
|---|---|---|
| Always guess the common answer | 79.0% | $0 |
| Rules, no model | 93.3% | $0 |
| Perplexity (free) | 95.7% | $0 |
| Jev 1.14 | 95.8% | $0.06 |
| Jev 1.16[^1] | 96.3% | $0.03 |
| Gemini Decision 2 | 94.8% | $0.12 |
| GPT-6 Luna | 96.0% | $0.19 |

Yuck. The free model tied the one I pay for.

The free model does have a catch, and it's speed.

In my own runs, Perplexity's typical (median) response time was 254 milliseconds (about a quarter of a second), right between Jev (181 ms) and Gemini (279 ms). Fine. But my runs were a few thousand requests on a quiet afternoon.

[OpenRouter](https://openrouter.ai/perplexity/pplx-decider-v1.3:free) publishes live response times (latency) for every model across all of its users, and that tells a different story. Here's what it showed over a 30-minute window on December 17:

| Model | Median | Slowest 10% | Slowest 1% |
|---|---|---|---|
| Jev 1.14 | 74 to 77 ms | 175 to 208 ms | 310 to 340 ms |
| Jev 1.16[^1] (December 18 reading) | 131 ms | 200 ms | 336 ms |
| GPT-6 Luna | 247 ms | 451 ms | 1.1 s |
| Gemini Decision 2 | 142 to 327 ms | 0.7 to 1.0 s | 1.9 to 2.5 s |
| Perplexity Decider V1.3 (free) | 601 ms | 2.7 s | 20.8 s |

(Jev and Gemini each run on two hosting providers on OpenRouter, so those numbers show the range across both.)

In that window, one in a hundred Perplexity requests took over 20 seconds. Jev's slowest 1% took a third of a second.

I checked the same stats again the next day (December 18) and got a different picture. Perplexity's slowest 1% took about 1 second, and Jev's took about two thirds of a second. So the 20-second number was one bad half hour, not the norm. The free tier swings a lot from one hour to the next. Jev stayed under a second both times.

For a one-off job, who cares. Scoring 13,000 people overnight works at either speed. For anything live, where a new contact gets scored the moment they show up, a wait that might be 1 second or might be 20 is a real problem.

Two more things worth knowing. Decider V1.3 is only free through OpenRouter. If that gets throttled (slowed down or rate-limited under heavy traffic), Perplexity [sells the same model on its own API](https://docs.perplexity.ai/getting-started/pricing) for $0.02 per million input tokens, less than half of Jev 1.14's $0.042. (When I first published this, I said there was no paid version. There is.)

I also ran Decider on about a third as many requests as the paid models, so I trust its numbers a little less.

So the free model is as accurate as the paid ones. What the $0.06 per thousand people buys you is speed you can count on.

Once I started questioning what I was paying for, I noticed something else I'd never checked: how much profile data I was stuffing into every single request.

## Does more profile data help?

Sending a person's full enriched profile only added about one percentage point of accuracy over sending just name, title, and employer, and career history didn't help a single question.

For every contact, my CRM was sending four chunks of text to the model: current title, LinkedIn headline and bio, full career history, and facts about their employer. I'd never checked which pieces earned their spot.

So I ran what's called an ablation test, where you change one input at a time to see what each one is worth. I started with just name, title, and employer, then added one layer of profile data at a time across five runs to see which fields actually improved accuracy and which were dead weight. (I ran one pass per layer across 1,003 of my yes/no labels, so treat differences under a point as noise.)

![Line chart of pooled accuracy on 1,003 yes/no labels as profile data is added in five steps: Jev 1.14 goes from 95.7% to 96.8% with a dip to 94.9% when career history is added, GPT-6 Luna from 94.9% to 96.8%, Perplexity free from 95.5% to 96.5%, and Gemini Decision 2 from 95.0% to 95.6%. Jev 1.16 goes from 96.4% to 97.3% with no dip.](/blog/decision-model-evals-with-jev/img/profile-data-ablation.png)

| What the model sees | Jev 1.14 | GPT-6 | Gemini | Perplexity | Jev 1.16[^1] |
|---|---|---|---|---|---|
| Name, title, employer | 95.7% | 94.9% | 95.0% | 95.5% | 96.4% |
| + headline and bio | 95.9% | 95.0% | 95.7% | 96.5% | 96.6% |
| + career history | 94.9% | 94.8% | 95.8% | 96.7% | 96.8% |
| + company facts | 96.4% | 96.0% | 95.5% | 96.7% | 96.8% |
| Everything | 96.8% | 96.8% | 95.6% | 96.5% | 97.3% |

One point. The entire enriched profile is worth about one percentage point over a name, title, and company.

It does depend on the question, though:

- **Marketer, leader, investor:** title only is as good as sending everything. For marketing leader, extra data actually made two of the four models worse by about 2 points and helped only one. The answer is in the title.
- **Software company:** title only landed at 70% to 89%. The bio helped, and company facts finished the job at 90%.
- **AI company:** company facts were worth 2 to 4 points. Nothing else moved it.
- **Career history earned nothing.** It's the longest field I send, and it didn't help a single question I ask today. On Jev, it actually cost a point.

Sending less text is also about a third cheaper ($0.036 vs. $0.056 per 1,000 people on Jev). That barely registers at my list size, though it adds up fast if you're scoring millions of rows.

So the fields that earned their spot are the job title for questions about the person, and company facts for questions about the company. Which, written down, sounds extremely obvious. I still had to run 4,800 requests to believe it.

That wrapped up every experiment I wanted to run. Next, I pulled the actual OpenRouter receipts and timing logs to see what the whole week cost and how the models behaved under the hood.

## Cost, speed, and model quirks

Running all 29,460 eval requests across the entire week cost $2.73 total on OpenRouter with zero failures, and scoring my whole 13,146-person CRM once costs $0.74 on Jev ($0 on Perplexity's free model or plain rules).

Every number below is what OpenRouter actually billed, read straight from the saved response of every request.

![Side-by-side horizontal bar chart of cost per 1,000 people and median latency across all seven CRM questions: Perplexity free costs $0 at 254 ms, Jev 1.14 costs $0.056 at 181 ms, Gemini Decision 2 costs $0.123 at 279 ms, and GPT-6 Luna costs $0.195 at 314 ms. Jev 1.16 costs $0.028 at 172 ms.](/blog/decision-model-evals-with-jev/img/cost-and-speed.png)

Asking all seven questions in a single request per person across all 13,146 contacts:

| Model | Cost per 1,000 | Whole list (13,146) | Median response |
|---|---|---|---|
| Rules only, no model | $0 | $0 | Instant |
| Perplexity (free) | $0 | $0 | 254 ms |
| Jev 1.14 | $0.056 | **$0.74** | 181 ms |
| Jev 1.16[^1] | $0.028 | $0.37 | 172 ms |
| Gemini Decision 2 | $0.123 | $1.62 | 279 ms |
| GPT-6 Luna | $0.195 | $2.57 | 314 ms |

At 181 milliseconds (under a fifth of a second per contact), Jev was the fastest option in my runs by a comfortable margin.

Here is what the entire week of experiments cost on OpenRouter:

![Stacked horizontal bar chart of OpenRouter spend by experiment, split by model, totaling $2.73 across 29,460 requests: rewording rounds $1.72, first comparison $0.44, profile data $0.39, kind of employer $0.19, and the free Perplexity model $0.00](/blog/decision-model-evals-with-jev/img/weekly-cost-by-experiment.png)

| Experiment | Requests | Jev | Gemini | GPT-6 | Perplexity | Total |
|---|---|---|---|---|---|---|
| First comparison, original wording | 5,130 | $0.07 | $0.13 | $0.24 | - | $0.44 |
| Rewording rounds (5 rewrites, 4 sets) | 14,580 | $0.26 | $0.55 | $0.91 | - | $1.72 |
| Kind of employer (multiple choice) | 2,970 | $0.04 | $0.07 | $0.07 | - | $0.19 |
| Free model on every question | 1,980 | - | - | - | $0.00 | $0.00 |
| Profile data test (field by field) | 4,800 | $0.06 | $0.12 | $0.21 | $0.00 | $0.39 |
| **Total** | **29,460** | **$0.42** | **$0.88** | **$1.43** | **$0.00** | **$2.73** |

A few practical numbers that make iterating easy:

- **Testing one rewrite across everything costs ~37 cents.** Running all four test sets (330 people, three passes each) on all three paid models runs about $0.37 and takes a few minutes. The rewording rounds made up 63% of my whole research bill.
- **Re-scoring the live CRM is cheap.** I re-scored all 13,146 contacts about six times this week as the questions changed (roughly $4.50 total at Jev's OpenRouter rate). A new contact costs about $0.00006, or roughly six cents per thousand.
- **Profile size drives cost more than question count.** Asking three questions costs $0.036 per 1,000 people and asking seven costs $0.056. Sending only name, title, and employer drops Jev to $0.036 per 1,000 ($0.47 for the whole list) while giving up about one point of accuracy.

Two caveats on billing: my live CRM calls Jev directly at TypeSafe rather than through OpenRouter (the whole-list table uses OpenRouter's rate for the same model), and these totals cover model calls only, not the separate Firecrawl and Deepline credits spent enriching profiles.

Two behavioral quirks I also noticed across the runs:

- **Consistency.** Across three identical passes per question, Gemini and GPT-6 never changed their answer. Jev flipped on 1% to 2% of people.
- **Confidence.** GPT-6 almost never says "unsure." That sounds good until you check its math: when GPT-6 said it was 80%+ sure on the vague question, it was right 82% of the time. Jev hedges more often, and once the question was clear, its stated confidence lined up with reality about as well as anyone's.

With accuracy, cost, speed, and quirks all on the table, it was time to make a call.

## Jev 1.16: the same tests, rerun

TypeSafe released Jev 1.16 on December 16, after I'd finished everything above. I ran it through every test in this post, finishing on December 20: the original wordings, all five rewrites, the multiple-choice question, and the profile data test. In total that was 8,240 requests for $0.20, with zero failures.

The short version is that 1.16 is the same model for my purposes, at half the price.

- **Half the cost.** $0.028 per 1,000 people against $0.056 for Jev 1.14. Scoring my whole list drops from $0.74 to $0.37.
- **Same accuracy on clear questions.** 99% on the rewritten marketer question (1.14 got 98%), and 96.3% across all 1,061 yes/no labels (1.14 got 95.8%). Half a point on a test this size is noise.
- **A little worse on vague questions.** 79% on the original marketer question (1.14 got 81%), and 68% on the original "leads marketing" question (1.14 got 75%). So the lesson of this post holds even more for the newer version: write the rule down.
- **No dip from career history.** Jev 1.14 lost a point when I added career history to the profile. Jev 1.16 didn't. It went from 96.4% with only a name, title and employer to 97.3% with everything.
- **Same speed.** A median of 172 ms across my full list, against 181 ms for 1.14.
- **Same flip rate.** It changed its answer between identical passes on 0% to 2.5% of people, about the same as 1.14.

One more check. The "leads marketing" question is the one that took three tries, and on the 80 unseen people Jev 1.16 went from 57% with the original wording to 76% after the first rewrite and 92% with the final one. Jev 1.14 scored 96% on that last step. That's a gap of two people out of 51 with a label, so I wouldn't read much into it.

I left the story above as it was, since Jev 1.14 is the model I actually ran that week. The charts now show both versions, except two that describe the original week: the changes in my live CRM, and what the week cost. The ranges for the "leads marketing" question now cover all four models, which is why its low end dropped from 69% to 57%.

## So which one am I keeping?

I'm keeping Jev for the live CRM, paired with plain rules up front, because once my questions were clear it tied or led on accuracy, costs $0.74 to re-score the whole database, runs the fastest at 181 ms median, and is already wired in directly at TypeSafe.

If I were starting from scratch on OpenRouter today, I'd test Perplexity's free decision model (Decider V1.3) first for batch jobs (it hit 95.7% across 1,061 labels for $0) and put plain column rules ahead of whatever model I picked.

And I'd be lying if I said round one didn't matter: **if your questions are a little vague, Jev will fall short of the other two paid models.** It takes you literally. Gemini was the best mind reader of the bunch by a wide margin, and if I knew I'd never go back and tighten my questions, I'd pick Gemini.

I'd rather just write better questions.

If you want a straight side-by-side breakdown of how these four stack up on accuracy, cost at scale, and live speed, I also put together a [Jev vs. Gemini Decision 2 vs. GPT-6 Luna vs. Perplexity Decider comparison](https://nicklafferty.com/blog/jev-vs-gemini-vs-openai-decision-models/) on my personal blog.

## Best practices for decision model evals

If you only take one thing from this post, take this: most eval gains come from tightening your rules and skipping the AI model when a plain data column already has the answer. Swapping models did very little.

After running 29,460 requests across four models and rewriting almost every question in my CRM, here's the playbook I'd use next time:

1. **Check your existing columns before calling a model.** Headcount, follower count, and clean industry labels beat all three paid models on employer type (78% vs. 65% to 67%) and now handle 56% of my CRM without calling an AI model. Save models for real judgment calls.
2. **Benchmark a free model and plain rules first.** Perplexity's free decision model on OpenRouter (Decider V1.3) hit 95.7% across 1,061 labels (virtually tied with Jev at 95.8%), and simple keyword rules hit 93.3% for $0. Always know what you're actually paying for.
3. **Write the rule down before you label.** If you can't explain your rule in two sentences, the model can't follow it either. Spelling out which marketing titles count and which don't moved Jev from 81% to 98%.
4. **Read the errors, one by one.** A single accuracy score won't tell you a question is vague or overlaps with another filter. Twenty misses that all look the same will.
5. **Assume your own answer key has mistakes.** Mine had 11 across my first 885 rows (plus four more on VC titles). Run more than one model and audit every row where they all confidently disagree with you.
6. **Re-test on unseen people and trim the fields you send.** My first rewrite of the marketing leader question hit 89% to 92% on the set I tuned it on, then dropped to 76% to 84% on 80 unseen contacts. And sending career history added nothing, while the full profile cost about 50% more than just name, title, and employer.

## Wrapping up

The model comparison is what I set out to do, but the real finding was that my first eval measured my own sloppiness as much as it measured the models.

Most of the accuracy jump came from two unglamorous fixes: checking whether a column I already had could answer the question, and writing down the exact rule I had in my head for the judgment calls that were left.

The whole week of experiments cost $2.73 across 29,460 requests and an afternoon of pressing Y and N. Cheap lesson.

If you've run evals like this and landed somewhere different, come talk about it at one of our [NYC events](https://growthcircuit.club/events) or reply to any issue of the [Growth Circuit newsletter](https://growthcircuit.club/newsletter). I'd love to compare notes.

Update, December 18: I've since run 42 decision models through the same tests, plus four public datasets. The full leaderboard is on my site: [I benchmarked 42 AI decision models](https://nicklafferty.com/blog/decision-model-benchmark/).

Nick

## FAQ

### How much did it cost to run this decision model eval?

Running all 29,460 eval requests across Jev 1.14, Gemini Decision 2, GPT-6 Luna Decisions, and Perplexity's free decision model (Decider V1.3) cost $2.73 total on OpenRouter with zero failed requests, and testing one new prompt wording across all four test sets and all three paid models costs about $0.37. Scoring the full 13,146-person CRM once (all seven questions in a single request per person) costs $0 on plain rules or Perplexity's free model, $0.74 on Jev ($0.056 per 1,000), $1.62 on Gemini Decision 2 ($0.123 per 1,000), and $2.57 on GPT-6 Luna ($0.195 per 1,000).

### Why did Jev lose in round one and win in round two?

Jev takes questions literally. When the original question only asked whether someone had a "marketing or growth role," Jev said yes to 77% of people (including agency founders, GTM engineers, and business development leaders) and scored 81% against my stricter mental rule, while Gemini Decision 2 guessed my intent more often at 91%. Once the question spelled out which marketing disciplines count and which roles to exclude, Jev jumped to 98% and all three models landed between 96% and 98% on 80 unseen contacts.

### How do you catch mistakes in your own hand-labeled eval set?

Run more than one model on the same rows and check every case where all models confidently disagree with your label. Across the first 885 blind labels in this eval, auditing unanimous model disagreements caught 11 mistakes in my answer key, including marking a Head of Product Marketing as not a marketer and tagging three software startups as not software.

### When should you pick Gemini Decision 2 over Jev 1.14?

Pick Gemini Decision 2 if your questions will stay loose and you want a model that guesses unstated intent, since it beat Jev 91% to 81% on the vague question and never flipped answers across three trials. Pick Jev 1.14 if you're willing to write explicit rules, since it matched or led the other models once the question was clear while running faster (181 ms median) and at less than half the cost ($0.056 per 1,000 people).

### When should you use rules instead of a decision model?

Use plain rules whenever an existing data column already answers the question cleanly, and only fall back to a decision model for ambiguous or missing rows. On employer type across 100 labeled contacts, checking headcount (three or fewer employees as independent) and clear LinkedIn industry labels first before calling a model raised 7-way accuracy from 67% to 81%, lifted the agency filter to 90%, and decided 56% of the CRM without calling a model.

### How well did Perplexity's free decision model perform compared with paid models?

Across 1,061 pooled yes/no labels (every hand-graded answer from every question, counted together), Perplexity's free decision model on OpenRouter (Decider V1.3) scored 95.7% at $0 cost, virtually tying Jev 1.14 (95.8% at $0.056 per 1,000 people) and GPT-6 Luna (96.0% at $0.195 per 1,000) while edging out Gemini Decision 2 (94.8% at $0.123 per 1,000). Simple keyword rules with no model scored 93.3%, compared with a 79.0% baseline for always guessing the most common answer.

[^1]: Added December 20. Jev 1.16 came out on December 16, after the original tests. I reran every test in this post on it with the same people, the same answer key and the same wording. The charts were redrawn to include it.

