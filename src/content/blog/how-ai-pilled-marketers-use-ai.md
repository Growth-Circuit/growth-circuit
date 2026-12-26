---
title: "How AI is splitting marketers into builders and tastemakers"
description: "I surveyed 40 marketers who use AI heavily and went back through 17 podcast interviews. Almost all of them build things with AI. Few use it much for writing."
publishDate: 2026-12-14
updatedDate: 2026-12-26
authors: [nick]
featured: true
category: Research
layout: river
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
heroImageAlt: "How AI is splitting marketers into builders and tastemakers. 93% of 40 marketers build tools, automations, or agents with AI."
showHeroInOg: false
researchCover:
  heading: "Marketers use AI to build more than they use it to write"
  number: "93%"
  label: "of 40 marketers"
  caption: "37 of 40 build tools, automations, or agents with AI."
---

## Key takeaways

- **93% build tools, automations, or agents with AI.** 60% have agents running on a schedule.
- **80% use AI most for building tools.** Only 25% said the same about writing copy.
- **Half do most of their AI work in a coding agent or terminal.** 40% use a chat app.
- **17 of 20 team leads hired fewer people or cut headcount** because of AI.
- **85% feel more pressure to use AI than a year ago.** 60% are still optimistic about their careers.

The best marketers I talk to use AI for a lot more than writing. They ship internal software from Claude Code. They run agents in the background while they do something else. Some of them skipped hires they had planned a year ago. When it's time to publish, a person still writes or rewrites the final copy.

I see marketers splitting into two groups:

<div class="split">

- **Builders** Make the tools and keep the automations running.
- **Tastemakers** Decide what ships. They own positioning, creative calls, and the final edit.

</div>

Imagine this as a barbell, with builders on the right and tastemakers on the left. The repetitive work binding them together is in the middle, and it's shrinking. Manual campaign coordination, reporting, and repurposing content are repetitive jobs that AI now does better.

