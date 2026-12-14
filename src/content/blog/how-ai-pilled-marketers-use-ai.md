---
title: "How AI is splitting marketing into builders and tastemakers"
description: "We surveyed 49 AI-heavy marketers and founders and compared the results with 17 interviews on The Marketing Engineer Podcast. 84% build tools or agents, 50% live in a terminal over chat, and only 27% put writing copy in their top three."
publishDate: 2026-12-14
updatedDate: 2026-12-14
authors: [nick]
featured: true
category: Research
---

Most conversations about AI in marketing are still stuck two years in the past, debating whether ChatGPT writes decent blog posts or saves time on subject lines. That doesn't look anything like the marketing teams I talk to every week.

Here is what is actually happening: AI is splitting the marketing function into two distinct layers, an engineering layer (code, terminals, scheduled agents, shared repos) and a taste layer (positioning, creative calls, editorial judgment). Everything in the middle, the manual campaign coordination, the reporting glue, the generic content mill, is getting hollowed out.

To test whether what I keep hearing on [The Marketing Engineer Podcast](https://marketingengineerpodcast.com/) shows up in the numbers, I surveyed 49 marketers, founders, and operators in my network between November 21 and December 14, 2026. Paired with 17+ interviews from the podcast, the data tells a pretty clear story: the best marketers stopped treating AI as a writing assistant and started treating it as infrastructure.

<figure class="blog-infographic">
  <img src="/blog/how-ai-pilled-marketers-use-ai/img/infographic.png" alt="Growth Circuit infographic summarizing the cleaned N=40 marketer AI survey and 17 podcast interviews: 93% build tools or agents, 80% pick building tools vs 25% writing copy, 78% use Claude, 50% work in a terminal vs 40% in chat, 74% of teams have an AI builder, 47% use a version-controlled Git repo, 17 of 20 leads hired fewer or cut headcount, and 85% feel more pressure while 60% stay optimistic." width="576" height="1024" loading="eager" />
</figure>

## Disclosures and how to read this sample

<aside class="section-takeaway">
  <p class="section-takeaway-label">Sample note</p>
  <p>This is a small, self-selected sample of 49 heavy AI users in my network (90% use AI several times a day), not a random survey of marketers in general. Treat it as a look at early adopters, with raw counts next to every percentage.</p>
</aside>

A few disclosures upfront so you know where the data and podcast evidence come from:

- I'm Founding Marketing Engineer and Head of Growth Marketing at [Profound](https://www.tryprofound.com/). I host [The Marketing Engineer Podcast](https://marketingengineerpodcast.com/) (Profound's show), and I shared this survey in Profound's weekly Marketing Engineer job board roundup on LinkedIn.
- Growth Circuit is my community, co-run with Lucy Hoyle. Most responses came through Growth Circuit: 28 of 49 real responses arrived via our newsletter (13), a December 3 email to about 547 subscribers (9), the website banner (5), or our welcome email (1). Another 11 came from LinkedIn, and 10 came from untagged links.
- The Tally form offered a $100 gift card for any named quote I publish. That attracted a short burst of low-effort entries right after the LinkedIn post. Two respondents are existing project contacts and are included in the counts.

Because of those low-effort entries, we report two bases throughout this piece: **all real (`N=49`)**, which removes only my internal test entry, and **cleaned (`N=40`)**, which also removes 1 confirmed repeat submission and 8 low-effort or gift-card-style entries. Seven of the eight detailed charts below use `N=49`, with cleaned counts noted in parentheses. One chart (where AI work happens) uses `N=40` because it is the only finding the cleaning rule flips. Of the 49 real respondents, 34 work in marketing, growth, or product marketing, and 29 are in the NYC metro area (4 SF Bay Area, 8 elsewhere in the US, 8 outside the US), so I'm making no geographic comparisons.

## Shift 1: Marketers stopped using AI for copy and started using it for infrastructure

