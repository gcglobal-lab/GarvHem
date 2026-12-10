import type { FaqItem } from "./faq";
import {
  estimateSavings,
  formatMoney,
  PRICING_COUNTRIES,
  PRICING_DISCLAIMER,
  PRICING_ROLES,
  type PricingRole,
} from "./pricing";
import type { ServiceSlug } from "./services";

/**
 * Articles shown at /guides. Plain, useful and honest: no invented statistics, clients or quotes.
 * Inline links use [text](/path) and must point at a page on this site (checked by a unit test).
 * Prices come from src/config/pricing.ts, so they follow any change there.
 */
export type GuideBlock =
  | { type: "p"; text: string }
  | { type: "h2"; text: string }
  | { type: "ul"; items: string[] }
  | { type: "ol"; items: string[] }
  | { type: "note"; text: string }
  | { type: "table"; head: string[]; rows: string[][] };

export type Guide = {
  slug: string;
  title: string;
  /** Search result title, without the " | GARVHEM" suffix. */
  metaTitle: string;
  description: string;
  topic: "Hiring" | "Costs" | "Operations" | "Accounting" | "Security";
  /** YYYY-MM-DD */
  published: string;
  updated: string;
  services: ServiceSlug[];
  blocks: GuideBlock[];
  faqs: FaqItem[];
};

const usd = (role: PricingRole) => formatMoney(PRICING_ROLES[role].USA.garvhemMonthly, "USA");
const percent = (onCost: number) => `${Math.round((onCost - 1) * 100)}%`;
const yearly = (role: PricingRole) => {
  const e = estimateSavings({ role, country: "USA", headcount: 1 });
  return [role, formatMoney(e.localPerHire, "USA"), formatMoney(e.garvhemPerHire, "USA")];
};

