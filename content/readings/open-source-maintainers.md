---
slug: open-source-maintainers
title: Who looks after open source?
cefr: B2
topic: Technology
sourceKind: ai_generated
pedagogicalGoal: Follow an argument with problem and solution structure; learn vocabulary about dependencies, maintainers, funding and sustainability, and practise contrast connectors (however, whereas, despite).
questions:
  - id: q1
    type: main_idea
    prompt: "What is the main idea of the text?"
    options: ["Much essential software depends on a few volunteers who need more support", "Open source software is always lower quality", "Companies should stop using open source", "Volunteers prefer to work alone"]
    accepted: ["Much essential software depends on a few volunteers who need more support"]
  - id: q2
    type: comprehension_q
    prompt: "What does the writer compare open source libraries to?"
    options: ["Roads and bridges", "Luxury cars", "Fast food", "Video games"]
    accepted: ["Roads and bridges"]
    explanation: "Infrastructure that everybody uses but few people pay to maintain."
  - id: q3
    type: comprehension_q
    prompt: "Why do some maintainers feel burned out?"
    options: ["They receive many demands and little thanks or money", "They earn too much", "They dislike programming", "Their projects have no users"]
    accepted: ["They receive many demands and little thanks or money"]
  - id: q4
    type: comprehension_q
    prompt: "What happened in the example of the small library?"
    options: ["A single missing update affected thousands of applications", "The library won an award", "The maintainer sold it for millions", "It was replaced by a bigger library"]
    accepted: ["A single missing update affected thousands of applications"]
  - id: q5
    type: comprehension_q
    prompt: "Which solution does the writer mention?"
    options: ["Companies paying maintainers or sponsoring projects", "Closing all public repositories", "Banning new contributors", "Using fewer programming languages"]
    accepted: ["Companies paying maintainers or sponsoring projects"]
openQuestion: "Does your company or team use open source libraries? Should companies pay for the software they use for free? Give your opinion with reasons in 6 or 7 sentences."
---
Open source software is everywhere. The application you used this morning, the website you visited and the server behind it almost certainly contain code written by volunteers. A typical modern project can easily depend on hundreds of libraries, most of which were built in somebody's spare time. In that sense, open source is like roads and bridges: everyone uses it, and it is easy to forget that someone has to maintain it.

The people who do this work are called maintainers. They review contributions, fix bugs, answer questions and decide where the project is going. Many of them started their projects as hobbies. However, when a library becomes popular, the hobby quietly turns into a second job, with demanding users, security alerts and constant requests for new features. Meanwhile, the thanks and the money rarely arrive. A survey of maintainers found that a majority had considered quitting, and a large number said they felt burned out.

The risk is not only personal. Several years ago, a small library that formatted text was abandoned by its maintainer. Nobody noticed, because it simply worked. Then a security flaw was discovered, and thousands of applications turned out to depend on it, directly or through other libraries. There was no one left to fix it quickly, so developers around the world had to find and replace it in a hurry. Whereas the library itself had taken one person a few weekends to write, the cost of the cleanup was enormous.

What can be done? Some companies have begun to sponsor the projects they rely on, either by paying maintainers a salary or by giving their own engineers time to contribute. Platforms now make it easy to donate monthly, and some organisations offer grants for security work. Others argue that the solution must be cultural: users should read the documentation before they open an issue, and should treat maintainers as partners rather than as a free support desk.

Individual developers can help as well. Reading a project's contribution guide, opening a clear bug report with steps to reproduce the problem, or simply saying thank you may sound trivial, but each of these small actions reduces the invisible workload that maintainers carry. A good issue can save an hour; a rude one can end a volunteer's enthusiasm for the project.

None of these ideas is perfect, and open source will probably always depend on goodwill to some extent. Still, a simple rule would already be an improvement: if your product earns money thanks to a library, it makes sense to give something back.