<aside class="section-takeaway">
  <p class="section-takeaway-label">Key takeaway</p>
  <p>84% of respondents (41 of 49) build tools, automations, or agents with AI, and 76% put building tools in their top three AI uses. Writing copy finished fifth at just 27%.</p>
</aside>

Nearly half of the sample, 24 of 49 (49%), already runs agents on a schedule without manual intervention. Only 3 of 49 (6%) mainly just ask a chatbot questions, and 5 (10%) stop at reusing saved prompts. On the cleaned base (`N=40`), those builder numbers climb to 37 of 40 (93%) building with AI and 24 of 40 (60%) running scheduled agents.

![Horizontal bar chart showing AI user maturity among 49 respondents: 49% run scheduled agents, 35% build tools with AI, 10% reuse saved prompts, and 6% just chat](/blog/how-ai-pilled-marketers-use-ai/img/1-ai-user-type.png)

That doesn't mean half of all marketers run cron-scheduled agents. It shows what happens once a marketer gets past the novelty phase: they stop chatting and start shipping background systems.

Look at what they actually point AI at. When asked to pick up to three areas where AI does most of their work, **building tools or automations** finished first at 37 of 49 (76%; cleaned: 32 of 40, 80%). **Data and analysis** took second at 32 of 49 (65%), followed by **research** at 21 of 49 (43%) and **strategy and planning** at 20 of 49 (41%). **Writing copy** landed in fifth place at 13 of 49 (27%; cleaned: 10 of 40, 25%), barely ahead of images, video, or creative (20%) and summarizing meetings or docs (18%).

![Horizontal bar chart showing where AI does most of the work with up to 3 picks each across 49 respondents: 76% building tools or automations, 65% data and analysis, 43% research, 41% strategy and planning, 27% writing copy, 20% images, video or creative, and 18% summarizing meetings or docs](/blog/how-ai-pilled-marketers-use-ai/img/2-what-ai-does.png)