export const guides: Guide[] = [
  {
    slug: "client-workspace",
    title: "How to see what your offshore team is doing, every day",
    metaTitle: "How to track your offshore team's daily work",
    description:
      "A walk through the GARVHEM client workspace: assigning tasks, reading daily work reports, messaging your team and keeping history when people change.",
    topic: "Operations",
    published: "2026-12-11",
    updated: "2026-12-11",
    services: ["dedicated-offshore-talent"],
    blocks: [
      {
        type: "p",
        text: "The most common worry about an offshore team is simple: what are they working on right now? Chasing people for updates is slow, and watching screens is worse. A better answer is one place where work is assigned, reported and discussed. Every GARVHEM client gets that place, called a workspace, with their own login.",
      },
      { type: "h2", text: "What you see when you log in" },
      {
        type: "p",
        text: "Your project name is at the top, followed by four numbers: tasks to do, in progress, in review and finished in the last seven days. Below that is your team, with what each person is working on and whether today's report has arrived. You only ever see your own project.",
      },
      { type: "h2", text: "Give out work and follow it" },
      {
        type: "p",
        text: "Add a task, pick the person, and set a priority and a due date. They are notified straight away and move the task along as they work, so its status always tells you where it stands:",
      },
      {
        type: "table",
        head: ["Status", "What it means"],
        rows: [
          ["To do", "Assigned, not started"],
          ["In progress", "Being worked on now"],
          ["In review", "Finished by the team and waiting for your check"],
          ["Done", "Closed"],
        ],
      },
      {
        type: "p",
        text: "You are notified when something is ready for review or finished. Overdue tasks are marked, so you do not have to remember dates.",
      },
      { type: "h2", text: "Read the daily work report" },
      {
        type: "p",
        text: "Before finishing for the day, each person fills in a short form that goes directly to you:",
      },
      {
        type: "ul",
        items: [
          "What they finished",
          "Which of your tasks they worked on",
          "Hours worked",
          "Anything blocking them that needs an answer from you",
          "The plan for the next day",
        ],
      },
      {
        type: "p",
        text: "Reports stay in your workspace, so you can look back at any week. It takes a couple of minutes to read and replaces most status meetings. Our guide to [managing a team across time zones](/guides/manage-remote-team-time-zones) shows how written updates keep work moving overnight.",
      },
      { type: "h2", text: "Talk to your team and to us" },
      {
        type: "p",
        text: "Each workspace has one message thread shared by you, your managers, your team and GARVHEM support. Questions and answers stay next to the work instead of being spread over inboxes.",
      },
      { type: "h2", text: "Why team members have code names" },
      {
        type: "p",
        text: "In the workspace, each role on your team has a fixed code name, such as ACM-01. Tasks, reports and messages belong to that role. If a person is replaced, the new one picks up the same code with the full history, so nothing gets lost in the handover.",
      },
      { type: "h2", text: "Add your own managers" },
      {
        type: "p",
        text: "If someone else on your side runs the day-to-day work, tell us and we will create a login for them. We can change or remove it whenever you ask.",
      },
      {
        type: "note",
        text: "Your workspace is private to your company and the people working for you. GARVHEM administrators can open it to support you and supervise the work. See our [privacy policy](/privacy).",
      },
      {
        type: "p",
        text: "Want to see it with your own project? [Read how it works](/how-it-works) or tell us what you need.",
      },
    ],
    faqs: [
      {
        question: "Do I need to install anything?",
        answer: "No. The workspace runs in the browser on a computer or a phone.",
      },
      {
        question: "Can other clients see my project?",
        answer:
          "No. Each client has a separate workspace, and every page checks that the person opening it belongs there.",
      },
    ],
  },
  {
    slug: "hire-remote-developers-india",
    title: "How to hire remote developers from India: a practical guide",
    metaTitle: "How to hire remote developers from India",
    description:
      "A step-by-step guide to hiring remote developers in India: the brief, skills tests, working hours, contracts, costs and the mistakes to avoid.",
    topic: "Hiring",
    published: "2026-12-09",
    updated: "2026-12-09",
    services: ["custom-software-development", "dedicated-offshore-talent", "recruitment"],
    blocks: [
      {
        type: "p",
        text: "India has one of the largest pools of software engineers in the world, and many companies in the US and Canada already work with developers there. Hiring well still takes more than posting a job and picking the lowest rate. This guide covers the decisions that matter, in the order you will face them.",
      },
      { type: "h2", text: "Decide what kind of arrangement you need" },
      {
        type: "p",
        text: "There are four common ways to work with a developer in India, and each suits a different situation.",
      },
      {
        type: "ul",
        items: [
          "Freelancer: quick to start and good for short, well-defined tasks. Availability and continuity are the risks.",
          "Employer of record (EOR): you find the person and a platform employs them on paper. You still recruit and manage them.",
          "Dedicated staffing partner: a company recruits to your brief, employs the person and handles HR, payroll, equipment and reporting. The developer works only for you.",
          "Project-based development: you agree an outcome and a price, and the provider staffs and manages the work.",
        ],
      },
      {
        type: "p",
        text: "If the work is ongoing and you want the person to learn your product, a dedicated hire usually beats a string of freelancers. Our comparison of [offshore staffing, freelancers and EOR](/guides/offshore-staffing-vs-freelancers-vs-eor) goes into more detail.",
      },
      { type: "h2", text: "Write a brief a recruiter can act on" },
      { type: "p", text: "A vague brief produces vague candidates. Before you talk to anyone, write down:" },
      {
        type: "ul",
        items: [
          "The stack, in order of importance, for example React, Node.js and PostgreSQL",
          "What the person will build in their first 90 days",
          "Seniority, described by what they can do alone rather than years of experience",
          "How many hours of overlap you need with your team each day",
          "Who reviews their code and how often",
          "Your all-in monthly budget",
        ],
      },
      { type: "h2", text: "Test real work, not trivia" },
      {
        type: "p",
        text: "Algorithm puzzles say little about how someone will work in your codebase. A better process looks like this:",
      },
      {
        type: "ol",
        items: [
          "A short screening call to check communication and the basics of the stack",
          "A time-boxed task that looks like your real work, such as adding a feature to a small repository",
          "A review conversation where the candidate explains their choices",
          "A final interview with the person who will manage them",
        ],
      },
      {
        type: "p",
        text: "At GARVHEM we run the first three steps and send you a shortlist with test results and interview notes. You run the final interview and decide. See [how it works](/how-it-works).",
      },
      { type: "h2", text: "Plan the working hours honestly" },
      {
        type: "p",
        text: "India Standard Time is UTC+5:30 and does not change for daylight saving. That puts India 9.5 to 10.5 hours ahead of US Eastern time and 12.5 to 13.5 hours ahead of Pacific time, depending on the season. Full overlap with a North American day means a night shift in India, so many teams choose a few shared hours with written handovers instead. Our guide to [managing a team across time zones](/guides/manage-remote-team-time-zones) explains the options.",
      },
      { type: "h2", text: "Get the paperwork right" },
      {
        type: "ul",
        items: [
          "An NDA and a contract that assigns intellectual property to your company",
          "Repository, cloud, email and tool accounts created in your company's name",
          "Access granted system by system, with a written offboarding checklist",
          "Clarity on who employs the person and who pays local taxes and benefits",
        ],
      },
      { type: "h2", text: "Know what it costs" },
      {
        type: "p",
        text: `Rates vary with skills and seniority. As an illustration, a dedicated full-time developer through GARVHEM starts from ${usd("Developer")} a month, covering salary, HR, payroll, equipment and reporting. See [pricing by role](/pricing) or read [what an offshore team really costs](/guides/offshore-team-cost).`,
      },
      { type: "h2", text: "Mistakes to avoid" },
      {
        type: "ul",
        items: [
          "Choosing on hourly rate alone. Rework and turnover cost more than a higher rate.",
          "Skipping onboarding. Give the developer the documents and introductions a local hire would get.",
          "Leaving expectations unwritten. Agree from week one how work is reported and reviewed.",
          "Treating the hire as temporary. People stay longer when they are part of the team.",
        ],
      },
      {
        type: "p",
        text: "Ready to start? [Browse software roles](/hire/software) or tell us about the role and we will reply within 24 hours.",
      },
    ],
    faqs: [
      {
        question: "Can I hire a developer in India directly?",
        answer:
          "Yes, but you then handle Indian employment or contractor rules yourself, or pay an employer of record to do it. A staffing partner that employs the person locally takes care of this for you.",
      },
      {
        question: "How long does it take to hire a remote developer?",
        answer:
          "It depends on the role. Common stacks are usually quicker to fill than niche ones. Ask for a timeline after the first call, and plan a few hours for interviews.",
      },
      {
        question: "Will I own the code?",
        answer:
          "You should. Make sure the contract assigns intellectual property to your company and that repositories live in your accounts from day one.",
      },
    ],
  },
  {
    slug: "offshore-staffing-vs-freelancers-vs-eor",
    title: "Offshore staffing vs freelancers vs employer of record",
    metaTitle: "Offshore staffing vs freelancers vs EOR: which to choose",
    description:
      "Compare offshore staffing, freelance platforms and employer of record services on cost, control, continuity and risk, and see which suits your work.",
    topic: "Hiring",
    published: "2026-12-09",
    updated: "2026-12-09",
    services: ["dedicated-offshore-talent", "recruitment"],
    blocks: [
      {
        type: "p",
        text: "When a business decides to build part of its team abroad, it usually ends up comparing three models. Each solves a different problem, and the cheapest on paper is not always the cheapest in practice.",
      },
      { type: "h2", text: "Freelancers" },
      {
        type: "p",
        text: "Freelance marketplaces let you hire someone for a task within days. You pay for the work and the platform handles payment.",
      },
      {
        type: "ul",
        items: [
          "Good for short projects, one-off design or development tasks, and testing an idea",
          "Watch for people juggling several clients, gaps when they move on, and knowledge leaving with them",
          "You handle finding, vetting, briefing and reviewing",
        ],
      },
      { type: "h2", text: "Employer of record (EOR)" },
      {
        type: "p",
        text: "An EOR becomes the legal employer of a person you have already chosen, in that person's country. It runs the employment contract, payroll, taxes and benefits.",
      },
      {
        type: "ul",
        items: [
          "Good for when you have found someone yourself and want them as a proper employee",
          "Watch for the work that remains yours: recruiting, onboarding, equipment and management, with the EOR fee on top of salary",
          "You handle everything except the legal employment",
        ],
      },
      { type: "h2", text: "Dedicated offshore staffing" },
      {
        type: "p",
        text: "A staffing partner recruits to your brief, employs the person, provides equipment and a workspace, and reports on attendance and work. The person works only for you, inside your tools.",
      },
      {
        type: "ul",
        items: [
          "Good for ongoing roles where you want someone to learn your business without running hiring or HR abroad",
          "Watch for providers who offer whoever is on their bench, and contracts with long lock-ins",
          "You handle the daily work and priorities",
        ],
      },
      { type: "h2", text: "Side by side" },
      {
        type: "table",
        head: ["", "Freelancer", "Employer of record", "Dedicated staffing"],
        rows: [
          ["Who finds the person", "You", "You", "The provider"],
          ["Who employs them", "Nobody, they are a contractor", "The EOR", "The provider"],
          ["Works only for you", "Rarely", "Yes", "Yes"],
          ["Equipment and workspace", "Their own", "You arrange it", "Included"],
          ["If it does not work out", "Start again", "Start again", "The provider recruits again"],
          ["Best for", "Short tasks", "Someone you already found", "Ongoing roles"],
        ],
      },
      { type: "h2", text: "How to choose" },
      {
        type: "p",
        text: "Ask two questions. First, is the work ongoing? If not, a freelancer or a fixed-price project is usually right. Second, do you want to run recruiting and HR in another country? If you do, an EOR gives you the most direct control. If you do not, a dedicated staffing partner takes it off your plate.",
      },
      {
        type: "p",
        text: "GARVHEM offers [dedicated talent](/dedicated-talent), [recruitment for direct hire](/services/recruitment) and [fixed-price software projects](/services/custom-software-development), so you can combine models under one agreement.",
      },
    ],
    faqs: [
      {
        question: "Is an employer of record cheaper than a staffing partner?",
        answer:
          "The EOR fee is usually lower because it covers less. Add your own recruiting, equipment and management time before you compare.",
      },
      {
        question: "Can I hire a freelancer and make them permanent later?",
        answer:
          "Often yes, but read the platform's terms first. Some charge a fee to move a working relationship off the platform.",
      },
    ],
  },
  {
    slug: "offshore-team-cost",
    title: "What does an offshore team really cost?",
    metaTitle: "Offshore team cost: a line-by-line breakdown",
    description:
      "What you actually pay for an offshore employee: salary, benefits, equipment, recruiting, management time and provider fees, compared with a local hire.",
    topic: "Costs",
    published: "2026-12-09",
    updated: "2026-12-09",
    services: ["dedicated-offshore-talent"],
    blocks: [
      {
        type: "p",
        text: "Headline rates make offshore teams look either very cheap or suspiciously cheap. The real number sits in between, and it is easier to judge once you know what goes into it.",
      },
      { type: "h2", text: "What a local hire really costs" },
      {
        type: "p",
        text: `Salary is only part of it. Employers also pay payroll taxes, benefits, equipment, software and recruiting. Our calculator adds ${percent(PRICING_COUNTRIES.USA.onCost)} on top of salary for the US and ${percent(PRICING_COUNTRIES.Canada.onCost)} for Canada as a planning allowance. Your own figure may be higher or lower.`,
      },
      { type: "h2", text: "What goes into an offshore price" },
      {
        type: "ul",
        items: [
          "Salary and statutory benefits in the person's country",
          "Recruiting, skills testing and interviews",
          "HR, payroll and compliance",
          "Laptop, internet, power backup and a workspace",
          "Supervision, attendance tracking and reporting",
          "Replacement when someone leaves",
          "The provider's margin",
        ],
      },
      {
        type: "p",
        text: "A very low quote usually means some of these are missing. Ask for the list in writing.",
      },
      { type: "h2", text: "An illustrative comparison" },
      {
        type: "table",
        head: ["Role", "Local hire per year, US", "Dedicated through GARVHEM per year"],
        rows: [yearly("Developer"), yearly("Accountant"), yearly("IT Support"), yearly("Virtual Assistant")],
      },
      {
        type: "note",
        text: `These are rounded planning figures, not quotes or survey results. ${PRICING_DISCLAIMER}`,
      },
      { type: "h2", text: "Costs people forget" },
      {
        type: "ul",
        items: [
          "Your own management time, especially in the first month",
          "Night shifts, if you need full overlap with your hours",
          "Licences for the tools the new person will use",
          "Onboarding documents you may not have written yet",
        ],
      },
      { type: "h2", text: "Where the savings really come from" },
      {
        type: "p",
        text: "The saving is not only the salary gap. It also comes from not paying recruiting fees, not buying equipment and not starting from zero when someone leaves. Try your own roles in the [savings calculator](/dedicated-talent#calculator) or compare [pricing by role](/pricing).",
      },
    ],
    faqs: [
      {
        question: "Why do offshore staffing quotes vary so much?",
        answer:
          "Because they include different things. Compare like for like: ask whether recruiting, equipment, workspace, HR and replacement are all in the price.",
      },
      {
        question: "Is the cheapest provider a good choice?",
        answer:
          "Rarely on its own. Turnover and rework are expensive. Look at how people are recruited, supervised and replaced before comparing prices.",
      },
    ],
  },
  {
    slug: "outsourced-bookkeeping-guide",
    title: "Outsourced bookkeeping: what to hand over and what to keep",
    metaTitle: "Outsourced bookkeeping from India: what to hand over",
    description:
      "How to outsource bookkeeping to an offshore team: tasks to hand over first, what to keep in-house, safe access and a month-end routine that works.",
    topic: "Accounting",
    published: "2026-12-09",
    updated: "2026-12-09",
    services: ["accounting-bookkeeping"],
    blocks: [
      {
        type: "p",
        text: "Bookkeeping is one of the easiest functions to move to an offshore team, because the work is regular, rule-based and done in cloud software. Done well, it gives you cleaner books and a faster month end. Done badly, it creates a second set of problems. Here is how to set it up.",
      },
      { type: "h2", text: "Tasks to hand over first" },
      {
        type: "ul",
        items: [
          "Recording transactions and categorising bank feeds",
          "Reconciling bank, card and payment processor accounts",
          "Entering supplier bills and preparing payment runs for your approval",
          "Raising invoices and following up on overdue payments",
          "Collecting receipts and matching them to expenses",
          "Preparing month-end schedules for review",
        ],
      },
      { type: "h2", text: "What to keep in-house" },
      {
        type: "ul",
        items: [
          "Approving payments and releasing funds",
          "Tax positions and filings, which stay with your CPA or tax adviser",
          "Banking relationships and signing authority",
          "Final sign-off on monthly and annual accounts",
        ],
      },
      { type: "p", text: "A good rule: the offshore team prepares, someone in your business approves." },
      { type: "h2", text: "Set up access safely" },
      {
        type: "ul",
        items: [
          "Give each person their own login, never a shared one",
          "Limit their permissions in QuickBooks or Xero to the tasks they actually do",
          "Turn on multi-factor authentication everywhere",
          "Collect receipts through a document tool rather than email attachments",
          "Keep a list of every system the person can reach, for offboarding",
        ],
      },
      { type: "h2", text: "Build a month-end routine" },
      {
        type: "ol",
        items: [
          "Days 1 to 3: reconcile every bank and card account",
          "Days 3 to 5: review payables and receivables and chase missing documents",
          "Days 5 to 7: prepare accruals, prepayments and adjustments for review",
          "Days 7 to 10: send management reports and a list of open questions",
        ],
      },
      {
        type: "p",
        text: "Adjust the days to the size of your business. What matters is a fixed calendar both sides can rely on.",
      },
      { type: "h2", text: "The time difference helps" },
      {
        type: "p",
        text: "Because India is ahead of North America, work prepared during the Indian day is waiting for you in the morning, and questions raised in the Indian afternoon reach you early in yours.",
      },
      { type: "h2", text: "How GARVHEM does it" },
      {
        type: "p",
        text: "Our [accounting and bookkeeping](/services/accounting-bookkeeping) team works inside your QuickBooks or Xero, with a written report every working day. For a full-time role, [hire a dedicated accountant or bookkeeper](/hire/finance).",
      },
    ],
    faqs: [
      {
        question: "Will an offshore bookkeeper file my taxes?",
        answer:
          "No. They keep the records and prepare working papers. Filing and tax advice stay with your CPA or tax adviser in your own country.",
      },
      {
        question: "Which accounting software do you work in?",
        answer:
          "Most often QuickBooks and Xero. If you use something else, ask and we will tell you honestly.",
      },
    ],
  },
  {
    slug: "manage-remote-team-time-zones",
    title: "How to manage a remote team across time zones",
    metaTitle: "Managing an offshore team in India across time zones",
    description:
      "How to run a remote team in India from the US or Canada: the real time gap, overlap options, handovers, meetings and the signals worth watching.",
    topic: "Operations",
    published: "2026-12-09",
    updated: "2026-12-09",
    services: ["dedicated-offshore-talent"],
    blocks: [
      {
        type: "p",
        text: "When your team is ten hours ahead, the time difference is either a problem or a head start. Which one depends mostly on how you set up the day.",
      },
      { type: "h2", text: "Know the gap" },
      {
        type: "table",
        head: ["Your time zone", "India is ahead by", "9:00 am for you is, in India"],
        rows: [
          ["Eastern (Toronto, New York)", "9.5 to 10.5 hours", "6:30 pm to 7:30 pm"],
          ["Central (Chicago, Winnipeg)", "10.5 to 11.5 hours", "7:30 pm to 8:30 pm"],
          ["Mountain (Denver, Calgary)", "11.5 to 12.5 hours", "8:30 pm to 9:30 pm"],
          ["Pacific (Vancouver, Los Angeles)", "12.5 to 13.5 hours", "9:30 pm to 10:30 pm"],
        ],
      },
      {
        type: "note",
        text: "India does not use daylight saving time, so the gap shrinks by an hour when your clocks go forward in spring.",
      },
      { type: "h2", text: "Pick an overlap model" },
      {
        type: "ul",
        items: [
          "Full overlap: the person works your hours, which means a night shift in India. Best for live customer support and phones.",
          "Partial overlap: two to four shared hours, usually your morning and their evening. Works for most development, finance and admin roles.",
          "Follow the sun: little or no overlap, with written handovers. Works for well-defined, queue-based work.",
        ],
      },
      { type: "h2", text: "Make handovers a habit" },
      {
        type: "p",
        text: "The most useful single practice is a written report at the end of each day: what got done, what is blocked and what comes next. Your morning then starts with answers instead of questions. GARVHEM staff write one every working day in our portal. See [how reporting works](/how-it-works).",
      },
      { type: "h2", text: "Meetings that respect both sides" },
      {
        type: "ul",
        items: [
          "Keep recurring meetings inside the agreed overlap",
          "Share the occasional early or late meeting rather than always asking the same side",
          "Record demos and decisions for anyone who could not attend",
          "Use a calendar that shows both time zones",
        ],
      },
      { type: "h2", text: "Write things down" },
      {
        type: "p",
        text: "Work across time zones depends on clear writing. Keep tickets specific, link the files involved and say what done looks like. A question that takes two minutes in person can cost a day if the answer is not written down.",
      },
      { type: "h2", text: "Watch the right signals" },
      {
        type: "ul",
        items: [
          "Work completed against what was planned",
          "How long questions wait for an answer, on both sides",
          "Attendance within the agreed hours",
          "Repeated blockers that point to missing access or documents",
        ],
      },
    ],
    faqs: [
      {
        question: "Will offshore staff work US or Canadian hours?",
        answer:
          "They can. Night shifts are common in India for support roles. Many other roles work best with partial overlap, which is easier to sustain over years.",
      },
      {
        question: "How much overlap does a remote developer need?",
        answer:
          "Two to four hours is usually enough for stand-ups, reviews and questions, leaving the rest of the day for focused work.",
      },
    ],
  },
  {
    slug: "hire-virtual-assistant",
    title: "Hiring a virtual assistant: the tasks to delegate first",
    metaTitle: "Hire a virtual assistant from India: what to delegate first",
    description:
      "Which tasks to give a virtual assistant first, how to hand them over, how to share access safely and how to tell whether it is working.",
    topic: "Hiring",
    published: "2026-12-09",
    updated: "2026-12-09",
    services: ["dedicated-offshore-talent"],
    blocks: [
      {
        type: "p",
        text: "Most business owners know they need help long before they hire it, often because they are not sure what to hand over. Start with work that is frequent, repeatable and easy to check.",
      },
      { type: "h2", text: "Tasks to delegate first" },
      {
        type: "ul",
        items: [
          "Inbox triage: sorting, labelling and drafting replies for you to approve",
          "Calendar management and meeting scheduling",
          "Data entry into your CRM, spreadsheets or accounting tool",
          "Research on suppliers, prospects, competitors and travel options",
          "Formatting reports, slides and proposals",
          "Follow-ups with clients and suppliers using your templates",
        ],
      },
      { type: "h2", text: "Hand over in three steps" },
      {
        type: "ol",
        items: [
          "Record yourself doing the task once, with your screen and a spoken explanation",
          "Let the assistant do it while you review every result for the first week",
          "Move to spot checks once the quality is steady",
        ],
      },
      { type: "h2", text: "Share access without sharing passwords" },
      {
        type: "ul",
        items: [
          "Use mailbox and calendar delegation in Google Workspace or Microsoft 365 instead of your password",
          "Keep shared logins in a password manager that shares item by item",
          "Give the minimum permissions each tool allows",
          "Keep a list of everything shared so you can remove it in one go",
        ],
      },
      { type: "h2", text: "Measure whether it is working" },
      {
        type: "p",
        text: "Track the hours you get back each week, how quickly email is answered and how many tasks come back for correction. If corrections are still high after the first month, the brief or the fit needs attention.",
      },
      { type: "h2", text: "Dedicated or shared?" },
      {
        type: "p",
        text: `A shared assistant costs less but splits attention across several clients. A dedicated assistant works only for you and builds up context about how you work. Through GARVHEM a dedicated full-time assistant starts from ${usd("Virtual Assistant")} a month. See [virtual assistant roles](/hire/assistants) and [pricing](/pricing).`,
      },
    ],
    faqs: [
      {
        question: "Can a virtual assistant work my hours?",
        answer:
          "Yes, if you need it. Many assistants share a few hours with you and handle the rest of the work while you are offline.",
      },
      {
        question: "How do I keep my data safe with a virtual assistant?",
        answer:
          "Use individual logins, a password manager and the minimum permissions in each tool, and have an NDA signed before access is granted.",
      },
    ],
  },
  {
    slug: "offshore-team-data-security",
    title: "Data security with an offshore team: a practical checklist",
    metaTitle: "Offshore team data security checklist",
    description:
      "A checklist for keeping data safe with offshore staff: contracts, accounts, devices, monitoring, offboarding and the questions to ask a provider.",
    topic: "Security",
    published: "2026-12-09",
    updated: "2026-12-09",
    services: ["dedicated-offshore-talent", "it-support"],
    blocks: [
      {
        type: "p",
        text: "Many security problems with remote teams come from ordinary gaps: shared passwords, broad permissions and accounts that were never closed. None of them is hard to fix. Work through this list before the first day and review it every quarter.",
      },
      { type: "h2", text: "Contracts" },
      {
        type: "ul",
        items: [
          "An NDA signed before any access is granted",
          "Intellectual property assigned to your company",
          "Clear rules on where your data may be stored and processed",
          "The right to ask how your data is handled",
        ],
      },
      { type: "h2", text: "Accounts and access" },
      {
        type: "ul",
        items: [
          "One named account per person in every system, never shared logins",
          "Single sign-on where your tools support it",
          "Multi-factor authentication on everything",
          "Only the access the role needs",
          "Extra approval for production systems and money movements",
        ],
      },
      { type: "h2", text: "Devices and networks" },
      {
        type: "ul",
        items: [
          "Company-managed laptops with disk encryption and automatic updates",
          "Endpoint protection and an automatic screen lock",
          "No client data on personal devices or USB drives",
          "A VPN or similar controlled access for internal systems",
        ],
      },
      { type: "h2", text: "Monitoring" },
      {
        type: "ul",
        items: [
          "Audit logs turned on in your key tools",
          "Alerts for unusual sign-ins",
          "An access review every quarter",
        ],
      },
      { type: "h2", text: "Offboarding" },
      {
        type: "ol",
        items: [
          "Disable accounts on the last day",
          "Change any shared secrets the person could see",
          "Recover or wipe devices",
          "Transfer ownership of files and documents",
          "Record what was done and when",
        ],
      },
      { type: "h2", text: "Questions to ask a provider" },
      {
        type: "ul",
        items: [
          "Who owns the laptops, and how are they managed?",
          "How quickly are accounts removed when someone leaves?",
          "What security training do staff receive?",
          "Which certifications do you hold, and can we see the evidence?",
          "What happens to our data when the contract ends?",
        ],
      },
      {
        type: "p",
        text: "At GARVHEM, staff sign an NDA before they start, use equipment we provide and work inside accounts you control. See [how it works](/how-it-works) or ask us any of the questions above.",
      },
    ],
    faqs: [
      {
        question: "Should offshore staff use their own laptops?",
        answer:
          "Preferably not. Managed devices let you enforce encryption, updates and remote wipe, which personal laptops do not.",
      },
      {
        question: "What is the most important single control?",
        answer:
          "Multi-factor authentication on individual accounts. It stops most password-based attacks and makes access easy to remove.",
      },
    ],
  },
];

export const getGuide = (slug: string) => guides.find((g) => g.slug === slug);

/** About 220 words a minute. */
export function readingMinutes(guide: Guide): number {
  const text = guide.blocks
    .flatMap((b) => {
      if (b.type === "ul" || b.type === "ol") return b.items;
      if (b.type === "table") return b.rows.flat();
      return [b.text];
    })
    .join(" ");
  return Math.max(1, Math.round(text.split(/\s+/).length / 220));
}

/** Text with [label](/path) links removed, for structured data and meta tags. */
export const plainText = (text: string) => text.replace(/\[([^\]]+)\]\(([^)]+)\)/g, "$1");
