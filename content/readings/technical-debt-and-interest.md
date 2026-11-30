---
slug: technical-debt-and-interest
title: Technical debt and the interest nobody budgets for
cefr: C1
topic: Software Development
sourceKind: ai_generated
pedagogicalGoal: Follow a long, nuanced argument with abstract vocabulary and extended metaphor; learn collocations from engineering management (incur debt, pay down, compound, trade-off, mitigate, refactor, backlog) and practise hedging and concession language.
questions:
  - id: q1
    type: main_idea
    prompt: "What is the main idea of the text?"
    options: ["Technical debt is a useful metaphor, but only when teams manage it deliberately and make its cost visible", "All technical debt is the result of incompetent engineers", "Teams should rewrite their software from scratch every year", "Speed and quality can never be balanced"]
    accepted: ["Technical debt is a useful metaphor, but only when teams manage it deliberately and make its cost visible"]
  - id: q2
    type: comprehension_q
    prompt: "What did Ward Cunningham originally mean by the debt metaphor, according to the text?"
    options: ["Shipping code that reflects an incomplete understanding, then improving it as you learn", "Writing poor code deliberately to save money", "Borrowing money to buy servers", "Copying code from other companies"]
    accepted: ["Shipping code that reflects an incomplete understanding, then improving it as you learn"]
  - id: q3
    type: comprehension_q
    prompt: "What is the 'interest' on technical debt?"
    options: ["The extra time and risk every future change costs because of earlier shortcuts", "A fee paid to the bank", "The enthusiasm of the team", "The number of users"]
    accepted: ["The extra time and risk every future change costs because of earlier shortcuts"]
  - id: q4
    type: comprehension_q
    prompt: "Why does the writer say that 'we'll fix it later' is rarely true?"
    options: ["Because the backlog is dominated by visible features and the cost of the debt stays hidden", "Because developers forget how to code", "Because managers forbid refactoring", "Because customers dislike improvements"]
    accepted: ["Because the backlog is dominated by visible features and the cost of the debt stays hidden"]
  - id: q5
    type: comprehension_q
    prompt: "Which approach does the writer recommend for the payment module example?"
    options: ["Pay it down gradually, alongside feature work, in the areas that change most", "Stop all feature work for a year", "Leave it untouched forever", "Replace the whole team"]
    accepted: ["Pay it down gradually, alongside feature work, in the areas that change most"]
  - id: q6
    type: comprehension_q
    prompt: "What attitude does the writer adopt towards taking on debt?"
    options: ["It can be a rational trade-off if it is deliberate and tracked", "It must always be avoided", "It is a sign of success", "It is irrelevant to business"]
    accepted: ["It can be a rational trade-off if it is deliberate and tracked"]
openQuestion: "Describe a piece of technical debt, or a similar shortcut in any other kind of work, that you have experienced. Why was it taken on, what did it cost, and how would you handle it today? Write 8 to 10 sentences."
---
Few metaphors have travelled as far in software engineering as technical debt. It appears in planning meetings, in retrospectives and, increasingly, in conversations with executives who have never opened a code editor. Its popularity is easy to explain: it takes something that engineers feel but struggle to quantify and dresses it in the language of finance. Yet, like many successful metaphors, it is frequently used loosely, and sometimes it is used to excuse exactly the behaviour it was meant to illuminate.

The idea is usually attributed to Ward Cunningham, who first used the comparison in the early 1990s. What is often forgotten is how modest his original claim was. He was not suggesting that developers should write sloppy code and apologise later. His point was that, when you build something, your first understanding of the problem is always incomplete. You ship code that reflects what you know today; as you learn, the code no longer matches your understanding, and unless you go back and restructure it, you keep paying for the gap. In that sense, the debt is the difference between the system you have and the system you now know you should have.

Over time, the term has expanded to cover almost anything unpleasant: a tangled module, outdated dependencies, missing tests, a deployment process that relies on one person's memory. This breadth is both its strength and its weakness. It makes the concept accessible, but it also blurs a distinction that matters. Some debt is reckless: a team ignores good practice because it is in a hurry, or because nobody feels responsible. Other debt is deliberate and prudent: a team consciously chooses a simpler design to meet a launch date, fully aware that it will have to be revisited. The former is negligence; the latter is a trade-off, and sometimes an excellent one.

The most important part of the metaphor, however, is not the debt but the interest. A shortcut costs very little on the day it is taken. The expense appears afterwards, in small, repeated payments: a feature that should take two days takes five because nobody dares to touch the pricing logic; a new colleague needs three weeks to understand a module that has no documentation; a bug fix in one place breaks something unrelated in another. These costs compound. Each workaround makes the next one more likely, and the code that once felt like a quick win becomes the part of the system that everyone avoids.

Why, then, do teams so often postpone repayment? Part of the answer is that the backlog is shaped by visibility. A new feature has a sponsor, a deadline and a demo. Cleaning up a module has none of these. Its benefits are diffuse and counterfactual: the incident that did not happen, the project that did not slip. When priorities are negotiated between product managers who must show progress and engineers who must justify abstract improvements, "we'll fix it later" is a promise that reality rarely allows anybody to keep.

Consider a team maintaining the payment module of an online shop. Years ago, under pressure to support a new market, they copied the existing checkout flow and modified it, rather than generalising it. It worked, and the launch succeeded. Now there are four slightly different versions of the same logic, and every change to tax rules has to be made, tested and deployed four times. Nobody doubts that a clean redesign would help. But a full rewrite would take most of a year, during which little else could be delivered, and it would carry its own risks, since the old code, for all its flaws, encodes countless edge cases learned the hard way.

A more realistic strategy is incremental. The team can identify the areas that change most often, since that is where the interest is highest, and improve them whenever they have to work there anyway. A common rule of thumb is to leave the code slightly better than you found it. Larger refactors can be scheduled explicitly and justified in terms the business understands: fewer incidents, shorter lead times, faster onboarding. Measuring those effects, even roughly, turns an abstract complaint into a decision that can be compared with other investments.

None of this means that debt should be eliminated at all costs. A start-up that spends six months perfecting its architecture before it has a single customer may run out of money before it learns whether anyone wants its product. Borrowing can be perfectly rational when speed has real value. The danger lies in borrowing without noticing, without recording the decision and without a plan to mitigate the consequences. A team that keeps a visible list of its shortcuts, with an honest estimate of what each one costs, is in a far stronger position than one that simply hopes to be lucky.

There is also a human dimension that spreadsheets miss. Engineers who spend their days working around old decisions tend to lose motivation, and the best of them eventually leave, taking their knowledge with them. When that happens, the debt becomes even more expensive, because the only people who understood why the shortcut was taken are no longer there to explain it. Seen from this angle, paying down debt is not merely a technical exercise; it is also a way of protecting the team that has to live with the code.

Ultimately, the metaphor is most useful when it is taken seriously rather than literally. Debt is not shameful in itself. What makes it harmful is ignorance of how much has been accumulated and how quickly it grows. Teams that can talk about it openly, with numbers and without blame, usually discover that the conversation is less about code than about the quality of their decisions.