That gap (76% building tools vs. 27% writing copy) blows up the lazy assumption that AI in marketing is a copywriting story. On The Marketing Engineer Podcast, [Luke Harries](https://www.youtube.com/watch?v=P-BuXyQZMi4&t=1987), Head of Growth at ElevenLabs, noted that readers now have an almost allergic reaction to anything that smells machine-written. Models work well for generating angles, while the bigger return comes from moving repetitive ops onto background systems:

[![Quote card from Luke Harries, Head of Growth at ElevenLabs: Copywriting tools were actually best at the ideas for the copywriting rather than the final text. I rarely read AI copy where I'm like, This is great.](/blog/how-ai-pilled-marketers-use-ai/img/quote-luke-harries.png)](https://www.youtube.com/watch?v=P-BuXyQZMi4&t=1987)

Experienced operators figured this out fast. Letting an LLM write your final blog post or outbound email creates generic filler you end up rewriting anyway. Pointing agents at the operational plumbing underneath (scraping and scoring event lists, auditing 50 existing articles against brand rules, synthesizing multi-source reporting, prototyping landing pages) saves hours every week without watering down how your brand sounds.

Other builders on the show described the same shift into tooling:

- [Matt Henderson](https://www.youtube.com/watch?v=ZwfYEf_SqAk&t=807) at Sentry told me roughly 40% of his time now goes into building: "Building tooling, building skills, updating our website with AI. Things that I can do to help smooth some of the processes out or eliminate some of the frustrations that we have as a team that are just in our way."
- [Aaron Lu](https://www.youtube.com/watch?v=ZsGuZl-IwIs&t=803) at Notion pointed out that the real operational judgment isn't throwing an agent at everything: "What I think the future holds for us is the ability to discern when you actually need an agent to do the work versus when you want to run a cron job or script."

## Shift 2: The terminal is replacing both the chat window and the SaaS UI

<aside class="section-takeaway">
  <p class="section-takeaway-label">Key takeaway</p>
  <p>On the cleaned base (N=40), coding agents and terminals beat chat apps 50% to 40% as the primary AI workspace, while embedded SaaS AI (5%) and visual workflow builders (3%) barely register. Claude leads all model families at 65% (78% cleaned).</p>
</aside>

Once you remove the low-effort submissions, exactly half of respondents, 20 of 40 (50%), do most of their AI work inside a coding agent or terminal like Claude Code, Codex, Cursor, or Devin, ahead of chat apps at 16 of 40 (40%).

![Horizontal bar chart titled Terminal > Chat based on 40 cleaned responses: 50% work primarily in a coding agent or terminal, 40% in a chat app, 5% built into existing tools, 3% in workflow builders like Clay, n8n, or Zapier, and 3% in their own scripts or the API](/blog/how-ai-pilled-marketers-use-ai/img/4-where-ai-work-happens.png)

To be completely transparent on why this chart uses the cleaned base: across all 49 real responses, chat apps still lead slightly at 22 (45%) to 20 (41%). Of the 9 entries the cleaning rule removed, 6 chose a chat app and zero chose a coding agent. Even on the raw base, more than 4 in 10 respondents living in a terminal instead of a browser chat window would have sounded absurd two years ago.

What sits at the bottom of that chart is just as telling as what sits at the top. On the cleaned base, only 2 of 40 (5%) do most of their AI work inside AI features bolted onto existing tools (Microsoft Copilot, Notion AI, Google Workspace), and only 1 of 40 (3%) primarily lives in drag-and-drop workflow builders like Clay, n8n, or Zapier.

At Gamma, where [Ravish Agrawal](https://www.youtube.com/watch?v=XBTE3GyD7GU&t=307) runs growth marketing as a one-person function at 100 million users, he stopped clicking through individual dashboards altogether. Everything connects through Claude and MCPs so his channel data and internal data can actually talk to each other:

[![Quote card from Ravish Agrawal, Head of Growth Marketing at Gamma: Every tool I use, I have actually stopped using them in their UI.](/blog/how-ai-pilled-marketers-use-ai/img/quote-ravish-agrawal.png)](https://www.youtube.com/watch?v=XBTE3GyD7GU&t=307)

That move from browser tabs into code also explains the model breakdown. Anthropic's Claude is the go-to model family for 32 of 49 respondents (65%), beating OpenAI's GPT (10 of 49, 20%) by more than three to one, with xAI (Grok) at 5 (10%) and Google (Gemini) at 2 (4%). On the cleaned base, Claude climbs to 31 of 40 (78%), OpenAI drops to 6 (15%), xAI sits at 3 (8%), and Gemini is at zero.

![Horizontal bar chart of primary model family across 49 respondents: Anthropic Claude 65%, OpenAI GPT 20%, xAI Grok 10%, and Google Gemini 4%](/blog/how-ai-pilled-marketers-use-ai/img/3-model-family.png)

Once marketing work moves into a coding agent, marketers default to the model that writes and edits code reliably. [Matt Swulinski](https://www.youtube.com/watch?v=T8o96yHj0WU&t=537), Head of Growth at Wispr Flow, built his team's entire AI Marketing OS out of VS Code and markdown files so he can spin up parallel terminal sessions, see where context is pulled from, and inspect every file change in real time:

[![Quote card from Matt Swulinski, Head of Growth at Wispr Flow: Claude Code in the terminal is where all of this starts.](/blog/how-ai-pilled-marketers-use-ai/img/quote-matt-swulinski.png)](https://www.youtube.com/watch?v=T8o96yHj0WU&t=537)

Marketers going deep on AI are skipping both the bolted-on sidebar buttons and the brittle 40-node visual workflow canvases. Plain code, markdown, MCPs, and Git repos are faster to debug, easier to version, and way more durable when an API or prompt needs to change.

## Shift 3: Marketing org charts are compressing around an internal builder

<aside class="section-takeaway">
  <p class="section-takeaway-label">Key takeaway</p>
  <p>79% of respondents on teams (34 of 43) have a dedicated AI builder (49% say it is them), 47% store prompts in a version-controlled repo, and 22 of 28 team leads hired fewer people or cut headcount because of AI (17 of 20 cleaned, directional).</p>
</aside>

Among the 43 respondents working on a team, 21 (49%; cleaned: 17 of 34, 50%) say they are the team's AI builder, another 13 (30%) say someone else holds that role, 2 (5%) plan to hire or assign someone, and only 7 (16%) have nobody in that seat.

![Horizontal bar chart across 43 respondents on teams asking whether the team has a dedicated AI builder: 49% say Yes, that's me, 30% say Yes, someone else, 5% say No, but we plan to, and 16% say No](/blog/how-ai-pilled-marketers-use-ai/img/7-ai-builder-on-team.png)

"Marketing engineer" isn't a LinkedIn vanity title anymore. Whether the person's formal title is Marketing Engineer, Content Engineer, Head of Growth, or Enterprise Marketing Lead, half of the team respondents in this survey have already become the internal software builder for their marketing org.

You can see software engineering habits taking over how teams organize knowledge too:

- **Version-controlled prompt repos are now the #1 team pattern.** 20 of 43 team respondents (47%; cleaned: 16 of 34, 47%) store prompts and skills in a shared library or Git repo with version control. Only 9 (21%) still rely on a shared doc or drive, and 14 (33%) leave everyone on their own.
- **Shared company context beats individual silos.** 26 of 43 team respondents (60%; cleaned: 22 of 34, 65%) have their team's AI reading from one shared knowledge source, including 11 (26%; cleaned: 10 of 34, 29%) whose setup writes what it learns back into that source.

On the podcast, [Lucy Hoyle](https://www.youtube.com/watch?v=0ledpRF5LTI&t=855), Senior Content Engineer at Carta, explained why shared folders break down almost immediately once a marketing team starts building Claude skills at scale:

[![Quote card from Lucy Hoyle, Senior Content Engineer at Carta: We'd been using a shared Google Drive, but then you have version control issues. If someone updates a skill, you've got to update it again.](/blog/how-ai-pilled-marketers-use-ai/img/quote-lucy-hoyle.png)](https://www.youtube.com/watch?v=0ledpRF5LTI&t=855)

Inside much larger enterprises, that shared repo pattern is already standard infrastructure. [Andy McCutcheon](https://youtu.be/2XpMl9vIiJ0?t=1233), Marketing AI Lead at Block, described how Block runs a central GitHub agent monorepo where marketers contribute skills alongside engineering teams. [Holly Chen](https://www.youtube.com/watch?v=u7CVzssstQw&t=1334), VP of Growth Marketing at Samsara (where the team built 90 AI agents inside a $2B ARR org), keeps a shared repo of approved skills that ops and engineering push live, and [checks in interviews](https://www.youtube.com/watch?v=u7CVzssstQw&t=563) whether a marketer is still using AI as a personal thought partner or already building shareable workflow systems.

And yes, this is already showing up in headcount. We asked the 28 team leads, managers, and founders how AI affected hiring. Because that subgroup is under 30 responses, treat it as directional counts only: **22 of 28** hired fewer people than planned (15) or reduced headcount (7) because of AI, while 3 saw no change and 3 hired more. Every one of those 3 "hired more" answers came from the removed low-effort entries. On the cleaned base, it is **17 of 20** hiring fewer (10) or cutting headcount (7), 3 seeing no change, and **zero** hiring more.

The real story isn't sudden mass layoffs. It is quiet headcount compression. When one systems-minded marketer can ship the internal tools, event ops, reporting pipelines, and landing pages that used to take two extra hires or an agency retainer, companies simply stop opening the middle-layer reqs. [Matt Swulinski](https://www.youtube.com/watch?v=T8o96yHj0WU&t=1594) at Wispr Flow described that exact moment on the podcast: "We've had roles that were on the docket to be hired, and we've paused interviewing and hiring for them" because existing teammates were able to take on the extra scope with their shared AI system.

As [Reema Batta](https://www.youtube.com/watch?v=tYCdY1fIeDY&t=420), VP of Growth Marketing at Figma, framed it on the show, that internal builder doesn't have to come from engineering, they just have to think in systems:

[![Quote card from Reema Batta, VP of Growth Marketing at Figma: Fundamentally, marketing engineers are systems thinkers who can think end to end on how to solve multiple parallel problems at scale.](/blog/how-ai-pilled-marketers-use-ai/img/quote-reema-batta.png)](https://www.youtube.com/watch?v=tYCdY1fIeDY&t=420)

## Shift 4: Personal agents are normal now, until account trust gets in the way

<aside class="section-takeaway">
  <p class="section-takeaway-label">Key takeaway</p>
  <p>73% of respondents (36 of 49) already use a personal AI agent in some form, but 14% (7 of 49; 18% cleaned) refuse to trust one with their accounts and 8% (4 of 49) tried one and stopped.</p>
</aside>

Inside that 73%, more than half of the entire sample (26 of 49, or 53%) runs a personal agent for both work and personal tasks, 7 (14%) use one for personal tasks only, and 3 (6%) for work only. Another 2 respondents (4%) haven't started yet and want to.

![Horizontal bar chart of personal AI agent adoption across 49 respondents: 53% use one for work and personal tasks, 14% personal only, 6% work only, 8% tried one and stopped, 4% no but want to, and 14% won't trust one with their accounts](/blog/how-ai-pilled-marketers-use-ai/img/8-personal-agent.png)

Awareness is dead as a bottleneck. Almost everyone in this group knows personal agents exist and can spin one up. The actual ceiling right now is permissions and trust: giving an autonomous agent live write access to your inbox, CRM, calendar, or ad accounts still feels too risky for a real chunk of power users, and nearly 1 in 10 tried it and bounced off when reliability didn't hold up.

## Shift 5: High pressure and high optimism are two sides of the same split

<aside class="section-takeaway">
  <p class="section-takeaway-label">Key takeaway</p>
  <p>73% of respondents (36 of 49; 85% cleaned) feel more pressure to use AI than a year ago, yet 63% (31 of 49) still rate their career outlook 4 or 5 out of 5. Pressure feels like a tailwind when you own either the system or the taste call.</p>
</aside>

Look at the far right of the pressure chart. 31 of 49 (63%) say they feel **much more** pressure to use AI than a year ago, and another 5 (10%) say somewhat more. On the cleaned base, 30 of 40 (75%) feel much more pressure. Only 7 of 49 (14%) say pressure is about the same, and 6 (12%) feel less.

![Vertical bar chart showing change in pressure to use AI compared to a year ago across 49 respondents: 8% much less, 4% somewhat less, 14% about the same, 10% somewhat more, and 63% much more](/blog/how-ai-pilled-marketers-use-ai/img/5-pressure.png)

In most industries, a massive spike in workplace pressure shows up as burnout and pessimism. Here, nearly two-thirds of the sample lands on the optimistic side of the career scale: 18 of 49 (37%) rated their outlook a 4 and 13 (27%) rated it a 5 (mean score: 3.8). Another 13 (27%) sit in the middle at 3, and only 5 respondents (10%) rated their outlook a 1 or 2.

![Vertical bar chart of career optimism on a 1 to 5 scale across 49 respondents: 2% rated 1 very pessimistic, 8% rated 2, 27% rated 3, 37% rated 4, and 27% rated 5 very optimistic](/blog/how-ai-pilled-marketers-use-ai/img/6-optimism.png)

Why do extreme pressure and high optimism coexist? Because AI rewards the two ends of the split and squeezes the middle. Across the open-text answers (summarized at the theme level here rather than quoted verbatim, since we only publish survey quotes after confirming exact wording by email), **taste and editorial judgment** came up more than any other skill. When anyone can generate 30 creative hooks, a competitor teardown, or a working HTML prototype before lunch, production speed stops being impressive. The scarce skill is knowing what to cut, spotting when a model is confidently wrong, and keeping your brand from sounding like generic AI filler. [Luke Harries](https://www.youtube.com/watch?v=P-BuXyQZMi4&t=1542) said the exact same thing about hiring: they index on "the copywriting, the taste, the ideas, the agency, the ownership, the drive."

[Sam Richard](https://www.youtube.com/watch?v=x11ggQ59DAE&t=1883), Chief Revenue Officer at ngrok, framed shipping unedited AI output even more bluntly on the podcast:

[![Quote card from Sam Richard, Chief Revenue Officer at ngrok: It's rude from a manners perspective to just give someone very obviously AI-generated outputs without QA-ing them, double-checking them, and adding your own personal element to it.](/blog/how-ai-pilled-marketers-use-ai/img/quote-sam-richard.png)](https://www.youtube.com/watch?v=x11ggQ59DAE&t=1883)

Three other day-to-day shifts showed up repeatedly across the open-text responses:

- **Cognitive bandwidth replaced hours as the bottleneck.** Several operators described losing their old sense of capacity. The constraint isn't how many hours it takes to execute one campaign anymore; it's how many parallel agents, experiments, and review queues you can direct at once without dropping quality.
- **Marketers stopped waiting on engineering backlogs.** People across growth, content, and enterprise marketing talked about unblocking themselves, shipping internal tools, interactive demos, automated reporting, and AI search visibility workflows directly instead of filing Jira tickets and waiting a quarter.
- **Even the builders feel the strain.** This wasn't blind hype. Respondents flagged rising expectations to ship faster with smaller teams, the unglamorous change-management work of getting coworkers to actually adopt a new internal tool week after week, the weird isolation of talking to agents all day instead of teammates, and real anxiety from a few heavy automators about how quickly traditional white-collar roles are shrinking.

If you're the marketer who can build the workflow *and* make the taste call on what ships, rising AI pressure feels like a massive career tailwind. If your job was mostly moving information between SaaS tabs or producing average drafts, the floor is dropping out fast.

## What to do if you run a marketing team

<aside class="section-takeaway">
  <p class="section-takeaway-label">Bottom line</p>
  <p>Stop measuring AI adoption by seat licenses or how many drafts your team generates. Reorganize around the two layers that actually compound: shared infrastructure and human taste.</p>
</aside>

Four concrete moves follow directly from this data:

1. **Move prompts, skills, and context into a shared repo.** Nearly half of the teams here already version-control their AI workflows in Git and connect them to shared company knowledge. If your team is pasting prompts into private browser tabs, none of your learning compounds when someone finds a better way to work. As [Matt Swulinski](https://www.youtube.com/watch?v=T8o96yHj0WU) put it: "The number one piece of advice I would give is design the tools and the systems you build today to be multiplayer."
2. **Put a dedicated builder inside marketing.** Nearly four in five of these teams have an internal builder, and half the time it's a marketer who stepped up. Building a flashy Friday demo is easy; give someone explicit ownership of turning repetitive weekly ops into reliable tools the rest of the team actually uses.
3. **Change what you test in interviews.** As [Matt Swulinski](https://www.youtube.com/watch?v=T8o96yHj0WU&t=2019) put it on the podcast, "You can give anyone a chat window and they can talk to an AI." Test how candidates design feedback loops around a system, whether they've actually built something durable, and whether they can spot bad output immediately.
4. **Automate the plumbing, protect the taste.** Let agents crawl data, score leads, audit pages, and prep research on a schedule. Keep sharp humans in charge of positioning, narrative, creative direction, and what actually goes out the door.

The marketing teams winning right now aren't hiring more coordinators to click around ten dashboards. They're building small teams of builders and tastemakers, wiring their workflows into code, and letting agents handle everything in between.

If you're building marketing tools or agent workflows and want to trade notes with other operators doing the same thing, join the [Growth Circuit newsletter](https://growthcircuit.club/newsletter) or come to one of our NYC events.

Nick

## All the numbers in one place

Here is the full comparison across both bases (`N=49` all real and `N=40` cleaned) from the December 14 evening pull of Tally form `e5rbyx` (responses collected November 21 to December 14, 2026; 50 raw submissions minus 1 internal test entry; Tally logged 46 unique respondents, so unconfirmed repeats or shared devices may remain beyond the one confirmed duplicate removed in the cleaned base).

| Measure | All real (N=49) | Cleaned (N=40) |
|---|---|---|
| Use AI several times a day | 44 of 49 (90%) | 39 of 40 (98%) |
| Build automations, agents, or tools (build + scheduled) | 41 of 49 (84%) | 37 of 40 (93%) |
| Run agents on a schedule without them | 24 of 49 (49%) | 24 of 40 (60%) |
| Building tools or automations is a top-3 AI use | 37 of 49 (76%) | 32 of 40 (80%) |
| Data and analysis is a top-3 AI use | 32 of 49 (65%) | 25 of 40 (63%) |
| Writing copy is a top-3 AI use | 13 of 49 (27%) | 10 of 40 (25%) |
| Claude is the go-to model family | 32 of 49 (65%) | 31 of 40 (78%) |
| Primary workspace is a coding agent or terminal | 20 of 49 (41%) | 20 of 40 (50%) |
| Primary workspace is a chat app | 22 of 49 (45%) | 16 of 40 (40%) |
| Feel more pressure to use AI than a year ago | 36 of 49 (73%) | 34 of 40 (85%) |
| Feel much more pressure than a year ago | 31 of 49 (63%) | 30 of 40 (75%) |
| Career optimism 4 or 5 out of 5 | 31 of 49 (63%) | 24 of 40 (60%) |
| Team has a dedicated AI builder (team respondents) | 34 of 43 (79%) | 25 of 34 (74%) |
| Respondent is that AI builder (team respondents) | 21 of 43 (49%) | 17 of 34 (50%) |
| Team prompts live in a version-controlled library/repo | 20 of 43 (47%) | 16 of 34 (47%) |
| Team AI reads from shared company knowledge | 26 of 43 (60%) | 22 of 34 (65%) |
| Use a personal AI agent in some form | 36 of 49 (73%) | 28 of 40 (70%) |
| Won't trust a personal agent with their accounts | 7 of 49 (14%) | 7 of 40 (18%) |
| Hired fewer or cut headcount due to AI (directional, asked of leads) | 22 of 28 | 17 of 20 |

## FAQ

### How is AI changing the marketing function right now?

AI is splitting marketing into two main layers: an engineering layer that builds internal tools, scheduled agents, and version-controlled workflows, and a taste layer focused on positioning, creative direction, and editorial judgment. In our survey of 49 AI-heavy operators, 84% build tools or agents and 76% put building tools in their top three AI uses, while only 27% put writing copy in their top three.

### How big was the Growth Circuit marketer AI survey, and is it representative?

The survey ran on Tally from November 21 to December 14, 2026 and collected 49 real completed responses (plus 1 internal test entry removed from all counts). It is a self-selected sample of marketers, founders, and operators primarily from Nick Lafferty's network and Growth Circuit's audience, not a random sample of all marketers, so there is no margin of error.

### Why does the post show both N=49 and N=40 numbers?

All real responses (`N=49`) include every completed submission except Nick's internal test entry. The cleaned base (`N=40`) also removes 1 confirmed repeat submission and 8 low-effort entries that arrived after a LinkedIn post mentioning a $100 gift card for published quotes. Seven of the eight charts use `N=49`, while the "where AI work happens" chart uses `N=40` because it is the only finding where the cleaning rule changes which option leads.

### Why are technical marketers moving from chat apps to coding agents like Claude Code?

On the cleaned base, 50% of respondents do most of their AI work in a coding agent or terminal (such as Claude Code, Codex, Cursor, or Devin), ahead of chat apps at 40%, while embedded SaaS AI (5%) and drag-and-drop workflow builders (3%) trail far behind. Working in code and shared Git repositories lets teams connect multiple tools directly, version-control prompts and skills, and run scheduled background agents reliably instead of repeating manual prompts in a browser tab.
