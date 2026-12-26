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

The best marketing teams I talk to use AI for a lot more than writing. They ship internal software from Claude Code. They run agents in the background while they do something else. Some of them skipped hires they had planned a year ago. When it's time to publish, a person still writes or rewrites the final copy.

I think marketers are splitting into two groups:

<div class="split">

- **Builders** Make the tools and keep the automations running.
- **Tastemakers** Decide what ships. They own positioning, creative calls, and the final edit.

</div>

The work in between is shrinking. That's manual campaign coordination, pulling reports together by hand, and generic content.

I wanted to test that against more than my own hunch, so I surveyed 40 marketers, founders, and operators who use AI heavily. Most of them are in my network, so read this as a look at early adopters. I also went back through 17 interviews from [The Marketing Engineer Podcast](https://marketingengineerpodcast.com/). [Here's how I ran it](#disclosures-and-method).

<h2 id="marketers-are-building-software-not-generating-copy">Marketers use AI to build more than they use it to write</h2>

I asked everyone what type of AI user they are. 24 of the 40 run agents on a schedule, with nobody at the keyboard. Another 13 build their own tools or automations. That leaves three people who mostly chat or reuse saved prompts.

<survey-chart id="type"></survey-chart>

These are heavy users. I think they show where other marketers go once chatting with AI stops feeling new.

Then I asked what they use AI for most, and let them pick up to three things. 32 people picked building tools or automations. 10 picked writing copy.

<survey-chart id="uses"></survey-chart>

On the podcast, Luke Harries told me readers now have an almost allergic reaction to anything that smells machine-written. He gets more out of AI when he's looking for angles.

<survey-quote id="luke-harries"></survey-quote>

That matches what I see. When AI writes the final blog post or outbound email, you usually end up rewriting it. The hours come back when agents do the work behind the copy, like scoring event lists, checking 50 old articles against your brand rules, or prototyping a landing page.

Matt Henderson told me roughly 40% of his time now goes into building.

<survey-quote id="matt-henderson"></survey-quote>

Good builders also know when to skip the agent. Aaron Lu, who was at Notion when we recorded, says that call is the skill to learn.

<survey-quote id="aaron-lu"></survey-quote>

## The terminal beat the chat box (and the SaaS UI)

Half of the group does most of their AI work in a coding agent or terminal, with tools like Claude Code, Codex, Cursor, or Devin. These tools read files, write code, and run scripts on your computer. Another 40% mostly use a chat app.

<survey-chart id="work"></survey-chart>

The two groups use AI differently. All 20 terminal people said building tools is one of their top uses. Only 8 of the 16 chat app people did.

Almost nobody works inside the AI features that come with other software. Two people mostly use AI built into tools like Notion or Google Workspace. One mostly uses a workflow builder like Clay, n8n, or Zapier.

Ravish Agrawal runs growth marketing at Gamma, a product with 100 million users, as a team of one. He connects his tools to Claude and asks questions there, so his channel data and internal data sit in one place.

<survey-quote id="ravish-agrawal"></survey-quote>

Claude is the favorite model by a lot. 31 of 40 use it most often. My read is that once your work moves into a coding agent, you stick with the model you trust to write code.

<survey-chart id="model"></survey-chart>

Matt Swulinski built his team's whole AI setup at Wispr Flow from a code editor and plain text files. He can run several sessions at once and see every change as it happens.

<survey-quote id="matt-swulinski"></survey-quote>

Plain files and code are easier to fix than a 40-step visual workflow. When a prompt or an API changes, you can see what broke.

<h2 id="one-internal-builder-is-replacing-the-next-two-hires">Most teams already have an AI builder</h2>

34 of the 40 work on a team. Half of those 34 say they're the team's AI builder, and another 8 say a teammate is.

<survey-chart id="builder"></survey-chart>

Their titles are all over the place. I've seen Marketing Engineer, Content Engineer, Head of Growth, and Member of Marketing Staff. The job underneath is the same.

The hard part comes after the demo. Vaidehi Patel was the first AI hire at the agency LaunchSquad.

<survey-quote id="vaidehi-patel"></survey-quote>

Teams are picking up habits from software engineers too:

- **Prompts live in a repo.** 16 of 34 keep prompts and skills in a shared library with version control. 12 leave it to each person, and 6 use a shared doc or drive.
- **AI reads from the same place.** 22 of 34 point their team's AI at one shared source of company knowledge. For 10 of those, the AI also saves what it learns back to it.

Lucy Hoyle, who runs Growth Circuit with me, hit the limits of shared folders once her team at Carta started building Claude skills.

<survey-quote id="lucy-hoyle"></survey-quote>

Bigger companies work this way too. [Andy McCutcheon](https://youtu.be/2XpMl9vIiJ0?t=1233), who was at Block when we recorded, described one GitHub repo where marketers and engineers both add skills. [Holly Chen](https://www.youtube.com/watch?v=u7CVzssstQw&t=1334) at Samsara, where the team built 90 AI agents, keeps a shared repo of approved skills that ops and engineering push live.

It's showing up in hiring. I asked the 20 team leads and founders what AI did to their headcount. 10 hired fewer people than planned, 7 cut headcount, and nobody hired more.

<survey-chart id="hire"></survey-chart>

Cheryl Wolf described the same shift from inside a team.

<survey-quote id="cheryl-wolf"></survey-quote>

Matt Swulinski saw it at Wispr Flow. "We've had roles that were on the docket to be hired, and we've paused interviewing and hiring for them," [he told me](https://www.youtube.com/watch?v=T8o96yHj0WU&t=1594). His existing team could cover the extra work.

Reema Batta thinks builders can come from anywhere, as long as they think in systems.

<survey-quote id="reema-batta"></survey-quote>

## Personal agents are (mostly) normal now

A personal agent is an assistant connected to your email, calendar, or messages. 28 of the 40 already use one, and 20 of them use it for both work and life.

<survey-chart id="agent"></survey-chart>

Trust is what's holding back the rest. 12 people don't use a personal agent, and 7 of them said they don't trust one with their accounts.

## Pressure is up, and so is optimism

30 of the 40 feel much more pressure to use AI than they did a year ago. It's higher for the terminal people, where 19 of 20 said so. In the chat app group it was 8 of 16.

<survey-chart id="press"></survey-chart>

You'd expect that to come with a lot of pessimism. But 24 of the 40 rated their career outlook a 4 or 5 out of 5. Even among the 30 people feeling the most pressure, 18 did.

<survey-chart id="opt"></survey-chart>

I think AI is good for you if you can build or if you have taste. Taste and editorial judgment came up more than any other skill in the open-text answers. Anyone can make 30 hooks or a working prototype before lunch now. Somebody still has to know which ones to cut.

[Luke Harries](https://www.youtube.com/watch?v=P-BuXyQZMi4&t=1542) hires for it. He told me they index on "the copywriting, the taste, the ideas, the agency, the ownership, the drive."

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
2. **Put a builder inside marketing.** Make one person responsible for turning weekly busywork into tools the rest of the team will use.
3. **Change what you test in interviews.** Ask candidates to show you something they built that people still use. Hand them bad AI output and see how fast they spot it.
4. **Automate the busywork and protect the taste.** Let agents crawl data, score leads, and prep research. Keep people in charge of positioning, creative, and what ships.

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
