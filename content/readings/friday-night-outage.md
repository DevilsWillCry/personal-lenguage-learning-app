---
slug: friday-night-outage
title: The Friday night outage
cefr: B2
topic: Software Development
sourceKind: ai_generated
pedagogicalGoal: Understand a narrative about an incident, practise past perfect and passive voice in a technical context, and learn incident vocabulary (roll back, root cause, postmortem, on call, mitigate).
questions:
  - id: q1
    type: main_idea
    prompt: "What is the main idea of the text?"
    options: ["A calm, blame-free process helps a team recover from and learn from incidents", "Developers should never deploy on Fridays", "Database migrations are always dangerous", "Monitoring tools are not worth the cost"]
    accepted: ["A calm, blame-free process helps a team recover from and learn from incidents"]
  - id: q2
    type: comprehension_q
    prompt: "What was the first thing the team did when they understood the problem?"
    options: ["They rolled back the release", "They rewrote the database", "They switched off the monitoring", "They emailed the customers"]
    accepted: ["They rolled back the release"]
  - id: q3
    type: comprehension_q
    prompt: "What was the root cause of the outage?"
    options: ["A missing index made a slow query overload the database", "A server in the data centre caught fire", "A developer deleted the production data", "The payment provider was offline"]
    accepted: ["A missing index made a slow query overload the database"]
  - id: q4
    type: comprehension_q
    prompt: "Why was the postmortem called 'blameless'?"
    options: ["It focused on how the system failed, not on who failed", "Nobody attended it", "It was never written down", "The manager decided who was guilty"]
    accepted: ["It focused on how the system failed, not on who failed"]
  - id: q5
    type: comprehension_q
    prompt: "Which change did the team make after the incident?"
    options: ["They added a check for slow queries before each release", "They stopped using a database", "They hired a night-shift team", "They moved to a different cloud provider"]
    accepted: ["They added a check for slow queries before each release"]
  - id: q6
    type: comprehension_q
    prompt: "How long did the outage last?"
    options: ["About 40 minutes", "About four hours", "A whole weekend", "A few seconds"]
    accepted: ["About 40 minutes"]
openQuestion: "Describe a time when something went wrong at work or in a project. What happened, how was it solved, and what did you learn? Write 6 or 7 sentences."
---
At 11:42 on a Friday night, Priya's phone started to buzz. She was on call that week, and the alert was clear: the checkout service was returning errors for almost every customer. She opened her laptop, joined the incident channel and saw that two colleagues were already there.

The first question was obvious. What had changed? The team had deployed a new version of the orders service two hours earlier. Nothing had looked wrong at the time, but the graphs now told a different story. Database response times had gone through the roof, and the connection pool was exhausted. Nobody knew why yet, but they knew that the release was the most likely suspect, so they decided to roll it back. Within ten minutes, the old version was running again, and the error rate began to fall. By 12:20, the service was fully back. In total, the outage had lasted about forty minutes.

Rolling back stopped the pain, but it didn't explain anything. On Monday, the team met for a postmortem. The facilitator began with a rule: "We are here to understand how our system allowed this to happen, not to decide who is guilty." That sentence changed the atmosphere in the room. Daniel, who had written the change, explained his reasoning without becoming defensive.

The investigation showed that the new feature ran a query on a column without an index. On the test database, which contained a few hundred rows, the query was instant. In production, with millions of rows, each request took several seconds, and the requests piled up until the database could not cope. The review had not caught it, because the code looked perfectly reasonable.

The team agreed on three actions. First, they added the missing index. Second, they set up an automatic check that warns about slow queries during the build, before anything reaches production. Third, they would try to test with realistic amounts of data. Nobody was blamed, and nobody was embarrassed. As Priya said afterwards, "The best outcome of a bad night is a system that is harder to break next time."
