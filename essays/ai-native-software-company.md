---
title: "The AI-Native Software Company"
status: "Final"
created: "2026-12-01"
updated: "2026-12-01"
order: 0
featured: true
blurb: "Building software is no longer the expensive part; knowing what to build is. My recommendation for organizing a software company around that: four verticals (AI development, business, operations, go-to-market), small AI-native teams composed from them that build and maintain every product, creation left free inside four outcomes, governance at the boundary where products go live, and how the structure changes as AI takes over the orchestration."
---

# The AI-Native Software Company

## TL;DR

- **Building software is no longer the expensive part; knowing what to build is, and the target keeps moving.** In two experiments, AI agents alone built the wrong product, while an orchestrator paired with an industry expert built the right one in about eleven days for $11,570.
- **Most best practices were prices.** Roles, handoffs, and over-specified specs existed because building was expensive. When the price collapses, they become waste.
- **Organize as a grid.** Four verticals (AI development, business, operations, go-to-market) hold expertise and standards. Small AI-native teams, with one member from each, build and maintain every product. Departments like QA and customer support fold into the teams or are automated. A leader and a portfolio sit on top, with no middle management.
- **Split creation from operationalization.** Teams build on unsafe infrastructure, where governance rules may be broken. Operations runs safe infrastructure and can refuse any product that doesn't meet its standards. Both sides are AI-native.
- **Bound creation by outcomes, not rules.** Scope, quality, time, and cost, combined in one number, Velocity. The scope is a conjecture that feedback keeps testing.
- **Hire good thinkers.** Hands-on time with AI matters more than credentials.
- **This structure is temporary.** Next, AI orchestrates AI; later, software becomes a utility. What lasts is deciding what's worth doing, guarding the boundary, and answering for it.

## Introduction

In November I ran two experiments in building a commercial property and casualty policy administration system: the software an insurance carrier uses to quote, bind, issue, and change its policies. A system like that has traditionally taken a team of about twenty-five people five to ten years. At $100,000 a person per year over seven and a half years, call it $18.75 million. In both experiments AI agents did all of the building, and I directed them.

In the first experiment, the agents alone decided the scope. They researched the domain, wrote the requirements, and built 892 of the 971 features in their catalog in under two weeks for $25,850. Every number I tracked said the project was ahead of plan. Then industry reviewers looked at it. They found the business model wrong, the system's idea of what a policy, a coverage, and an insured are, and the product unusable.

In the second, a colleague who knows commercial insurance settled the business scope first and gave regular feedback while we built. In about eleven days and for $11,570, we built a system with seven lines of business and 151 complete jobs, from quote and bind through endorsements, cancellations, renewals, and audits. Here a feature is a whole job a user completes in the screens, such as endorsing a policy and seeing its premium change, so the two counts measure different sizes of work. Every feature is done, and 98% passed a full audit. The system quotes a policy in about 10 milliseconds, handles a 10,000-location property policy from import to issued documents, and runs about 7,500 automated tests in full every day. Against years and millions, that is under two weeks and about $12,000. Appendix A compares the two experiments.

![Two experiments with the same agents. Agents alone built 892 features in 12.6 days for $25,850, and industry reviewers rejected the product. An orchestrator paired with an industry expert built 151 complete jobs in about 11 days for $11,570, and 98% passed a full audit.](../website/static/img/essays/ai-native-two-experiments.svg)

Two things stand out. Building software is no longer the expensive part. And the first experiment's failure had nothing to do with building: the agents built the wrong thing well. The multiplier was the pairing of someone who knows how to direct AI agents with someone who knows the business. Neither gets there alone. Most software organizations are still arranged around the old bottleneck, the cost of building, and almost none are arranged around the new one.

So how should a software company be organized when building is nearly free and the target is the hard part, especially when the target keeps moving? This essay is my recommendation. It applies to anyone who makes software, whether a product company, a consultancy, or an internal IT department, because the structure follows from how software gets made, not from who buys it. More than one structure can work; the principles matter more than the boxes.

The recommendation comes in stages, because the ground is moving. Today humans orchestrate AI. Next, AI will orchestrate AI. Later, software may stop being an industry at all. Most of the essay is about the first stage, where companies have decisions to make now. The last two sections follow what survives into the stages after it.

