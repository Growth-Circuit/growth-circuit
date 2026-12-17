---
title: "How AI is splitting marketing into builders and tastemakers"
description: "I surveyed 49 AI-heavy marketers and compared the results with 17 podcast interviews. 84% of respondents build tools, automations, or agents with AI."
publishDate: 2026-12-14
updatedDate: 2026-12-17
authors: [nick]
featured: true
category: Research
tools:
  - claude
  - cursor
  - github
  - gemini
members:
  - luke-harries
  - matt-henderson
  - aaron-lu
  - ravish-agrawal
  - matt-swulinski
  - vaidehi-patel
  - lucy-hoyle
  - cheryl-wolf
  - reema-batta
  - maddy-osman
  - sam-richard
  - nicole-alonso
  - aalap-tanna
heroImage: /blog/how-ai-pilled-marketers-use-ai/img/cover.png
heroImageAlt: "How AI is splitting marketing into builders and tastemakers. 84% of respondents build tools, automations, or agents with AI."
showHeroInOg: false
researchCover:
  heading: "Marketers are building software, not generating copy"
  number: "84%"
  label: "of respondents"
  caption: "41 of 49 build tools, automations, or agents with AI."
---

The best marketing teams I talk to barely touch AI for final copy anymore. They're shipping internal software from Claude Code, running scheduled agents in the background, and skipping headcount they would have hired a year ago. One marketer living in a terminal with a Git repo is now running functions that used to take three people.

That shift is splitting marketing into two layers: an engineering layer that builds and runs the systems, and a taste layer that owns positioning, creative calls, and editorial judgment. The middle is getting hollowed out: manual campaign coordination, reporting glue, generic content.

<p>
  <picture>
    <source media="(max-width: 560px)" srcset="/blog/how-ai-pilled-marketers-use-ai/img/marketing-barbell-ink-mobile.png" width="1140" height="1086" />
    <img src="/blog/how-ai-pilled-marketers-use-ai/img/marketing-barbell-ink.png" width="1520" height="646" loading="lazy" alt="Taste and engineering are the weights on a barbell. The thin bar represents the shrinking middle of manual campaign coordination, reporting glue and generic content." />
  </picture>
</p>

