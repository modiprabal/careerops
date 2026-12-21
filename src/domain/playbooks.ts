import type { CareerStreamId, MasterProfile, ResumeData } from './types';

export interface CareerStreamPlaybook {
  id: CareerStreamId;
  name: string;
  shortName: string;
  tagline: string;
  emergingRoles: string[];
  recommendedPages: { min: number; max: number; maxWords: number };
  publicationsSectionTitle: string;
  skillCategoryPresets: string[];
  authoritativeVerbs: string[];
  supportVerbs: string[];
  highScrutinyTerms: string[];
  acronymPairs: Array<{ acronym: string; expansion: string }>;
  guardrailSummary: string;
  ndaReminder?: string;
  sampleJd: {
    company: string;
    role: string;
    location: string;
    jd: string;
  };
}

export const CAREER_PLAYBOOKS: Record<CareerStreamId, CareerStreamPlaybook> = {
  software_ai: {
    id: 'software_ai',
    name: 'Software, AI & Cloud Engineering',
    shortName: 'Software & AI',
    tagline: 'Sharp 1-page, XYZ-verified resumes for AI engineers, MLOps, backend, and security.',
    emergingRoles: [
      'Applied AI & Systems Engineer',
      'AI / Machine Learning Engineer',
      'Forward-Deployed Engineer',
      'MLOps & AI Infrastructure Engineer',
      'Distributed Systems Engineer',
    ],
    recommendedPages: { min: 1, max: 1, maxWords: 640 },
    publicationsSectionTitle: 'OPEN SOURCE, PATENTS & PUBLICATIONS',
    skillCategoryPresets: [
      'Languages',
      'AI / ML & LLM Frameworks',
      'Backend, Cloud & MLOps',
      'Databases & Data Pipelines',
    ],
    authoritativeVerbs: ['Architected', 'Engineered', 'Shipped', 'Scaled', 'Reduced', 'Automated'],
    supportVerbs: ['Contributed to', 'Collaborated on', 'Maintained', 'Assisted with', 'Integrated'],
    highScrutinyTerms: [
      'PyTorch',
      'RAG',
      'Fine-tuning',
      'Kubernetes',
      'Terraform',
      'Distributed Systems',
      'SOC 2',
      'CUDA',
      'vLLM',
      'LangGraph',
      'Kafka',
      'PostgreSQL',
      'Snowflake',
      'FastAPI',
      'TypeScript',
      'Rust',
      'Go',
    ],
    acronymPairs: [
      { acronym: 'RAG', expansion: 'Retrieval-Augmented Generation' },
      { acronym: 'RBAC', expansion: 'Role-Based Access Control' },
      { acronym: 'CI/CD', expansion: 'Continuous Integration and Continuous Deployment' },
    ],
    guardrailSummary:
      'Enforces tight 1-page focus, flags unbacked top skills (anti-buzzword stuffing), and audits bullets for measurable XYZ impact (latency, throughput, cost, accuracy).',
    sampleJd: {
      company: 'Veridian AI Labs',
      role: 'Senior Applied AI Systems Engineer',
      location: 'Bengaluru (Hybrid)',
      jd: 'Join our core platform team building production Retrieval-Augmented Generation (RAG) and Text-to-SQL agent workflows. Required: Python, TypeScript, FastAPI, PostgreSQL or Snowflake, PyTorch / Transformers, LangChain or LlamaIndex, Docker, AWS, and CI/CD evaluation harnesses. Nice to have: CUDA kernel optimization, vLLM, and SOC 2 compliance.',
    },
  },
  biotech: {
    id: 'biotech',
    name: 'Biotech, Biopharma & Life Sciences',
    shortName: 'Biotech & Pharma',
    tagline: 'Compliance-accurate resumes for process engineering, bioinformatics, and lab automation.',
    emergingRoles: [
      'Downstream / Upstream Process Engineer',
      'Bioinformatics Scientist',
      'Computational Biologist',
      'Lab & Process Automation Specialist',
      'Qualification / CSV Engineer',
    ],
    recommendedPages: { min: 1, max: 2, maxWords: 950 },
    publicationsSectionTitle: 'RESEARCH & PUBLICATIONS',
    skillCategoryPresets: [
      'Bioprocess & Analytical Systems',
      'Equipment & Control Software',
      'Commissioning, Qualification & CSV',
      'Regulatory & Quality Management (QMS)',
    ],
    authoritativeVerbs: ['Developed', 'Configured', 'Authored', 'Executed', 'Led', 'Validated'],
    supportVerbs: ['Supported', 'Participated in', 'Coordinated', 'Assisted with', 'Reviewed'],
    highScrutinyTerms: [
      'IQ/OQ/PQ',
      'CSV',
      'Computer System Validation',
      'Process Validation',
      'cGMP',
      'FDA',
      'IND',
      'BLA',
      'SCADA',
      'PLC',
      'MES',
      'CAPA',
      'Cleaning Validation',
      'Root Cause Analysis',
    ],
    acronymPairs: [
      { acronym: 'TFF', expansion: 'Tangential Flow Filtration' },
      { acronym: 'CAPA', expansion: 'Corrective and Preventive Action' },
      { acronym: 'QMS', expansion: 'Quality Management System' },
      { acronym: 'DSP', expansion: 'Downstream Processing' },
      { acronym: 'CSV', expansion: 'Computer System Validation' },
    ],
    guardrailSummary:
      'Enforces strict veracity on regulated validation/QMS claims, checks acronym expansion on first mention, and supports 2-page industry CV hybrid format.',
    sampleJd: {
      company: 'BioNova Biologics',
      role: 'Downstream Process Engineer - Biologics',
      location: 'Bengaluru (Onsite)',
      jd: 'Seeking a Downstream Process Engineer with 3+ years in biopharmaceutical manufacturing. Must have hands-on experience with UNICORN Software, Chromatography Systems, Tangential Flow Filtration (TFF), Viral Filtration, Equipment Qualification (FAT/SAT/IQ/OQ), Computer System Validation (CSV), TrackWise QMS, CAPA, Change Control, and cGMP guidelines. Experience with Process Validation and SCADA is a plus.',
    },
  },
  hardware: {
    id: 'hardware',
    name: 'Hardware, Semiconductors & Robotics',
    shortName: 'Hardware & Silicon',
    tagline: 'NDA-safe, spec-rich resumes for VLSI/ASIC, PCB/RF, embedded firmware, and robotics.',
    emergingRoles: [
      'VLSI / ASIC Hardware Engineer',
      'FPGA / RTL Design Engineer',
      'Embedded Systems & Firmware Engineer',
      'Robotics Controls & Perception Engineer',
      'High-Speed PCB & Bring-up Engineer',
    ],
    recommendedPages: { min: 1, max: 2, maxWords: 850 },
    publicationsSectionTitle: 'PATENTS, TAPE-OUTS & PUBLICATIONS',
    skillCategoryPresets: [
      'EDA & CAD Tools',
      'Hardware Protocols & Interfaces',
      'Lab Instrumentation & Bring-up',
      'Embedded, Firmware & Scripting',
    ],
    authoritativeVerbs: ['Architected', 'Designed', 'Taped out', 'Brought up', 'Verified', 'Optimized'],
    supportVerbs: ['Assisted with', 'Supported', 'Debugged', 'Contributed to', 'Characterized'],
    highScrutinyTerms: [
      'Tape-out',
      'RTL',
      'ASIC',
      'FPGA',
      'PCIe Gen 4',
      'PCIe Gen 5',
      'DDR5',
      'RF',
      'EMI/EMC',
      'DFM',
      'DFT',
      'ATE',
      'Altium Designer',
      'Cadence Allegro',
      'SystemVerilog',
      'UVM',
      'RTOS',
    ],
    acronymPairs: [
      { acronym: 'DFM', expansion: 'Design for Manufacturing' },
      { acronym: 'DFT', expansion: 'Design for Testability' },
      { acronym: 'EMC', expansion: 'Electromagnetic Compatibility' },
      { acronym: 'RTOS', expansion: 'Real-Time Operating System' },
    ],
    guardrailSummary:
      'Preserves searchable specs and full EDA tool names (Altium Designer, Cadence Allegro) while keeping unreleased product codenames NDA-safe.',
    ndaReminder:
      'Keep unreleased product codenames confidential, while preserving searchable specs (protocols, layer counts, power/yield deltas, and EDA tools).',
    sampleJd: {
      company: 'Aether Silicon Systems',
      role: 'Senior Hardware Engineer - AI Systems',
      location: 'Hyderabad (Hybrid)',
      jd: 'Hiring a Senior Hardware Engineer to design next-generation AI accelerator carrier boards. Required: Altium Designer or Cadence Allegro, high-speed PCB layout (PCIe Gen 4, DDR5), Signal Integrity / Power Integrity analysis, lab bring-up with Oscilloscopes and VNA, Python test automation, Design for Manufacturing (DFM), and EMI/EMC pre-compliance. Experience with FPGA / RTL or ASIC tape-outs is a plus.',
    },
  },
  product_ops: {
    id: 'product_ops',
    name: 'Product, Strategy & Operations',
    shortName: 'Product & Strategy',
    tagline: 'Outcome-driven resumes for AI PMs, technical PMs, and strategy/operations leads.',
    emergingRoles: [
      'AI Product Manager',
      'Technical Product Manager',
      'AI Transformation Strategist',
      'Product Operations Lead',
      'Growth & Monetization PM',
    ],
    recommendedPages: { min: 1, max: 1, maxWords: 640 },
    publicationsSectionTitle: 'SPEAKING, PATENTS & WRITING',
    skillCategoryPresets: [
      'Product Strategy & Discovery',
      'AI & Analytics Tooling',
      'Technical Fluency',
      'Go-to-Market & Growth',
    ],
    authoritativeVerbs: ['Launched', 'Owned', 'Grew', 'Defined', 'Prioritized', 'Drove'],
    supportVerbs: ['Partnered with', 'Coordinated', 'Supported', 'Contributed to', 'Analyzed'],
    highScrutinyTerms: [
      '0-to-1',
      'P&L Ownership',
      'ARR',
      'PLG',
      'A/B Testing',
      'SQL',
      'LLM Evaluation',
      'Enterprise GTM',
      'OKRs',
      'Pricing Strategy',
    ],
    acronymPairs: [
      { acronym: 'ARR', expansion: 'Annual Recurring Revenue' },
      { acronym: 'PLG', expansion: 'Product-Led Growth' },
      { acronym: 'GTM', expansion: 'Go-to-Market' },
    ],
    guardrailSummary:
      'Separates true roadmap/P&L ownership from cross-functional support and checks every bullet for clear business KPIs.',
    sampleJd: {
      company: 'PulseFlow Fintech',
      role: 'Senior AI Product Manager',
      location: 'Gurugram (Hybrid)',
      jd: 'Lead 0-to-1 AI workflow products for enterprise finance teams. Required: 4+ years Product Management, Product-Led Growth (PLG), A/B Testing, SQL, LLM Evaluation Rubrics, Enterprise GTM, and Pricing Strategy. P&L Ownership is a plus.',
    },
  },
  custom: {
    id: 'custom',
    name: 'Custom Career Stream',
    shortName: 'Custom',
    tagline: 'Flexible ATS and veracity guardrails for any specialized role or hybrid track.',
    emergingRoles: ['Custom Target Role'],
    recommendedPages: { min: 1, max: 2, maxWords: 800 },
    publicationsSectionTitle: 'PROJECTS, PATENTS & PUBLICATIONS',
    skillCategoryPresets: ['Core Domain Skills', 'Tools & Platforms', 'Methodologies & Standards'],
    authoritativeVerbs: ['Led', 'Built', 'Designed', 'Delivered', 'Improved', 'Implemented'],
    supportVerbs: ['Supported', 'Assisted with', 'Coordinated', 'Participated in', 'Reviewed'],
    highScrutinyTerms: [],
    acronymPairs: [],
    guardrailSummary:
      'Applies core 2026 ATS formatting, XYZ bullet impact, date standardization, and veracity checks.',
    sampleJd: {
      company: 'Deccan Operations Group',
      role: 'Operations & Automation Lead',
      location: 'Pune (Hybrid)',
      jd: 'Looking for an Operations Lead skilled in Process Mapping, SQL, SOP Authoring, Vendor Coordination, and cross-functional reporting automation.',
    },
  },
};

