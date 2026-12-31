import type { ModelStatus, PartId, PartMeta } from "./types.js";

export const DOCUMENT_VISION = {
  title: "Software Business Models & Growth Opportunities",
  subtitle: "Personal Business Exploration Document",
  longTermVision:
    "Build an independent software company through technical skills, real-world problem solving, community, products, partnerships, and sustainable revenue.",
  overallVisionIntro:
    "The long-term objective is to combine these capabilities into an independent software company.",
  pillars: [
    { label: "Services:", text: "Generate project revenue and establish business relationships." },
    { label: "Products:", text: "Create reusable software and recurring revenue opportunities." },
    { label: "Community:", text: "Build trust, visibility, feedback, and distribution." },
    { label: "Research:", text: "Discover new problems and product opportunities." },
    { label: "Partnerships:", text: "Expand development capacity and reach new customers." },
    { label: "Personal growth:", text: "Improve technical, commercial, financial, and leadership capabilities." }
  ],
  guidingPrincipleParagraphs: [
    "Not every activity needs to generate immediate income. Some activities build skills, some build an audience, some generate relationships, and others generate revenue.",
    "The objective is to make these efforts contribute progressively towards owning and operating a sustainable software company."
  ],
  footnote: "This is an exploration catalogue, not a commitment to launch every model."
} as const;

export const PARTS_META: PartMeta[] = [
  {
    id: "part-1",
    label: "PART 1: SERVICE-BASED BUSINESS MODELS",
    short: "Part 1 · Services",
    color: "#2563eb"
  },
  {
    id: "part-2",
    label: "PART 2: SOFTWARE PRODUCT BUSINESS MODELS",
    short: "Part 2 · Products",
    color: "#7c3aed"
  },
  {
    id: "part-3",
    label: "PART 3: ECOSYSTEM AND COMMUNITY-LED BUSINESS MODELS",
    short: "Part 3 · Ecosystem",
    color: "#059669"
  },
  {
    id: "part-4",
    label: "PART 4: SKILL-LEVERAGING AND DREAM-BUILDING PATHS",
    short: "Part 4 · Foundations",
    color: "#d97706",
    intro:
      "These are not necessarily independent revenue models. They are activities that build the foundation for the future company."
  },
  {
    id: "custom",
    label: "CUSTOM BUSINESS MODELS",
    short: "Custom",
    color: "#db2777"
  }
];

export interface SeedModel {
  slug: string;
  partId: PartId;
  code: string;
  title: string;
  status: ModelStatus;
  what: string;
  which: string;
  how: string;
  goalNote: string;
  order: number;
}

export const CATEGORY_PREFIX: Record<PartId, string> = {
  "part-1": "SVC",
  "part-2": "PRD",
  "part-3": "ECO",
  "part-4": "FND",
  custom: "CST"
};

export const CATEGORY_ORDER: Record<PartId, number> = {
  "part-1": 1,
  "part-2": 2,
  "part-3": 3,
  "part-4": 4,
  custom: 5
};