## Table of Contents

1. [Best Practices Were Prices](#1-best-practices-were-prices)
2. [Verticals and Teams](#2-verticals-and-teams)
3. [Inside an AI-Native Team](#3-inside-an-ai-native-team)
4. [How Creation Works](#4-how-creation-works)
5. [Governance at the Boundary](#5-governance-at-the-boundary)
6. [People](#6-people)
7. [Getting There from Here](#7-getting-there-from-here)
8. [Stage Two: AI Orchestrates AI](#8-stage-two-ai-orchestrates-ai)
9. [Stage Three: Software as a Utility](#9-stage-three-software-as-a-utility)
- [Conclusion](#conclusion)
- [Appendix A: The Two Experiments](#appendix-a-the-two-experiments)
- [Further Reading](#further-reading)

## 1. Best Practices Were Prices

Most software best practices are economic, even when the people who follow them don't see them that way. Each one records what used to be expensive and steers us away from it.

Take alternatives. Building two versions of a product to see which was better was unaffordable, so teams argued in meetings and built one. Now it is cheap to have several AI-native teams build the same product and compare what they made.

Take roles. Product managers, business analysts, developers, and testers divide one job among several people because writing code was slow and specialized. Every division adds a handoff, and every handoff adds coordination. Fred Brooks observed half a century ago that coordination grows faster than headcount, which is why adding people to a late project makes it later. The roles were the price of scarce building labor, and the coordination was the price of the roles.

Take specifications. Because AI reads text, people have rediscovered the written spec, and many now write their systems down in plain language before building. That part is good. But they over-specify, trying to make the spec bulletproof so that nobody downstream can get it wrong. That is a habit from when the reader was another team whose mistakes would cost months. The reader is now an AI, and a wrong build costs an afternoon.

When a price falls by orders of magnitude, the practices that existed to avoid paying it become waste. The industry has mostly not noticed. It does the old things with new tools: the same roles, sprints, ticket handoffs, and QA sign-offs, now with an AI coding assistant on every developer's machine. I think status quo bias is the biggest obstacle in this transition, larger than any technical limit. The economics of why this is happening, and how fast, are the subject of [The Moving Line](moving-line.md). This essay asks what a company should look like once it accepts them.

The useful question is what remains when the old costs are gone. Five things do: deciding what is worth building, knowing the business well enough to tell whether what was built serves it, running it safely for customers, reaching those customers, and being accountable for all of it. None of these is settled once. A business is not a fixed specification. It keeps changing with what the market demands and with what new technology makes possible, so knowing the business means following it as it moves, and sometimes moving it. What can go is most of the machinery that divided building among people. The rest of this essay builds a company around what remains.

## 2. Verticals and Teams

The structure I recommend is a grid. The company has four **verticals**, one for each kind of judgment a product needs:

- **AI development**: the orchestrators, who direct AI to build and change software.
- **Business**: the people who own problems. They bring knowledge of the domain and the customers, and they answer for whether a product succeeds.
- **Operations**: the standards for running products safely, such as security, privacy, compliance, and reliability, along with the infrastructure products run on.
- **Go-to-market**: marketing and sales.

An **AI-native team** is a composition of the verticals: one to a few people, with a member from each, gathered around one product. The verticals are where expertise and standards live. The teams are where the work happens.

![A grid: four verticals as columns (AI development, business, operations, go-to-market) and AI-native teams as rows, with one person from each vertical in every team. Teams meet about their product; verticals meet about priorities and mandates. QA and customer support are folded into the teams or automated.](../website/static/img/essays/ai-native-verticals-and-teams.svg)

Both have their own meetings. Each vertical meets to discuss and share its priorities and mandates. The operations people agree on what a product must meet before it goes live, the business people on which problems deserve the company's attention, the orchestrators on what is working in directing AI, and go-to-market on what customers are asking for. Each team meets about its product. Every person carries what their vertical decided into their team, and what their team learned back to their vertical. That two-way traffic is how the company coordinates, and no layer above it needs to do the job.

The same pattern serves new products and existing ones. The team that builds a product keeps it: changes, fixes, and the problems customers raise all come back to that team and run through the same loop. There is no handoff from a project team to a maintenance team, because the reason for one, that builders were too expensive to keep on a finished product, is gone.

This is what lets whole departments go. Quality assurance existed because testing was labor someone had to do after the developers finished. Now agents write and run the tests as part of the build (Section 4). Customer support existed to absorb the questions and problems a product generates. Much of that can now be automated, and what remains belongs to the team that owns the product, where a problem can be fixed rather than logged. The same reasoning applies to most departments that sat between the business and the code: each one either becomes a responsibility of the AI-native teams or is automated.

Above the grid I'd put a **leader and a portfolio, with no middle management**. The leader chooses which products to pursue, sets each team's four outcomes (Section 4), and reads each team's Velocity. Middle management existed to coordinate the labor of large teams. When teams are one to a few people and the verticals coordinate themselves, there is little left for it to do.

## 3. Inside an AI-Native Team

Each member of a team brings their vertical's judgment to one product, and they take part at different rhythms.

The **orchestrator**, from AI development, directs the AI. My own working day is mostly me and an AI, with short, regular feedback from the business. I aim the AI at the right targets, check in on its work through the day, and step in when it drifts. My particular job is to make sure the business concepts and the hierarchy of information make sense. Everything else, from code to tests to infrastructure, passes through the AI. The product manager, business analyst, developer, and tester have no separate place in this team, because their jobs were translation and division of labor between the business and the code, and the AI now does both.

The **business lead**, from business, owns the problem: someone with real knowledge of the domain who answers for whether the product succeeds. That knowledge is never finished. The business lead watches what customers are asking for and what has newly become possible, and changes the product's direction when either shifts. The business lead gives the orchestrator short, frequent feedback, daily or more. They are also the team's go-between with the rest of the company: they bring in the domain reviewers, and they make sure operations' standards shape the work long before it reaches the boundary (Section 5). My first experiment failed for lack of exactly this role.

The **operations** and **go-to-market** members take part infrequently, and a demo is the natural time. Their job is to make launch seamless. If the team learns at its second demo what operations will require before the product can go live, and what go-to-market needs in order to sell it, nobody is surprised at launch.

The team works in a fast loop: **create, show, iterate, operationalize**. The AI builds, the team shows a working version, the audience reacts, the AI rebuilds. I'll call the building itself **creation**. A loop this fast leaves little room for the conflicts that fill traditional projects. A dispute about design quality or a stakeholder's expectations is settled by building both versions and looking. If something systemic is wrong, it is fixed tomorrow. The loop runs on the team's own infrastructure, apart from the infrastructure live products run on (Section 5). Operationalizing a product means moving it from one to the other.

When several teams build the same product, the business lead chooses after the show, or combines what each team got right. The losing versions are simply discarded. They were cheap, and they bought information no meeting could have produced.

## 4. How Creation Works

If the team is the unit of work, its method is what makes it reliable. Mine has grown out of projects like the two experiments in the introduction. It follows Stephen Covey's balance of production and production capability: attend to the results, and also to the ability to produce them. Its core fits in a few ideas.

**Bound creation by outcomes, not rules.** Every project has four outcomes: **scope** (what is built), **quality** (how well it works), **time**, and **cost**. Inside those four boundaries, creation needs almost no rules. I compress them into one number, which I call **Velocity**:

> Velocity = max(time used, cost used) − (scope done × quality)

Each term runs from 0 to 1, so Velocity runs from −1 to 1. Zero is on plan, below zero is ahead, above zero is behind. It takes the larger of time and cost because a project fails when either runs out. Quality multiplies scope so that softening a review cannot improve the number: weaker work reaches "done" sooner, then fails its audit and drags quality down. Velocity is a [success compression metric](scm-methodology.md): one number whose value certifies that many things went right. A leader can read one per team.

**Start from the business objects.** The common order of design was user interface, then API, then database schema, then business logic. I never liked it, because it lets the screens decide what the business is. Better systems run in the order schema, then user interface, then API and logic. The schema holds the business's own concepts: what a policy is, how it relates to an insured, which rules it obeys. Get those right and much of the interface follows, since a policy screen shows the insured, the term, and the transactions because that is what a policy is. Get them wrong and everything built on them is wrong.

**Treat the scope as a conjecture.** In my first experiment, Velocity stood at −0.17, comfortably ahead of plan, until the industry reviewers rejected the product. Counted honestly after that, it was +0.60, far behind. A count of finished features cannot tell you that you are building the wrong thing; it measures progress toward a target, not the target. So the scope is treated as our best current guess, and feedback is its counterweight. A guess can also go stale while it is still right: the market moves, and new technology opens options that weren't there when the scope was written. A fast loop is what lets the scope keep up. Every criticism, from a reviewer, a failed test, an agent asked to refute the scope, or the business lead, is recorded and resolved: accepted, rejected with a reason, or left visibly open. AI research does most of the work of finding out how the business operates, and practitioners check it. Neither stands alone. Research no practitioner has checked is unproven, and one practitioner's habit is not the whole industry.

**Build a working skeleton first.** Before the bulk of the product, build one thin path through the whole system and put it in front of domain reviewers in its real screens. An error in the model then costs a day instead of a release. In my second experiment, reviewers rejected nine finished jobs along the way, and each was fixed within days instead of surfacing at the end.

**Put verification where it can refute something.** Humans check the big picture: is this the right product, and does the model match the business? AIs now check the details better than people do. Tests are written by agents that never read the builders' code, so they test what was asked for, not what was built. Beyond that, extra layers of review are ceremony.

**Treat constraints as problems to engineer away.** Start from the outcomes and work backwards. When something stands in the way, whether capacity, verification, or cost, the first move is to remove it, not to shrink the outcomes to fit the usual assumptions about what a small team can do. Accept a limit only when the evidence says it can't be removed within the time and budget, and then make it visible.

**Write the method down, and check it daily.** AI agents, like people, drift from a method without anyone deciding they should. Each step looks reasonable on its own, and each drift costs hours before anyone notices. The written method is the reference, and the practice is compared against it every day. When they differ, either the practice returns to the method or the method is changed on purpose.

## 5. Governance at the Boundary

The most important design choice is how creation relates to operations. **Each runs under its own priorities, independently. Creation is not governed. Operations may refuse to put a product into service that does not meet its standards.**

The split is physical as well as organizational. The company runs two kinds of infrastructure. **Safe infrastructure** belongs to operations: it is where live products run and customers are served, and every governance rule applies there. **Unsafe infrastructure** belongs to the AI-native teams: it is where they build, and governance rules may be broken there. A team can try a new tool, a new service, or an unreviewed design the same afternoon it thinks of it, without asking anyone. What keeps that safe for the company is the wall between the two. Nothing on the unsafe side reaches customers until operations accepts it onto the safe side.

![On the left, unsafe infrastructure where AI-native teams run a fast loop of create, show, and iterate, and losing variants are discarded. An arrow labeled operationalize passes through a gate in a wall, the gate being operations' standards, into safe infrastructure on the right, where live products serve customers under every governance rule. Agents maintain the infrastructure on both sides.](../website/static/img/essays/ai-native-creation-and-operation.svg)

Both kinds of infrastructure should be **AI-native**: agents can stand it up, test it, and maintain it. On the unsafe side, that is what lets a team get a new environment in minutes rather than waiting on a ticket. On the safe side, it means operations' standards are enforced by agents that build, check, and repair the infrastructure, not by a department of people doing it by hand. The difference between the two sides is the rules each enforces, not who does the work. Infrastructure that only people can operate is the old bottleneck in a new place.

That will sound reckless to anyone used to governing development, so it is worth explaining why I think it is the safer arrangement. Governance protects the company and its customers from harm, and harm happens where a product meets the world: customers' data, their money, the law, the service they depend on. Most of what creation makes never gets there. It is a variant that lost, an experiment, a rejected model. Governing creation charges for every experiment, most of which will be thrown away, and slows down the fast loop that makes the whole approach work. Governing the boundary charges only for what is about to cross onto safe infrastructure, which is exactly where the risk is. The split is how the company protects itself from unwanted outcomes, both internal and external.

This also answers the usual objection to AI on grounds of privacy, security, or intellectual property. Those concerns are real, and they belong in operations' standards and in each product's scope. When a product's scope includes security, performance, or compliance, the team's humans see to it that they are present, and operations checks before anything goes live. What those concerns should not do is decide whether the company builds with AI. A company that refuses will be outbuilt by one that doesn't, and its caution won't protect it from that.

The boundary only works if it rarely surprises anyone. That is why every team has an operations member and a business lead who carries operations' standards into the work: a product arriving at the boundary has already been shaped by the standards it must pass.

Accountability follows the same lines. The team answers for its product, and the leader answers in the end. I would not try to trace which parts of the work AI contributed. AI does all of it, so the question has no useful answer, much as asking which lines a compiler wrote would have none. What matters is who decided and who owns the outcome, and that is always a person.

This is the structure I would build, but there are others that would work. Whatever the boxes, I would keep the principles: verticals that hold expertise and standards, teams composed from them that build and keep the products, creation left free inside its four outcomes on infrastructure of its own, governance at the boundary rather than in the workshop, and a person who owns the problem in every team.

## 6. People

The skills this company needs are not the ones software companies have hired for.

**Hire good thinkers.** The orchestrator's job is to ask questions, break frames, and explore: to notice when the AI is solving the wrong problem well. Domain expertise is generally not required of the orchestrator, because the business lead and the reviewers supply it. Programming skill matters less than you would expect.

**Value hands-on time with AI above credentials.** What makes someone effective is hours spent directing AI on real work. With minimal training, I can take a non-technical person to reasonable competence in about six months of their own hands-on use. Juniors can do far more than they once could, though for now they still need oversight.

**Expect the work to be hard.** Everything that used to take people's time is easier and faster by orders of magnitude. Nothing in it got harder, but the scope of the human role grew. Instead of a feature, the orchestrator thinks about a product. Instead of a function, they think about a fleet of agents. Often they are doing this across several products at once. My own effort per result has dropped sharply while the range of things I'm responsible for has grown, and the mental load is at the limit of what a person can carry. I suspect this lasts only as long as Stage One (Section 8).

**Decide honestly about the roles that disappear.** The new structure needs far fewer people per product. Each company has to make its own choice. Some will use the capacity to explore new products and retrain the people who think well. Others will become smaller companies. Both are legitimate. What isn't is keeping the old roles in place and calling it a transformation.

## 7. Getting There from Here

For a new company, everything above is simply how to start. For an existing one, it is harder. Most existing structures for making software are unhelpful now, and the people in them should be redistributed into AI-native teams. I know this argues for disrupting a great many companies, perhaps including the ones that employ the people reading this.

The best path I know is to think in terms of startups, not organizational change. Rather than reform the existing process, a company should stand up one AI-native team outside it, with a business lead who owns a real problem, four outcomes, and a demo date, then let the results argue for the next team. [The Moving Line](moving-line.md#7-the-double-bind-value-networks-and-identity) explains why this kind of protected structure succeeds where reforming the existing unit fails: the existing unit's customers, economics, and identity reward the business it already has, however clearly its leaders see the change.

## 8. Stage Two: AI Orchestrates AI

![Three stages. Now: humans orchestrate AI. Next: AI orchestrates AI while people aim it. Later: software as a utility, built and retired on demand like power. What lasts: deciding what's worth doing, guarding the boundary, and answering for it.](../website/static/img/essays/ai-native-three-stages.svg)

The structure above is built for this moment, and this moment won't last. Its weakest point is the orchestrator. The load of directing fleets of agents across several products is at the limit of human capacity, and that is exactly the kind of work the models keep absorbing. Prompt engineering was a real skill and was largely absorbed by the models within about eighteen months. Orchestration stands further up the same slope ([The Moving Line, Section 6](moving-line.md#6-advantage-as-distance-from-the-line)).

My conjecture for the next stage is that AI orchestrates AI. The orchestrator's role thins and then disappears into the system, and much of operations' routine work follows it. Software will increasingly build and manage itself. The grid loses most of its AI development column, and a team becomes a business lead with occasional voices from operations and go-to-market, aiming a system rather than directing agents.

What should carry over is worth noticing, because it shows which parts of the recommendation are principles and which are accidents of the present. The orchestrator is an accident of the present. Two things carry over. One is the business role: knowing what is worth building and recognizing whether it is right, which is what was missing from my first experiment. The other is the boundary between creation and operations. The boundary doesn't exist to divide labor, which AI is erasing. It exists to protect, and the need for protection doesn't shrink as creation speeds up; it grows. Behind both sits accountability. Courts, insurers, and customers recognize people and companies as the ones who answer for a product, and today's models cannot be a party to that relation. As long as that holds, a person stays at the top of every product.

## 9. Stage Three: Software as a Utility

Further out, perhaps three to five years, I suspect "software" stops being an industry. If AI handles all software development and largely manages itself, software becomes a utility that intelligence uses to make things happen in the world, much as electricity is a utility that factories use. A company today does not have an electricity department; it has goals, and electricity serves them. Companies would organize around what they do in the world, and the software would be built, changed, and retired on demand in service of it.

This is speculation, and it may go further than it sounds. If humans turn out to be biological computers, then self-improving AI persons ([Computer People](computer-people.md)) are digital ones. They will eventually outperform us at every cognitive task, and the questions in this essay about who directs whom become moot. The interesting questions then concern a world after scarcity: what we do with matter, what minds are, and where we find meaning. I've written about them in [Everything](everything.md).

## Conclusion

My first experiment with the insurance system failed in a way that would once have taken years to discover: we built the wrong thing well. It took under two weeks and $25,850 to find out instead. The second, pairing an orchestrator with someone who knows the business, took less time and less than half the money. The lesson is that when building is nearly free, what matters is finding the right target quickly, finding it again as the business changes, and being careful about what goes out into the world.

So the company I'd recommend for this stage is a grid: four verticals that hold its expertise and standards, and small AI-native teams composed from them that build and keep its products. Creation is left free inside four outcomes, and governance is kept at the boundary where products go live. It is a temporary structure, and I expect the orchestrator to be the first part of it to go. Deciding what is worth doing, and answering for it, should remain with people the longest.

## Appendix A: The Two Experiments

Both versions of the policy administration system were measured the same way.

| | First: agents alone decide the scope | Second: an orchestrator and an industry expert paired |
|---|---|---|
| Features | 892 of 971 done | 151 of 151 done |
| Quality | 84% on our own checks, but industry reviewers rejected the product | 96%: 98% passed a full audit, 98% met the speed targets |
| Time | 12.6 of 21 days | About 11 of 13 days |
| Cost | $25,850 | $11,570 |
| Velocity | Looked ahead at −0.17; after the rejection, behind at +0.60 | Ahead at −0.09 |

A feature in the first experiment was a line in a catalog. A feature in the second is a whole job a user completes in the screens. The counts measure different sizes of work, so the comparison that matters is not the count but whether people in the industry could use the result.

What the second version covers: seven commercial lines (property, general liability, business auto, workers' compensation, inland marine, umbrella, and the commercial package) plus surplus lines; the whole policy lifecycle, from compared quote versions through bind, issue, endorsements (including out-of-sequence ones), cancellations, reinstatements, renewals, rewrites, non-renewals, and premium audits; premium to the cent with state taxes, fees, and surcharges; and the documents a carrier produces. AI is built into the product as well: it turns a broker's documents into an account and a quote, with every value citing its source, and turns an insured's email into a prepared change that waits for a person to confirm it.

## Further Reading

- [The Moving Line](moving-line.md): the economics of AI and work, repricing, and why incumbents struggle to act on what they see
- [The Metrics That Contain Their Causes](scm-methodology.md): success compression metrics, the idea behind Velocity
- [State of AI](state-of-ai-june-2026.md)
- [Economics in the Intelligence Age](economics-intelligence-age.md)
- [Stephen R. Covey, *The 7 Habits of Highly Effective People* (1989)](https://www.amazon.com/dp/1982137274): the production / production capability balance behind the method in Section 4
- [Frederick P. Brooks Jr., *The Mythical Man-Month* (1975)](https://www.amazon.com/dp/0201835959)
- [Clayton M. Christensen, *The Innovator's Dilemma* (1997)](https://www.amazon.com/dp/0062060244)