I wanted to see how AI has changed how the best marketers in my network operate. So I created a survey and sent it to the most AI-pilled marketers I know. Most of the responses to this survey are people sourced through my network, people I would objectively say are some of the best builders right now. I supplemented their responses with 17 interviews from [The Marketing Engineer Podcast](https://marketingengineerpodcast.com/). [(Read my full survey methodology here)](#disclosures-and-method).

<h2 id="marketers-are-building-software-not-generating-copy">Marketers use AI to build more than they use it to write</h2>

How advanced are marketers with AI? This was the first question I wanted to answer. Are we still using ChatGPT to write content or have we truly shifted towards becoming more like engineers, building tools and systems? 

<survey-chart id="type"></survey-chart>

93% of marketers I surveyed are building tools, automations, or agents with AI. 

Then I asked what they use AI for most, and let them pick up to three things. 80% picked building tools or automations. 25% picked writing copy.

<survey-chart id="uses"></survey-chart>

On the podcast, Luke Harries told me readers now have an almost allergic reaction to anything that smells machine-written. He gets more out of AI when he's looking for angles.

<survey-quote id="luke-harries"></survey-quote>

We're all learning the tells of AI-written content. The frontier models are getting better but unless you are [very sophisticated](https://every.to/also-true-for-humans/how-i-finally-got-ai-to-write-like-me?utm_cta_source=home_main_a_21), none of the frontier models write copy well out of the box. 

The best ROI of AI for marketers is when AI agents do the work behind the copy, like scoring event lists, checking 50 old articles against your brand rules, or building an entire landing page that your dev team would never have time to get to.

Matt Henderson, Director of Growth at Sentry, told me roughly 40% of his time now goes into building.

<survey-quote id="matt-henderson"></survey-quote>

But you also know when to still do things the human way. Aaron Lu, who was AI Product Lead for growth marketing at Notion when we recorded (he's now at SpaceX), says that call is the skill to learn.

<survey-quote id="aaron-lu"></survey-quote>

<h2 id="the-terminal-beat-the-chat-box-and-the-saas-ui">Marketers prefer the terminal over the chat box (and the SaaS UI)</h2>

This is the most surprising finding in my survey. 

Half of marketers I surveyed do most of their AI work in a coding agent or terminal, with tools like Claude Code, Codex, Cursor, or Devin. These tools read files, write code, and run scripts on your computer. Another 40% mostly use a chat app.

<survey-chart id="work"></survey-chart>

And between the two groups, they both use AI differently. 

100% of terminal people said building tools is one of their top uses. 

Only 50% of chat app people did.

Almost nobody works inside the AI features that come with other software like Notion or Google Workspace. Only 5% mostly use AI built into those tools, and 3% mostly use a workflow builder like Clay, n8n, or Zapier.

Ravish Agrawal runs growth marketing at Gamma, a product with 100 million users, as a team of one. He connects his tools to Claude and asks questions there, so his channel data and internal data sit in one place.

<survey-quote id="ravish-agrawal"></survey-quote>

Claude is the favorite model by far: 78% of marketers I surveyed use Claude most often compared to other frontier models. I don't think it's necessarily that Claude is so much better than the others, it's that Claude had a huge increase in usage due to their early lead in coding model performance and that's what everyone learned, built skills in, and feels more attached to. There's a switching cost to changing models or harnesses too.

<survey-chart id="model"></survey-chart>

Matt Swulinski built his team's whole AI setup at Wispr Flow from a code editor and plain text files. He can run several sessions at once and see every change as it happens.

<survey-quote id="matt-swulinski"></survey-quote>

Plain files and code are easier to fix than a 40-step visual workflow. When a prompt or an API changes, you can see what broke.

<h2 id="one-internal-builder-is-replacing-the-next-two-hires">Most teams already have an AI builder</h2>

85% of marketers I surveyed work on a team. Half of those say they're the team's primary AI systems builder, and another 24% say a teammate is.

<survey-chart id="builder"></survey-chart>

As much as I selfishly wanted to see the titles converge towards Marketing Engineer, the actual titles of marketers who build AI systems still vary: 

* Marketing Engineer
* Content Engineer
* Head of Growth
* Member of Marketing Staff

Regardless of title, the job is relatively the same: building tools for marketing teams.

Vaidehi Patel was the first AI hire at the agency LaunchSquad.

<survey-quote id="vaidehi-patel"></survey-quote>

Teams are picking up habits from software engineers too:

- **Prompts live in a repo.** 47% of marketers who work on a team keep their prompts and skills in a shared library with version control. 35% leave it to each person, so there's no shared place to find them.
- **AI reads from the same place.** 65% of marketers on a team point their AI at one shared source of company knowledge, like brand docs and past work. 29% go a step further and have the AI save what it learns back to that source.

Lucy Hoyle, who runs Growth Circuit with me, hit the limits of shared folders once her team at Carta started building Claude skills.

<survey-quote id="lucy-hoyle"></survey-quote>

Bigger companies work this way too. [Andy McCutcheon](https://youtu.be/2XpMl9vIiJ0?t=1233), who was at Block (about 6,000 employees) when we recorded, described one GitHub repo where marketers and engineers both add skills. [Holly Chen](https://www.youtube.com/watch?v=u7CVzssstQw&t=1334) at Samsara (4,000 employees), where the team built 90 AI agents, keeps a shared repo of approved skills that ops and engineering push live.

AI is also impacting hiring plans for marketing teams. I asked the 20 marketing team leads and founders what AI did to their headcount. 10 hired fewer people than planned, 7 cut headcount, and nobody hired more.

<survey-chart id="hire"></survey-chart>

Cheryl Wolf described the same shift from inside a team.

<survey-quote id="cheryl-wolf"></survey-quote>

Matt Swulinski saw it at Wispr Flow. "We've had roles that were on the docket to be hired, and we've paused interviewing and hiring for them," [he told me](https://www.youtube.com/watch?v=T8o96yHj0WU&t=1594). His existing team could cover the extra work.

Reema Batta thinks builders can come from anywhere, as long as they think in systems.

<survey-quote id="reema-batta"></survey-quote>

## Personal agents are (mostly) normal now

A personal agent is an assistant connected to your email, calendar, or messages. 70% of marketers who responded to my survey are already using one, and many of them also use it for both work and personal tasks.

<survey-chart id="agent"></survey-chart>

The biggest objection to marketers adopting personal agents is trust. 58% of the marketers who don't use one said they don't trust giving it access to their accounts, either email, social, or financial. 

## Pressure is up, and so is optimism

75% of all marketers I surveyed feel much more pressure to use AI now than they did a year ago. It's higher for marketers who primarily use the terminal (95%). 50% of marketers who use AI in the chat app feel much more pressure now compared to a year ago. 

<survey-chart id="press"></survey-chart>

You'd expect that result to come with a lot of pessimism. But 60% of respondents rated their career outlook a 4 or 5 out of 5, meaning they feel optimistic about the future of their careers despite the pressure to use AI more. 

<survey-chart id="opt"></survey-chart>

Taste and judgement are becoming important dimensions for marketers to develop now, as it can be the difference between you building AI-slop and building something actually useful. 

[Luke Harries](https://www.youtube.com/watch?v=P-BuXyQZMi4&t=1542) hires for taste at ElevenLabs. He told me they index on "the copywriting, the taste, the ideas, the agency, the ownership, the drive."

Maddy Osman does both jobs at once.

<survey-quote id="maddy-osman"></survey-quote>

Sam Richard was more blunt about shipping AI output nobody checked.

<survey-quote id="sam-richard"></survey-quote>

Three other changes kept coming up in the written answers:

- **Marketers stopped waiting on engineering.** They ship internal tools, demos, and reports themselves.
- **Builders are tired too.** They're expected to ship faster with smaller teams, and then talk coworkers into using what they made. A few said it's lonely to talk to agents all day.
- **Attention is the new limit.** The question used to be how many hours a campaign takes. Now it's how many agents and review queues you can keep track of.

Nicole Alonso put that last one well.

<survey-quote id="nicole-alonso"></survey-quote>

## What to do if you run a marketing team

I'd do four things:

1. **Move prompts, skills, and context into a shared repo.** If everyone pastes prompts into their own browser tabs, nobody benefits when someone finds a better way. [Matt Swulinski's](https://www.youtube.com/watch?v=T8o96yHj0WU) best advice is to "design the tools and the systems you build today to be multiplayer."
2. **Put a builder inside marketing.** Make one person responsible for turning weekly busywork into tools the rest of the team will use. Call them a Marketing Engineer.
3. **Change what you test in interviews.** Don't judge candidates on the final output they build, judge them on the process of building. How well do they steer AI? How do they inject taste? How adept are they at using advanced AI techniques like sub-agents and swarms? Read my full [Marketing Engineer hiring guide](https://nicklafferty.com/blog/how-to-hire-a-marketing-engineer/) for more tips.
4. **Automate the busywork and protect taste.** Let agents crawl data, score leads, and prep research. Keep people in charge of positioning, creative, and what ships.

Aalap Tanna described where this leaves a small team.

<survey-quote id="aalap-tanna"></survey-quote>

The teams I see pulling ahead are small groups of builders and tastemakers.

If you're building marketing tools or agents and want to trade notes, join the [Growth Circuit newsletter](/newsletter) or come to one of our [NYC events](/events).

Nick

## Disclosures and method

- **Who I am.** I'm Founding Marketing Engineer at [Profound](https://www.tryprofound.com/). The Marketing Engineer Podcast is Profound's show. I run Growth Circuit with Lucy Hoyle, who is quoted here.
- **Who answered.** 40 people, between November 21 and December 14, 2026. 27 came through Growth Circuit, 5 from LinkedIn, and 8 from links I didn't tag. 24 are in the New York area. It's a small group from my network and it doesn't represent all marketers.
- **What I removed.** I got 50 submissions. I took out my own test, one duplicate, and 8 low-effort entries that followed a LinkedIn post mentioning a $100 gift card for published quotes. Two respondents are existing project contacts.
- **What that changes.** With the removed entries back in, chat apps lead coding agents 22 to 20. Building tools still beats writing copy, 37 to 13.
- **Smaller groups.** Team questions cover the 34 people on a team. The hiring question covers 20 team leads and founders, so I use counts for that one.
- **Quotes.** The five survey quotes are from people who agreed to be named. The other eight are from the podcast.

## FAQ

### How is AI changing marketing teams?

Marketers are splitting into builders, who make tools and run automations, and tastemakers, who own positioning, creative, and the final edit. In Growth Circuit's survey of 40 AI-heavy marketers, 93% build tools, automations, or agents with AI.

### Do marketers use AI more for building or for writing?

Building, in this group. 80% said building tools or automations is one of their top three uses of AI, and 25% said writing copy is.

### Which AI tools do marketers use most?

Claude is the most-used model family for 78% of the 40 people surveyed. Half do most of their AI work in a coding agent or terminal such as Claude Code, Codex, Cursor, or Devin, and 40% use a chat app.

### Is AI reducing marketing headcount?

17 of the 20 team leads and founders in this survey said they hired fewer people than planned or cut headcount because of AI. None hired more. It's a small group, so treat it as an early signal.

### Why does a river run through this post?

It has 40 strands, one for each person who took the survey. At the top it splits into builders and tastemakers. On a computer, everyone who answered a question has their strand leave the river, run into that chart, and come back out below it. Inside the chart, a wider stream means more people gave that answer.