To test whether what I keep hearing on [The Marketing Engineer Podcast](https://marketingengineerpodcast.com/) shows up in the numbers, I surveyed 49 marketers, founders, and operators in my network between November 21 and December 14, 2026. Paired with 17 interviews from the podcast, the pattern is hard to miss: the most AI-forward marketers stopped treating AI as a writing assistant and started treating it as infrastructure.

<figure class="blog-infographic">
  <img src="/blog/how-ai-pilled-marketers-use-ai/img/infographic.png" alt="Growth Circuit infographic summarizing the cleaned N=40 marketer AI survey and 17 podcast interviews: 93% build tools or agents, 80% pick building tools vs 25% writing copy, 78% use Claude, 50% work in a terminal vs 40% in chat, 74% of teams have an AI builder, 47% use a version-controlled Git repo, 17 of 20 leads hired fewer or cut headcount, and 85% feel more pressure while 60% stay optimistic." width="576" height="1024" loading="eager" />
  <figcaption>Summary of the cleaned N=40 sample (excluding 1 duplicate and 8 low-effort gift-card entries). The rest of the post reports all 49 responses unless noted.</figcaption>
</figure>

## How to read this sample

<aside class="section-takeaway">
  <p class="section-takeaway-label">Sample note</p>
  <p>This is a small, self-selected sample: 49 heavy AI users from my network, and 90% of them use AI several times a day. It shows what early adopters are doing. It can't tell you what the average marketer is doing.</p>
</aside>

One note on sample sizes up front: the body of this post reports all 49 responses, while the infographic above and the workspace chart below use a cleaned set of 40 (dropping 1 confirmed duplicate and 8 low-effort entries from a LinkedIn post that mentioned a $100 gift card). Both sets of numbers sit side by side at the end, and the full method and my disclosures are [right above that table](#disclosures-and-method).

## Marketers are building software, not generating copy

<aside class="section-takeaway">
  <p class="section-takeaway-label">Key takeaway</p>
  <p>84% of respondents (41 of 49) build tools, automations, or agents with AI, and 76% put building tools in their top three AI uses. Writing copy finished fifth at 27%.</p>
</aside>

Nearly half the sample, 24 of 49 (49%), already runs agents on a schedule with no one at the keyboard. Only 3 (6%) mainly ask a chatbot questions, and 5 (10%) stop at reusing saved prompts.

![Horizontal bar chart showing AI user maturity among 49 respondents: 49% run scheduled agents, 35% build tools with AI, 10% reuse saved prompts, and 6% just chat](/blog/how-ai-pilled-marketers-use-ai/img/1-ai-user-type.png)

This is a sample of heavy users, so read it as a preview of where marketers go after the novelty phase: they stop chatting and start shipping background systems.

I asked everyone to pick up to three areas where AI does most of their work. **Building tools or automations** came first at 37 of 49 (76%). **Data and analysis** was second (65%), then **research** (43%) and **strategy and planning** (41%). **Writing copy** came fifth at 13 of 49 (27%), just ahead of images and video (20%) and summarizing meetings (18%).

![Horizontal bar chart showing where AI does most of the work with up to 3 picks each across 49 respondents: 76% building tools or automations, 65% data and analysis, 43% research, 41% strategy and planning, 27% writing copy, 20% images, video or creative, and 18% summarizing meetings or docs](/blog/how-ai-pilled-marketers-use-ai/img/2-what-ai-does.png)

Building beat writing copy almost three to one. For this group, AI in marketing is mostly an operations story. On The Marketing Engineer Podcast, [Luke Harries](https://www.youtube.com/watch?v=P-BuXyQZMi4&t=1987), Head of Growth at ElevenLabs, said readers now have an almost allergic reaction to anything that smells machine-written. He finds models most useful for generating angles:

[![Quote card from Luke Harries, Head of Growth at ElevenLabs: Copywriting tools were actually best at the ideas for the copywriting rather than the final text. I rarely read AI copy where I'm like, This is great. Shown beside a survey number: 27% rank writing copy in their top 3 AI uses.](/blog/how-ai-pilled-marketers-use-ai/img/quote-luke-harries.png)](https://www.youtube.com/watch?v=P-BuXyQZMi4&t=1987)

Experienced operators figured this out fast. Letting an AI model write your final blog post or outbound email creates generic filler you end up rewriting anyway. Pointing agents at the operational plumbing underneath (scraping and scoring event lists, auditing 50 existing articles against brand rules, synthesizing multi-source reporting, prototyping landing pages) saves hours every week without watering down how your brand sounds.

Other builders on the show described the same shift into tooling. [Matt Henderson](https://www.youtube.com/watch?v=ZwfYEf_SqAk&t=807), Director of Growth at Sentry, told me roughly 40% of his time now goes into building:

[![Quote card from Matt Henderson, Director of Growth at Sentry: Building tooling, building skills, updating our website with AI. Things that I can do to help smooth some of the processes out or eliminate some of the frustrations that we have as a team that are just in our way. Shown beside a survey number: 84% build tools, automations, or agents with AI.](/blog/how-ai-pilled-marketers-use-ai/img/quote-matt-henderson.png)](https://www.youtube.com/watch?v=ZwfYEf_SqAk&t=807)

The sharpest builders also know where to draw the line. [Aaron Lu](https://www.youtube.com/watch?v=ZsGuZl-IwIs&t=803), who was at Notion when we recorded and is now Growth Engineering Manager at SpaceX Super Intelligence, pointed out that the real judgment call is knowing when an agent is overkill versus a simple scheduled script:

[![Quote card from Aaron Lu, Growth Engineering Manager at SpaceX Super Intelligence: What I think the future holds for us is the ability to discern when you actually need an agent to do the work versus when you want to run a cron job or script. Shown beside a survey number: 49% run agents on a schedule.](/blog/how-ai-pilled-marketers-use-ai/img/quote-aaron-lu.png)](https://www.youtube.com/watch?v=ZsGuZl-IwIs&t=803)

## The terminal beat the chat box (and the SaaS UI)

<aside class="section-takeaway">
  <p class="section-takeaway-label">Key takeaway</p>
  <p>Coding agents and terminals beat chat apps 50% to 40% as the main AI workspace. AI built into SaaS tools (5%) and visual workflow builders (3%) barely register. Claude is the go-to model for 65%.</p>
</aside>

Half of the cleaned sample (20 of 40) do most of their AI work inside a coding agent or terminal (an AI tool in your command line or code editor that reads files, writes code, and runs scripts directly) like Claude Code, Codex, Cursor, or Devin. Chat apps are second at 16 (40%).

![Horizontal bar chart titled Terminal > Chat based on 40 cleaned responses: 50% work primarily in a coding agent or terminal, 40% in a chat app, 5% built into existing tools, 3% in workflow builders like Clay, n8n, or Zapier, and 3% in their own scripts or the API](/blog/how-ai-pilled-marketers-use-ai/img/4-where-ai-work-happens.png)

This chart uses the cleaned 40 because 6 of the 9 dropped gift-card entries picked a chat app and none picked a coding agent (across all 49, chat leads terminals 45% to 41%). Either way, marketers picking a terminal over a chat window at this rate would have sounded absurd two years ago.

The bottom of the chart matters as much as the top. Only 2 of 40 (5%) do most of their AI work in AI features built into existing tools (Microsoft Copilot, Notion AI, Google Workspace), and only 1 (3%) in a drag-and-drop workflow builder like Clay, n8n, or Zapier.

At Gamma, where [Ravish Agrawal](https://www.youtube.com/watch?v=XBTE3GyD7GU&t=307) runs growth marketing as a one-person function at 100 million users, he stopped clicking through individual dashboards altogether. Everything connects through Claude and MCPs (connectors that plug AI directly into external tools) so his channel data and internal data can talk to each other:

[![Quote card from Ravish Agrawal, Head of Growth Marketing at Gamma: Every tool I use, I have actually stopped using them in their UI. Shown beside a survey number: 50% do most of their AI work in a coding agent or terminal.](/blog/how-ai-pilled-marketers-use-ai/img/quote-ravish-agrawal.png)](https://www.youtube.com/watch?v=XBTE3GyD7GU&t=307)

Back across all 49 respondents, that move from browser tabs into code fits the model breakdown. Anthropic's Claude is the go-to model family for 32 of 49 respondents (65%), more than three times OpenAI's GPT at 10 (20%). xAI's Grok has 5 (10%) and Google's Gemini has 2 (4%).

![Horizontal bar chart of primary model family across 49 respondents: Anthropic Claude 65%, OpenAI GPT 20%, xAI Grok 10%, and Google Gemini 4%](/blog/how-ai-pilled-marketers-use-ai/img/3-model-family.png)

My read: once marketing work moves into a coding agent, people default to the model they trust to write and edit code. [Matt Swulinski](https://www.youtube.com/watch?v=T8o96yHj0WU&t=537), now Head of Growth at Viktor, built his team's entire AI Marketing OS at Wispr Flow out of VS Code (a code editor) and plain-text markdown files so he can spin up parallel terminal sessions, see where context is pulled from, and inspect every file change in real time:

[![Quote card from Matt Swulinski, Head of Growth at Viktor: Claude Code in the terminal is where all of this starts. Shown beside a survey number: 65% say Claude is their go-to model.](/blog/how-ai-pilled-marketers-use-ai/img/quote-matt-swulinski.png)](https://www.youtube.com/watch?v=T8o96yHj0WU&t=537)

Marketers going deep on AI are skipping both the bolted-on sidebar buttons and the brittle 40-node visual workflow canvases. Plain code, markdown, MCPs, and Git repos are faster to debug, easier to version, and more durable when an API or prompt needs to change.

## One internal builder is replacing the next two hires

<aside class="section-takeaway">
  <p class="section-takeaway-label">Key takeaway</p>
  <p>Of the 43 respondents on teams, 79% have a dedicated AI builder and 49% say it's them. 47% keep prompts in a version-controlled repo. 22 of 28 team leads hired fewer people or cut headcount because of AI.</p>
</aside>

Among the 43 respondents working on a team, 21 (49%) say they are the team's AI builder. Another 13 (30%) say someone else holds that role, 2 (5%) plan to hire or assign someone, and only 7 (16%) have nobody in that seat.

![Horizontal bar chart across 43 respondents on teams asking whether the team has a dedicated AI builder: 49% say Yes, that's me, 30% say Yes, someone else, 5% say No, but we plan to, and 16% say No](/blog/how-ai-pilled-marketers-use-ai/img/7-ai-builder-on-team.png)

"Marketing engineer" has become a real job. Whatever the formal title (Marketing Engineer, Content Engineer, Head of Growth, Member of Marketing Staff), half of the team respondents in this survey are already the internal software builder for their team.

The job has a hard part. [Vaidehi Patel](https://www.linkedin.com/in/vaidehirpatel/), the first AI hire at the agency LaunchSquad, described it in the survey:

![Quote card from Vaidehi Patel, AI Implementation Specialist at LaunchSquad: Building something is the easy part to show off, but getting people to use it on a random Tuesday is the real challenge. Shown beside a survey number: 79% of teams have a dedicated AI builder.](/blog/how-ai-pilled-marketers-use-ai/img/quote-vaidehi-patel.png)

Software engineering habits are taking over how teams organize knowledge too:

- **A version-controlled repo is the most common home for prompts.** 20 of 43 team respondents (47%) keep prompts and skills (reusable instruction files for AI agents) in a shared library or Git repo with version control. 14 (33%) leave each person to keep their own, and 9 (21%) rely on a shared doc or drive.
- **Shared company context beats individual silos.** 26 of 43 (60%) have their team's AI reading from one shared knowledge source. For 11 of them (26%), the setup also writes what it learns back into that source.

On the podcast, [Lucy Hoyle](https://www.youtube.com/watch?v=0ledpRF5LTI&t=855), Senior Content Engineer at Carta, explained why shared folders break down once a marketing team starts building Claude skills at scale:

[![Quote card from Lucy Hoyle, Senior Content Engineer at Carta: We'd been using a shared Google Drive, but then you have version control issues. If someone updates a skill, you've got to update it again. Shown beside a survey number: 47% keep prompts in a version-controlled repo.](/blog/how-ai-pilled-marketers-use-ai/img/quote-lucy-hoyle.png)](https://www.youtube.com/watch?v=0ledpRF5LTI&t=855)

Inside much larger enterprises, that shared repo pattern is already standard infrastructure. [Andy McCutcheon](https://youtu.be/2XpMl9vIiJ0?t=1233), Marketing AI Lead at Block, described how Block runs a central shared GitHub repository where marketers contribute skills alongside engineering teams. [Holly Chen](https://www.youtube.com/watch?v=u7CVzssstQw&t=1334), VP of Growth Marketing at Samsara (where the team built 90 AI agents inside a $2B revenue company), keeps a shared repo of approved skills that ops and engineering push live, and [checks in interviews](https://www.youtube.com/watch?v=u7CVzssstQw&t=563) whether a marketer is still using AI as a personal thought partner or already building shareable workflow systems.

This is already showing up in headcount. I asked the 28 team leads, managers, and founders how AI affected hiring. That's a small group, so I'll stick to counts. **22 of 28** hired fewer people than planned (15) or reduced headcount (7) because of AI. 3 saw no change and 3 hired more.

[Cheryl Wolf](https://www.linkedin.com/in/wolf-cheryl/), Member of Marketing Staff at Vercel, described the same shift from inside a team:

![Quote card from Cheryl Wolf, Member of Marketing Staff at Vercel: Headcount is no longer the constraint on what a marketing team can run. Every program I used to be blocked on for lack of hands, like event ops, exec outreach, and follow-up, I unblocked by building for the operational layer. Shown beside a survey number: 84% build tools, automations, or agents with AI.](/blog/how-ai-pilled-marketers-use-ai/img/quote-cheryl-wolf.png)

Most of this is quiet headcount compression: more teams skipped a planned hire (15) than cut people (7). When one systems-minded marketer can ship the internal tools, event ops, reporting pipelines, and landing pages that used to take two extra hires or an agency retainer, companies stop opening the middle-layer roles. [Matt Swulinski](https://www.youtube.com/watch?v=T8o96yHj0WU&t=1594) described that moment from his time at Wispr Flow: "We've had roles that were on the docket to be hired, and we've paused interviewing and hiring for them" because existing teammates were able to take on the extra scope with their shared AI system.

As [Reema Batta](https://www.youtube.com/watch?v=tYCdY1fIeDY&t=420), VP of Growth Marketing at Figma, framed it on the show, that internal builder can come from anywhere, as long as they think in systems:

[![Quote card from Reema Batta, VP of Growth Marketing at Figma: Fundamentally, marketing engineers are systems thinkers who can think end to end on how to solve multiple parallel problems at scale. Shown beside a survey number: 49% say they are their team's AI builder.](/blog/how-ai-pilled-marketers-use-ai/img/quote-reema-batta.png)](https://www.youtube.com/watch?v=tYCdY1fIeDY&t=420)

## Personal agents are (mostly) normal now

<aside class="section-takeaway">
  <p class="section-takeaway-label">Key takeaway</p>
  <p>73% of respondents (36 of 49) already use a personal AI agent in some form. 14% (7 of 49) refuse to trust one with their accounts, and 8% (4 of 49) tried one and stopped.</p>
</aside>

More than half of the sample, 26 of 49 (53%), runs a personal AI agent (an assistant connected to their email, calendar, or messages) for both work and personal tasks. 7 (14%) use one for personal tasks only and 3 (6%) for work only. Another 2 (4%) haven't started yet and want to.

![Horizontal bar chart of personal AI agent adoption across 49 respondents: 53% use one for work and personal tasks, 14% personal only, 6% work only, 8% tried one and stopped, 4% no but want to, and 14% won't trust one with their accounts](/blog/how-ai-pilled-marketers-use-ai/img/8-personal-agent.png)

Awareness is no longer the bottleneck: 47 of the 49 have either used a personal agent or consciously decided against one. The ceiling now is trust, and whether people want an agent touching their private accounts. That same question of control shows up even more sharply in how marketers feel about their careers.

## Pressure is up, and so is optimism

<aside class="section-takeaway">
  <p class="section-takeaway-label">Key takeaway</p>
  <p>73% of respondents (36 of 49) feel more pressure to use AI than a year ago, yet 63% (31 of 49) rate their career outlook 4 or 5 out of 5. Pressure feels like a tailwind when you own either the system or the taste call.</p>
</aside>

31 of 49 (63%) feel **much more** pressure to use AI than a year ago, and another 5 (10%) feel somewhat more. 7 (14%) say it's about the same and 6 (12%) feel less.

![Vertical bar chart showing change in pressure to use AI compared to a year ago across 49 respondents: 8% much less, 4% somewhat less, 14% about the same, 10% somewhat more, and 63% much more](/blog/how-ai-pilled-marketers-use-ai/img/5-pressure.png)

You would expect that much pressure to show up as burnout and pessimism. Here, 31 of 49 (63%) rated their career outlook a 4 or 5 out of 5, with a mean of 3.8. Another 13 (27%) sit in the middle at 3, and only 5 (10%) chose 1 or 2.

![Vertical bar chart of career optimism on a 1 to 5 scale across 49 respondents: 2% rated 1 very pessimistic, 8% rated 2, 27% rated 3, 37% rated 4, and 27% rated 5 very optimistic](/blog/how-ai-pilled-marketers-use-ai/img/6-optimism.png)

Why do high pressure and high optimism coexist? My read: AI rewards the two ends of the split and squeezes the middle. In the open-text answers, **taste and editorial judgment** came up more than any other skill. When anyone can generate 30 creative hooks, a competitor teardown, or a working HTML prototype before lunch, production speed stops being impressive. The scarce skill is knowing what to cut, spotting when a model is confidently wrong, and keeping your brand from sounding like generic AI filler. [Luke Harries](https://www.youtube.com/watch?v=P-BuXyQZMi4&t=1542) said the same about hiring: they index on "the copywriting, the taste, the ideas, the agency, the ownership, the drive."

[Maddy Osman](https://www.linkedin.com/in/madelineosman/), Sr Content Marketing Manager at DigitalOcean, holds both jobs at once:

![Quote card from Maddy Osman, Sr Content Marketing Manager at DigitalOcean: As an editor, I'm still the tastemaker for our brand voice and positioning, but now I'm also translating the AI workflows I built for myself into ones other writers and marketers can adopt without friction. Shown beside a survey number: 76% rank building tools in their top 3 AI uses.](/blog/how-ai-pilled-marketers-use-ai/img/quote-maddy-osman.png)

[Sam Richard](https://www.youtube.com/watch?v=x11ggQ59DAE&t=1883), Chief Revenue Officer at ngrok, put shipping unedited AI output more bluntly on the podcast:

[![Quote card from Sam Richard, Chief Revenue Officer at ngrok: It's rude from a manners perspective to just give someone very obviously AI-generated outputs without QA-ing them, double-checking them, and adding your own personal element to it. Shown beside a survey number: 63% rate their career outlook 4 or 5 out of 5.](/blog/how-ai-pilled-marketers-use-ai/img/quote-sam-richard.png)](https://www.youtube.com/watch?v=x11ggQ59DAE&t=1883)

Three other day-to-day shifts showed up repeatedly across the open-text responses:

- **Marketers stopped waiting on engineering backlogs.** People across growth, content, and enterprise marketing talked about unblocking themselves: shipping internal tools, interactive demos, automated reporting, and AI search visibility workflows directly instead of filing engineering tickets and waiting a quarter.
- **Even the builders feel the strain.** Respondents flagged rising expectations to ship faster with smaller teams and the unglamorous work of getting coworkers to adopt a new internal tool week after week. Others mentioned the isolation of talking to agents all day instead of teammates, plus anxiety about how quickly traditional white-collar roles are shrinking.
- **Cognitive bandwidth replaced hours as the bottleneck.** Several operators described losing their old sense of capacity. The constraint used to be the hours one campaign takes. Now it's how many parallel agents, experiments, and review queues you can direct at once without dropping quality.

On cognitive bandwidth, [Nicole Alonso](https://www.linkedin.com/in/nicole-alonso/), Head of Growth at Windmill, wrote:

![Quote card from Nicole Alonso, Head of Growth at Windmill: I no longer know my own capacity. The limiting factor used to be hours. Now, it's more about cognitive bandwidth: how many experiments, projects, and workflows I can manage at once. Shown beside a survey number: 63% feel much more pressure to use AI than a year ago.](/blog/how-ai-pilled-marketers-use-ai/img/quote-nicole-alonso.png)

If you're the marketer who can build the workflow *and* make the taste call on what ships, rising AI pressure feels like a career tailwind. If your job was mostly moving information between SaaS tabs or producing average drafts, that work is going away.

## What to do if you run a marketing team

<aside class="section-takeaway">
  <p class="section-takeaway-label">Bottom line</p>
  <p>Stop measuring AI adoption by seat licenses or how many drafts your team generates. Reorganize around the two layers that compound: shared infrastructure and human taste.</p>
</aside>

Four moves follow from this data:

1. **Move prompts, skills, and context into a shared repo.** Nearly half of team respondents keep prompts and skills in a version-controlled repo, and 60% point their AI at one shared knowledge source. If your team is pasting prompts into private browser tabs, nothing compounds when someone finds a better way to work. As [Matt Swulinski](https://www.youtube.com/watch?v=T8o96yHj0WU) put it: "The number one piece of advice I would give is design the tools and the systems you build today to be multiplayer."
2. **Put a dedicated builder inside marketing.** Nearly four in five team respondents have a builder on the team, and half are that builder themselves. A flashy Friday demo is easy. Give someone explicit ownership of turning repetitive weekly ops into reliable tools the rest of the team uses.
3. **Change what you test in interviews.** [Matt Swulinski](https://www.youtube.com/watch?v=T8o96yHj0WU&t=2019) again: "You can give anyone a chat window and they can talk to an AI." Test how candidates design feedback loops around a system, whether they've built something durable, and whether they can spot bad output immediately.
4. **Automate the plumbing, protect the taste.** Let agents crawl data, score leads, audit pages, and prep research on a schedule. Keep sharp humans in charge of positioning, narrative, creative direction, and what ships.

[Aalap Tanna](https://www.linkedin.com/in/aalaptanna/), Founder and CEO of Word Force, described where this leaves a small team:

![Quote card from Aalap Tanna, Founder and CEO at Word Force: A one-person company used to be limited by how much one person could do in a day. Now it is limited mostly by that person’s curiosity and judgment. Shown beside a survey number: 63% rate their career outlook 4 or 5 out of 5.](/blog/how-ai-pilled-marketers-use-ai/img/quote-aalap-tanna.png)

The teams I see pulling ahead are small groups of builders and tastemakers. They wire their workflows into code and let agents handle everything in between.

If you're building marketing tools or agent workflows and want to trade notes with other operators doing the same thing, join the [Growth Circuit newsletter](https://growthcircuit.club/newsletter) or come to one of our [NYC events](https://growthcircuit.club/events).

Nick

## Disclosures and method

Where the data and the podcast evidence come from:

- I'm Founding Marketing Engineer and Head of Growth Marketing at [Profound](https://www.tryprofound.com/). I host [The Marketing Engineer Podcast](https://marketingengineerpodcast.com/), which is Profound's show, and I shared this survey in Profound's weekly Marketing Engineer job board roundup on LinkedIn.
- Growth Circuit is my community, co-run with Lucy Hoyle. 28 of the 49 responses came through Growth Circuit: our newsletter (13), a December 3 email to about 547 subscribers (9), the website banner (5), and our welcome email (1). Another 11 came from LinkedIn and 10 from untagged links.
- The survey offered a $100 gift card for any named quote I publish. That drew a short burst of low-effort entries right after the LinkedIn post. Two respondents are existing project contacts and are included in the counts. The five survey quotes in this post come from respondents who agreed to be quoted by name.

The survey got 50 submissions. I removed my own test entry, which leaves 49, and the post uses those 49. The LinkedIn post that mentioned the gift card drew 8 low-effort entries, and there was 1 confirmed duplicate. Removing those 9 leaves a cleaned set of 40. Two things use the 40: the infographic at the top, and the "where AI work happens" chart. With all 49, chat apps lead coding agents 22 (45%) to 20 (41%), because 6 of the 9 removed entries picked a chat app and none picked a coding agent.

Of the 49, 34 work in marketing, growth, or product marketing. 29 are in the NYC metro area, 4 in the SF Bay Area, 8 elsewhere in the US, and 8 outside the US, so I'm not comparing regions.

## All the numbers in one place

Both sets of numbers, side by side. Responses came in between November 21 and December 14, 2026. Tally (the survey tool) logged 46 unique respondents, so a few repeats or shared devices may still be in there.

| Measure | All (N=49) | Cleaned (N=40) |
|---|---|---|
| Use AI several times a day | 44 of 49 (90%) | 39 of 40 (98%) |
| Build automations, agents, or tools (build + scheduled) | 41 of 49 (84%) | 37 of 40 (93%) |
| Run agents on a schedule with no one at the keyboard | 24 of 49 (49%) | 24 of 40 (60%) |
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
| Hired fewer or cut headcount due to AI (team leads only, counts) | 22 of 28 | 17 of 20 |

## FAQ

### How is AI changing the marketing function right now?

AI is splitting marketing into two main layers: an engineering layer that builds internal tools, scheduled agents, and version-controlled workflows, and a taste layer focused on positioning, creative direction, and editorial judgment. In the Growth Circuit survey of 49 AI-heavy operators, 84% build tools or agents and 76% put building tools in their top three AI uses, while only 27% put writing copy in their top three.

### How big was the Growth Circuit marketer AI survey, and is it representative?

The survey ran on Tally from November 21 to December 14, 2026 and collected 49 completed responses, not counting 1 internal test entry. It is a self-selected sample of marketers, founders, and operators, mostly from Nick Lafferty's network and Growth Circuit's audience. It is not a random sample of all marketers, so the numbers describe this group only.

### Why does the post show two sample sizes, 49 and 40?

The 49 is every completed response except Nick's own test entry. The cleaned 40 also drops 1 confirmed duplicate and 8 low-effort entries that came in after a LinkedIn post mentioned a $100 gift card for published quotes. The body reports all 49 so nothing looks cherry-picked, while the top infographic shows the cleaned 40 throughout and the "where AI work happens" chart uses the 40 because those dropped entries flip which workspace comes out on top.

### Why are technical marketers moving from chat apps to coding agents like Claude Code?

Half of respondents (20 of 40) do most of their AI work in a coding agent or terminal (such as Claude Code, Codex, Cursor, or Devin), ahead of chat apps at 40%. AI built into SaaS tools (5%) and drag-and-drop workflow builders (3%) trail far behind. Working in code and shared Git repositories lets teams connect multiple tools directly, version-control prompts and skills, and run scheduled background agents reliably instead of repeating manual prompts in a browser tab.