export const SEED_MODELS: SeedModel[] = [
  // PART 1: SERVICE-BASED BUSINESS MODELS (SVC-01 .. SVC-04)
  {
    slug: "p1-1",
    partId: "part-1",
    code: "SVC-01",
    title: "1. Direct Freelancing",
    status: "not-started",
    what: "Provide software development services directly to individuals, startups, and businesses.",
    which: "Businesses needing websites, web applications, dashboards, APIs, integrations, or maintenance.",
    how: "Find clients, understand their requirements, quote a price, develop the solution, deliver it, and offer maintenance.",
    goalNote: "",
    order: 1001
  },
  {
    slug: "p1-2",
    partId: "part-1",
    code: "SVC-02",
    title: "2. External Development Partner",
    status: "not-started",
    what: "Work as an independent freelance or contract developer for existing software companies.",
    which: "Small IT companies, startups, and software agencies that need additional development capacity.",
    how: "Approach companies, showcase your technical capabilities, negotiate availability and payment, and handle assigned development work.",
    goalNote: "",
    order: 1002
  },
  {
    slug: "p1-3",
    partId: "part-1",
    code: "SVC-03",
    title: "3. White-Label Development Partnership",
    status: "not-started",
    what: "Develop software for another company that sells the solution under its own brand.",
    which: "Digital marketing agencies, web development agencies, IT consultancies, and software service providers.",
    how: "Establish partnerships, receive their client requirements, develop the applications behind the scenes, and charge project or maintenance fees.",
    goalNote: "",
    order: 1003
  },
  {
    slug: "p1-4",
    partId: "part-1",
    code: "SVC-04",
    title: "4. Research-Led Business Solutions",
    status: "not-started",
    what: "Discover operational problems in industries and build customised software solutions to solve them.",
    which: "Manufacturing, publishing, hospitality, healthcare administration, logistics, distribution, and other business sectors.",
    how: "Research an industry, identify recurring problems, validate them with businesses, build a working demo, pitch the solution, and earn through implementation and support.",
    goalNote: "",
    order: 1004
  },
  // PART 2: SOFTWARE PRODUCT BUSINESS MODELS (PRD-01 .. PRD-08)
  {
    slug: "p2-5",
    partId: "part-2",
    code: "PRD-01",
    title: "1. Public Self-Serve Tools",
    status: "not-started",
    what: "Build free online utilities that solve common problems for a large audience.",
    which: "Individuals, students, professionals, and businesses searching for solutions such as PDF conversion, image compression, file conversion, and document processing.",
    how: "Develop publicly accessible tools, publish them online, attract organic traffic, and monetise through advertisements, premium features, or usage limits.",
    goalNote: "",
    order: 2001
  },
  {
    slug: "p2-6",
    partId: "part-2",
    code: "PRD-02",
    title: "2. Micro-SaaS",
    status: "not-started",
    what: "Develop a small subscription-based application that solves one specific problem.",
    which: "Individuals, freelancers, startups, and small businesses with recurring needs.",
    how: "Build a focused application, provide a free trial or basic plan, and charge monthly or annually for advanced functionality.",
    goalNote: "",
    order: 2002
  },
  {
    slug: "p2-7",
    partId: "part-2",
    code: "PRD-03",
    title: "3. Niche SaaS",
    status: "not-started",
    what: "Develop specialised software for a particular industry, profession, or community.",
    which: "Journal publishers, manufacturers, hotels, clinics, educational institutions, and other niche markets.",
    how: "Understand industry workflows, build reusable software, acquire businesses in that niche, and generate subscription or licensing revenue.",
    goalNote: "",
    order: 2003
  },
  {
    slug: "p2-8",
    partId: "part-2",
    code: "PRD-04",
    title: "4. Developer Tools and APIs",
    status: "not-started",
    what: "Build technical services that other developers can integrate into their applications.",
    which: "Software developers, development agencies, startups, and technology companies.",
    how: "Develop APIs or developer utilities, provide documentation and free usage tiers, and charge based on subscriptions, requests, or processing volume.",
    goalNote: "",
    order: 2004
  },
  {
    slug: "p2-9",
    partId: "part-2",
    code: "PRD-05",
    title: "5. Open-Source Software Business",
    status: "not-started",
    what: "Develop software with publicly available source code that people can use, inspect, and contribute to.",
    which: "Developer communities, businesses, technical teams, and organisations looking for reusable software.",
    how: "Publish the source code, build a community, maintain the project, and monetise through hosted services, premium features, enterprise support, or custom deployments.",
    goalNote: "",
    order: 2005
  },
  {
    slug: "p2-10",
    partId: "part-2",
    code: "PRD-06",
    title: "6. Templates and Digital Products",
    status: "not-started",
    what: "Create reusable development assets and sell them repeatedly.",
    which: "Developers, designers, freelancers, agencies, and startup founders.",
    how: "Develop MERN starter kits, admin dashboards, UI components, website templates, or WordPress themes and sell them through marketplaces or your own platform.",
    goalNote: "",
    order: 2006
  },
  {
    slug: "p2-11",
    partId: "part-2",
    code: "PRD-07",
    title: "7. Plugins and Extensions",
    status: "not-started",
    what: "Build additional functionality for existing software platforms.",
    which: "Users of WordPress, Shopify, Chrome, VS Code, Figma, and other established ecosystems.",
    how: "Identify missing platform functionality, develop an extension, publish it in the relevant marketplace, and monetise through premium licences or subscriptions.",
    goalNote: "",
    order: 2007
  },
  {
    slug: "p2-12",
    partId: "part-2",
    code: "PRD-08",
    title: "8. Data and Information Products",
    status: "not-started",
    what: "Collect, organise, process, and present useful information as a product.",
    which: "Businesses, researchers, professionals, investors, and industry-specific users who need structured information.",
    how: "Gather legitimate data, clean and organise it, build searchable databases or dashboards, and offer paid access, reports, subscriptions, or APIs.",
    goalNote: "",
    order: 2008
  },
  // PART 3: ECOSYSTEM AND COMMUNITY-LED BUSINESS MODELS (ECO-01 .. ECO-02)
  {
    slug: "p3-13",
    partId: "part-3",
    code: "ECO-01",
    title: "1. Free-Tool Ecosystem and Data-Driven Business Intelligence",
    status: "not-started",
    what: "Use free tools, research platforms, public information, and voluntary user feedback to understand markets and discover future product opportunities.",
    which: "Industries, professional communities, public forums, search trends, business directories, and people who voluntarily share their problems and requirements.",
    how: "Research using platforms such as Google Trends, Reddit, LinkedIn, Google Forms, GitHub, and public industry resources. Organise findings, identify recurring problems, validate opportunities, and use insights to develop future products.",
    goalNote: "",
    order: 3001
  },
  {
    slug: "p3-14",
    partId: "part-3",
    code: "ECO-02",
    title: "2. Community-Led Product Ecosystem",
    status: "not-started",
    what: "Build a community around an industry, profession, or common problem before introducing commercial products.",
    which: "Developers, business owners, publishers, manufacturers, freelancers, and other specialised communities.",
    how: "Build an audience through social platforms, provide free tools and useful information, encourage discussions and feedback, understand community requirements, and gradually introduce premium products and services.",
    goalNote: "",
    order: 3002
  },
  // PART 4: SKILL-LEVERAGING AND DREAM-BUILDING PATHS (FND-01 .. FND-06)
  {
    slug: "p4-1",
    partId: "part-4",
    code: "FND-01",
    title: "1. Public Learning and Building",
    status: "not-started",
    what: "Continuously improve technical and business skills through practical experimentation.",
    which: "New technologies, frameworks, software architecture, security, deployment, and real-world problems.",
    how: "Build projects, experiment with tools, document lessons, and share your progress publicly.",
    goalNote: "",
    order: 4001
  },
  {
    slug: "p4-2",
    partId: "part-4",
    code: "FND-02",
    title: "2. Social Media and Personal Branding",
    status: "not-started",
    what: "Build a professional identity and an audience around your skills and solutions.",
    which: "LinkedIn, Instagram, YouTube, X, and relevant professional platforms.",
    how: "Publish project demonstrations, problem-solving ideas, technical explanations, industry observations, and useful content.",
    goalNote: "",
    order: 4002
  },
  {
    slug: "p4-3",
    partId: "part-4",
    code: "FND-03",
    title: "3. Open-Source Contributions",
    status: "not-started",
    what: "Build public credibility and collaborate with developers around the world.",
    which: "GitHub projects, developer communities, and open-source organisations.",
    how: "Contribute to existing projects, publish reusable libraries, resolve issues, and maintain your own repositories.",
    goalNote: "",
    order: 4003
  },
  {
    slug: "p4-4",
    partId: "part-4",
    code: "FND-04",
    title: "4. Community Building",
    status: "not-started",
    what: "Establish relationships with people who share similar interests or business problems.",
    which: "LinkedIn groups, Discord, Reddit, WhatsApp communities, and dedicated forums.",
    how: "Share knowledge, organise discussions, provide resources, encourage collaboration, and build trust.",
    goalNote: "",
    order: 4004
  },
  {
    slug: "p4-5",
    partId: "part-4",
    code: "FND-05",
    title: "5. Research and Market Intelligence",
    status: "not-started",
    what: "Understand how industries operate and identify opportunities before investing in product development.",
    which: "Industry reports, business publications, research platforms, public discussions, and direct business interactions.",
    how: "Study workflows, collect relevant public information, interview willing participants, identify recurring inefficiencies, and validate opportunities.",
    goalNote: "",
    order: 4005
  },
  {
    slug: "p4-6",
    partId: "part-4",
    code: "FND-06",
    title: "6. Professional Network Development",
    status: "not-started",
    what: "Build long-term relationships that can create opportunities for collaboration and business.",
    which: "Founders, startup owners, developers, agencies, entrepreneurs, and potential partners.",
    how: "Participate in professional communities, attend relevant events, share useful work, collaborate, and maintain relationships.",
    goalNote: "",
    order: 4006
  }
];