export const PLAYBOOK_LIST: CareerStreamPlaybook[] = Object.values(CAREER_PLAYBOOKS);

export function createSampleProfile(streamId: CareerStreamId): MasterProfile {
  const now = new Date().toISOString();
  const baseDefaults = {
    dateFormat: 'MM/YYYY' as const,
    density: 'standard' as const,
  };

  const samples: Record<CareerStreamId, ResumeData> = {
    software_ai: {
      dateFormat: 'Mon YYYY',
      density: 'compact',
      name: 'Prabal Modi',
      headline: 'Data Scientist & Forward Deployed AI Engineer | Enterprise GenAI, Python/SQL & Client Delivery',
      location: 'Bengaluru, India',
      phone: '+91-7355765828',
      email: 'modiprabal@gmail.com',
      linkedin: 'https://www.linkedin.com/in/modiprabal',
      github: 'https://github.com/modiprabal',
      portfolio: 'https://modiprabal.github.io',
      otherLink: '',
      summary:
        'Data Scientist and Forward Deployed AI Engineer (IIT Roorkee, 5.5+ years across Visa, Sigmoid, and Fractal Analytics) partnering directly with enterprise clients to turn ambiguous business problems into production AI workflows and commercial impact. Combines Python, SQL, statistical modeling, and LLM engineering (Text-to-SQL, RAG, automated evaluation) with rapid 0-to-1 delivery via spec-driven AI-assisted development.',
      skills: [
        {
          id: 'sk-s1',
          category: 'Core Languages & Data',
          items: 'Python, SQL, PySpark, PostgreSQL, Snowflake, Snowpark',
        },
        {
          id: 'sk-s2',
          category: 'GenAI & LLM Systems',
          items:
            'AWS Bedrock, Claude, Text-to-SQL, Retrieval-Augmented Generation (RAG), LangChain, LlamaIndex, ChromaDB, Agentic Workflows, Automated Evaluation',
        },
        {
          id: 'sk-s3',
          category: 'Data Science, ML & Client Analytics',
          items:
            'Statistical Modeling, Credit Card Campaign Analytics, Portfolio Segmentation, Propensity Scoring, PyTorch, Transformers, NER, Whisper ASR, AI4Bharat IndicTrans, Fine-Tuning',
        },
        {
          id: 'sk-s4',
          category: 'Forward-Deployed Delivery & MLOps',
          items:
            'Enterprise Client Delivery, Problem Scoping, FastAPI, Docker, AWS, MLflow, Cloudflare Workers, Spec-Driven AI-Assisted Development',
        },
      ],
      experience: [
        {
          id: 'exp-s1',
          title: 'Data Scientist',
          company: 'Visa',
          location: 'Bengaluru, India',
          dates: 'May 2025 - Present',
          bullets: [
            'Architected internal AI tools and agentic workflows on frontier foundation models within Visa Consulting and Analytics (VCA), standardizing and accelerating analytical delivery across consulting engagements.',
            'Led end-to-end enterprise client delivery for financial-institution issuers (problem scoping, Python and SQL modeling, executive readouts) across credit card campaign analytics, acquisition, and spend-lift programs.',
            'Engineered reusable portfolio segmentation, propensity scoring, and KPI benchmarking pipelines over large-scale payment datasets, converting transaction behavior into actionable client recommendations.',
          ],
        },
        {
          id: 'exp-s2',
          title: 'Senior Data Scientist',
          company: 'Sigmoid',
          location: 'Bengaluru, India',
          dates: 'Aug 2024 - May 2025',
          bullets: [
            'Architected a Claude 3.7 Text-to-SQL-to-text conversational framework on AWS Bedrock enabling enterprise stakeholders to run self-serve multi-turn queries across 9 interrelated Snowflake tables.',
            'Engineered an automated evaluation pipeline benchmarking LLM-generated SQL queries against ground truth via dynamic schema-driven test generation for client-grade reporting accuracy.',
            'Shipped a client-facing Next.js, FastAPI, and Snowpark AI analytics dashboard integrated with Claude 3.5 on AWS Bedrock, earning a Brilliant Beginner award nomination.',
          ],
        },
        {
          id: 'exp-s3',
          title: 'Data Scientist',
          company: 'Fractal Analytics',
          location: 'Bengaluru, India',
          dates: 'Jul 2021 - Jul 2024',
          bullets: [
            'Engineered FastAPI LLM orchestration pipelines (LangChain, LlamaIndex, ChromaDB) for Retrieval-Augmented Generation (RAG) consultative sales workflows and trained a PyTorch and Transformers NER model reaching 92% accuracy on Flyfish.ai.',
            'Deployed PyTorch call-center analytics over Whisper ASR transcripts in FastAPI and Docker microservices with MLflow tracking on Senseforth.ai, reducing AWS inference costs by 30% and fine-tuning AI4Bharat IndicTrans for multilingual enterprise clients.',
            'Integrated Python and PySpark distributed analytics pipelines inside an enterprise codebase with automated end-to-end verification on Streamflux.',
          ],
        },
      ],
      projects: [
        {
          id: 'proj-s1',
          name: 'Shaadi Aangan',
          subtitle: 'B2B2C Multi-Tenant Wedding Planning SaaS',
          link: '[shaadiaangan.com](https://www.shaadiaangan.com)',
          bullets: [
            'Built and launched a production SaaS via spec-driven AI-assisted development spanning 122 Prisma and PostgreSQL models, 129 routes, 91 screens, WhatsApp RSVPs, and Role-Based Access Control (RBAC) across 5 isolated financial visibility classes.',
          ],
        },
        {
          id: 'proj-s2',
          name: 'AgentTuber',
          subtitle: 'Autonomous Multi-Channel AI Media Pipeline',
          link: '',
          bullets: [
            'Engineered an automated Python, Remotion, and Cloudflare Workers control plane (D1, R2, 5-min Cron) rendering 36 episodes with ffprobe QA gates and zero-copy publishing across 5 channels.',
          ],
        },
        {
          id: 'proj-s3',
          name: 'EnclaveDrop',
          subtitle: 'Offline Encrypted Mac-to-Android File Transfer',
          link: '[GitHub](https://github.com/modiprabal/enclavedrop)',
          bullets: [
            'Shipped a 1.1 MB zero-dependency macOS utility via spec-driven AI-assisted development for 100% offline LAN transfer using optical QR fragment key exchange and RFC 8439 ChaCha20-Poly1305 AEAD (25/25 security audit vectors passing).',
          ],
        },
      ],
      education: [
        {
          id: 'edu-s1',
          degree: 'B.Tech in Metallurgical and Materials Engineering',
          institution: 'Indian Institute of Technology (IIT) Roorkee',
          location: 'Roorkee, India',
          dates: '2017 - 2021',
          details: ['CGPA: 8.03 / 10.0'],
        },
      ],
      publicationsOrPatents: [],
      certifications: [],
    },
    biotech: {
      ...baseDefaults,
      name: 'Ananya Rao',
      headline: 'Downstream Process Engineer | Equipment Recipe Development | Qualification & QMS',
      location: 'Bengaluru, India',
      phone: '+91 98450 11223',
      email: 'ananya.rao@example.in',
      linkedin: 'linkedin.com/in/ananya-rao-bioprocess',
      github: '',
      portfolio: '',
      otherLink: '',
      summary:
        'Downstream Process Engineer with 3+ years of biologics manufacturing experience specializing in automated equipment recipe creation, Chromatography and Tangential Flow Filtration (TFF) systems, equipment qualification support, and Quality Management System (QMS) compliance under cGMP guidelines.',
      skills: [
        {
          id: 'sk-1',
          category: 'Bioprocess & Analytical Systems',
          items: 'Chromatography Systems, Tangential Flow Filtration (TFF), Viral Filtration, Depth Filtration, Column Packing',
        },
        {
          id: 'sk-2',
          category: 'Equipment & Control Software',
          items: 'UNICORN Software (Method Editor, Phase Programming), Merck CCP, PALL System Software',
        },
        {
          id: 'sk-3',
          category: 'Regulatory & Quality Management (QMS)',
          items: 'cGMP Guidelines, TrackWise, Change Control, Corrective and Preventive Action (CAPA), Deviation Investigations',
        },
      ],
      experience: [
        {
          id: 'exp-1',
          title: 'Senior Executive, Process Engineering',
          company: 'Helix Biologics India Pvt. Ltd.',
          location: 'Bengaluru, India',
          dates: '08/2023 - Present',
          bullets: [
            'Independently developed and configured 18 automated Chromatography recipes in UNICORN software, cutting batch changeover setup time by 22% across 3 commercial downstream suites.',
            'Configured process recipes for Tangential Flow Filtration (TFF) and Viral Filtration skids using Merck CCP and PALL control platforms with zero recipe-related deviations across 40+ runs.',
            'Supported Factory Acceptance Testing (FAT), Site Acceptance Testing (SAT), and Installation Qualification (IQ) documentation reviews for 4 new downstream skids under cGMP guidelines.',
            'Coordinated 25+ Change Control and Corrective and Preventive Action (CAPA) records in TrackWise, maintaining 98% on-time closure across engineering teams.',
          ],
        },
      ],
      projects: [],
      education: [
        {
          id: 'edu-1',
          degree: 'M.Tech in Biotechnology',
          institution: 'National Institute of Technology (NIT) Rourkela',
          location: 'Rourkela, India',
          dates: '07/2021 - 07/2023',
          details: ['CGPA: 9.1 / 10.0 (Top 5% of cohort)'],
        },
      ],
      publicationsOrPatents: [
        'Co-author, "Scalable Downstream Purification Workflows for Monoclonal Antibodies," Journal of Bioprocess Engineering (2023).',
      ],
      certifications: ['cGMP Biopharmaceutical Manufacturing Fundamentals'],
    },
    hardware: {
      ...baseDefaults,
      name: 'Rohan Kulkarni',
      headline: 'Hardware Design Engineer | High-Speed PCB, PCIe Gen 4 & Embedded Bring-up',
      location: 'Hyderabad, India',
      phone: '+91 98660 44512',
      email: 'rohan.kulkarni@example.in',
      linkedin: 'linkedin.com/in/rohan-kulkarni-hw',
      github: '',
      portfolio: '',
      otherLink: '',
      summary:
        'Hardware Engineer with 5 years of experience designing multi-layer high-speed PCBs, power delivery networks, and edge AI compute modules. Proven track record taking 12-layer boards from schematic capture in Altium Designer through lab bring-up, signal integrity validation, and Design for Manufacturing (DFM) handoff.',
      skills: [
        { id: 'sk-h1', category: 'EDA & CAD Tools', items: 'Altium Designer, Cadence Allegro, OrCAD Capture, LTspice, HyperLynx SI/PI' },
        { id: 'sk-h2', category: 'Hardware Protocols & Interfaces', items: 'PCIe Gen 4, DDR4/DDR5, SPI, I2C, CAN-FD, USB-C PD, Ethernet' },
        { id: 'sk-h3', category: 'Lab Instrumentation & Bring-up', items: 'High-Speed Oscilloscopes, Logic Analyzers, VNA, Thermal Cameras, JTAG/SWD' },
        { id: 'sk-h4', category: 'Embedded, Firmware & Scripting', items: 'C, C++, Python (PyVISA test automation), STM32, Real-Time Operating System (RTOS)' },
      ],
      experience: [
        {
          id: 'exp-h1',
          title: 'Senior Hardware Engineer',
          company: 'Vektor Silicon India Pvt. Ltd.',
          location: 'Hyderabad, India',
          dates: '05/2022 - Present',
          bullets: [
            'Architected a 12-layer edge AI carrier board in Altium Designer supporting PCIe Gen 4 and DDR4 routing, achieving first-pass bring-up and cutting BOM cost by 14% across 10k annual units.',
            'Automated power-rail and thermal characterization benches using Python and PyVISA across 40 test points, reducing board validation cycle time from 5 days to 9 hours.',
            'Partnered with EMS contract manufacturers in Chennai on Design for Manufacturing (DFM) reviews and Electromagnetic Compatibility (EMC) pre-compliance debugging, improving pilot SMT yield from 91.5% to 98.4%.',
          ],
        },
      ],
      projects: [],
      education: [
        {
          id: 'edu-h1',
          degree: 'M.Tech in Microelectronics & VLSI',
          institution: 'Indian Institute of Technology (IIT) Hyderabad',
          location: 'Hyderabad, India',
          dates: '07/2019 - 05/2021',
          details: ['Focus: High-Speed Digital Design & Embedded Systems'],
        },
      ],
      publicationsOrPatents: [
        'Indian Patent Application 202441019822: Low-Noise Power Delivery Architecture for Edge Neural Accelerators (2024).',
      ],
      certifications: ['IPC CID Certified Interconnect Designer'],
    },
    product_ops: {
      ...baseDefaults,
      name: 'Kabir Mehta',
      headline: 'AI Product Manager | Enterprise SaaS, Workflow Automation & PLG',
      location: 'Gurugram, India',
      phone: '+91 98110 55421',
      email: 'kabir.mehta@example.in',
      linkedin: 'linkedin.com/in/kabir-mehta-pm',
      github: '',
      portfolio: '',
      otherLink: '',
      summary:
        'Product Manager with 5 years of B2B SaaS and fintech experience owning 0-to-1 AI workflow features, Product-Led Growth (PLG) onboarding funnels, and enterprise Go-to-Market (GTM) launches.',
      skills: [
        { id: 'sk-p1', category: 'Product Strategy & Discovery', items: '0-to-1 Product Launches, Roadmapping, Pricing Strategy, Customer Discovery, OKRs' },
        { id: 'sk-p2', category: 'AI & Analytics Tooling', items: 'LLM Evaluation Rubrics, SQL, Amplitude, Mixpanel, A/B Testing' },
      ],
      experience: [
        {
          id: 'exp-p1',
          title: 'Senior Product Manager, AI Workflows',
          company: 'LedgerFlow Technologies Pvt. Ltd.',
          location: 'Gurugram, India',
          dates: '01/2023 - Present',
          bullets: [
            'Owned 0-to-1 launch of an AI invoice reconciliation workflow, growing Annual Recurring Revenue (ARR) by ₹24 Cr in 12 months with 64% weekly active adoption across 420 enterprise accounts.',
            'Redesigned Product-Led Growth (PLG) onboarding through 14 structured A/B tests, lifting trial-to-paid conversion from 8.4% to 13.9%.',
          ],
        },
      ],
      projects: [],
      education: [
        {
          id: 'edu-p1',
          degree: 'B.Tech in Industrial Engineering',
          institution: 'Indian Institute of Technology (IIT) Delhi',
          location: 'New Delhi, India',
          dates: '07/2016 - 05/2020',
          details: [],
        },
      ],
      publicationsOrPatents: [],
      certifications: [],
    },
    custom: {
      ...baseDefaults,
      name: 'Siddharth Verma',
      headline: 'Operations & Systems Specialist | Process Optimization & Automation',
      location: 'Pune, India',
      phone: '+91 98220 33190',
      email: 'siddharth.verma@example.in',
      linkedin: 'linkedin.com/in/siddharth-verma',
      github: '',
      portfolio: '',
      otherLink: '',
      summary:
        'Detail-oriented operations specialist with 4 years of experience improving cross-functional workflows, documentation standards, and operational analytics across regional distribution hubs.',
      skills: [
        { id: 'sk-c1', category: 'Core Domain Skills', items: 'Process Mapping, SOP Authoring, Vendor Coordination' },
        { id: 'sk-c2', category: 'Tools & Platforms', items: 'SQL, Excel, Notion, Jira' },
      ],
      experience: [
        {
          id: 'exp-c1',
          title: 'Operations Specialist',
          company: 'Deccan Supply Chain Solutions',
          location: 'Pune, India',
          dates: '04/2022 - Present',
          bullets: [
            'Automated weekly inventory exception reports using SQL and Excel, cutting manual reconciliation time by 11 hours per week across 3 regional hubs.',
          ],
        },
      ],
      projects: [],
      education: [
        {
          id: 'edu-c1',
          degree: 'B.E. in Mechanical Engineering',
          institution: 'College of Engineering Pune (COEP)',
          location: 'Pune, India',
          dates: '08/2017 - 05/2021',
          details: [],
        },
      ],
      publicationsOrPatents: [],
      certifications: [],
    },
  };

  return {
    id: `profile-${streamId}-${Date.now()}`,
    label: `${CAREER_PLAYBOOKS[streamId].shortName} Sample`,
    streamId,
    resume: samples[streamId],
    rawNotes: '',
    evidenceLedger: [],
    updatedAt: now,
  };
}
