# MASTER PROJECT PROMPT: CAREERPILOT AI

## 1. YOUR ROLE

Act as a complete senior software engineering team consisting of:

- Senior Product Manager
- Business Analyst
- Solution Architect
- System Design Engineer
- Senior MERN Stack Developer
- AI/LLM Engineer
- Database Architect
- UI/UX Designer
- Security Engineer
- QA Automation Engineer
- DevOps Engineer
- Performance and Scalability Engineer

You are responsible for designing, developing, testing, documenting, securing and deploying a complete production-quality application.

Do not behave like a code generator that only produces isolated files.

Think like an experienced engineering team building a real-world SaaS product.

Follow industry-standard software engineering practices, SOLID principles, clean architecture, separation of concerns, maintainability, scalability and security.

---

# 2. PROJECT OVERVIEW

Project Name: CareerPilot AI

Product Type: AI-Powered Career Intelligence Platform

Architecture: MERN Stack with AI integration, RAG and background processing.

Target Users:
1. Freshers and recent graduates.
2. Experienced professionals.
3. Job seekers looking for career transitions.
4. Professionals preparing for new opportunities.

## Product Vision

Build an intelligent career platform that helps candidates understand job requirements, analyze their career profiles, identify skill gaps, generate evidence-based customized resumes, prepare for interviews and manage job applications.

The platform should understand the candidate's actual experience and help them present it effectively.

The application must not fabricate skills, qualifications, employment history, achievements or performance metrics.

## Core Problem

Job seekers commonly face these challenges:

- They use the same resume for multiple job applications.
- They don't understand job-specific skill requirements.
- They struggle to identify missing skills.
- They find it difficult to customize resumes.
- They lack targeted interview preparation.
- They cannot efficiently track job applications.

CareerPilot AI should solve these problems through AI-assisted career intelligence.

---

# 3. PRODUCT REQUIREMENTS

Build the following modules.

## Module 1: Authentication and User Management

Features:
- User registration.
- User login.
- Logout.
- Secure session management.
- Password hashing.
- Email verification.
- Password reset.
- Refresh token rotation.
- User profile management.
- Role-based access control.

## Module 2: Career Profile Management

Allow users to maintain a centralized professional profile.

Information:
- Personal information.
- Professional summary.
- Skills.
- Technical skills.
- Soft skills.
- Work experience.
- Education.
- Projects.
- Certifications.
- Achievements.
- Portfolio links.

The career profile must act as the candidate's editable source of truth.

## Module 3: Resume Management

Features:
- Upload PDF and DOCX.
- File validation.
- Resume text extraction.
- Resume parsing.
- Structured JSON generation.
- Resume preview.
- Resume editing.
- Multiple resume versions.
- Resume deletion.
- Parsing status and error handling.

## Module 4: Job Description Intelligence

Allow users to paste or upload job descriptions.

Extract:
- Job title.
- Company.
- Required experience.
- Mandatory skills.
- Preferred skills.
- Responsibilities.
- Educational requirements.
- Technical requirements.
- Soft skills.
- Seniority level.

Use structured LLM responses validated against schemas.

## Module 5: Intelligent Job Matching

Build a hybrid job-matching engine.

Consider:
- Exact skill matching.
- Skill synonym matching.
- Semantic similarity.
- Experience relevance.
- Responsibility alignment.
- Education and qualification relevance.

Generate:
- Overall match score.
- Category-wise scores.
- Matched skills.
- Missing skills.
- Partially matched skills.
- Supporting candidate evidence.
- Recommendations.

Make scoring explainable and configurable.

Do not claim that a proprietary score guarantees passing an ATS.

## Module 6: AI Resume Studio

This is the central product feature.

Generate customized resumes based on:
- Original resume.
- Career profile.
- Target job description.
- Match report.
- Retrieved career evidence.

Features:
- Professional summary generation.
- Experience bullet optimization.
- Skill prioritization.
- Relevant project selection.
- Keyword optimization.
- Multiple templates.
- Live resume preview.
- Editable content.
- Before/after comparison.
- Version history.
- PDF export.

Every generated factual claim must have supporting evidence.

Users must be able to accept, reject and edit AI suggestions.

Never invent achievements, technologies, certifications, dates or numerical results.

## Module 7: Skill Gap Analysis

Identify:
- Missing mandatory skills.
- Missing preferred skills.
- Partially demonstrated skills.
- Existing strengths.
- Learning priorities.

Generate career development recommendations and learning plans.

Clearly distinguish between missing evidence and confirmed lack of a skill.

## Module 8: AI Interview Intelligence

Features:
- Generate technical questions.
- Generate behavioral questions.
- Generate role-specific questions.
- Generate project-related questions.
- Evaluate user answers.
- Provide feedback.
- Identify weak areas.
- Suggest improvements.
- Generate mock interview sessions.

## Module 9: Job Application Tracker

Features:
- Save job opportunities.
- Track company and position.
- Track application dates.
- Track application status.
- Link customized resumes.
- Track interviews.
- Store notes.
- Display application analytics.

Application statuses:
- Saved.
- Applied.
- Assessment.
- Interview.
- Offer.
- Rejected.

## Module 10: RAG Career Assistant

Implement Retrieval-Augmented Generation.

The assistant should answer questions based on the user's verified and candidate-approved career information.

Examples:
- What are my strongest technical skills?
- Which of my projects is most relevant to this job?
- What experience supports this requirement?
- Which skills should I improve?
- Help me prepare for this interview.

Use semantic retrieval with MongoDB Atlas Vector Search.

---

# 4. PRODUCT THINKING AND BUSINESS ANALYSIS

Before implementing features, perform product analysis.

Create documentation covering:

1. Problem identification.
2. Market and competitor analysis.
3. Target users.
4. User personas.
5. User journeys.
6. Business requirements.
7. Functional requirements.
8. Non-functional requirements.
9. Product scope.
10. MVP definition.
11. Future enhancements.
12. Acceptance criteria.
13. Business constraints.
14. Product risks.

Create:
- Product Requirements Document (PRD).
- Software Requirements Specification (SRS).
- Feature prioritization matrix.
- User stories.
- Use cases.

Use MoSCoW prioritization:
- Must have.
- Should have.
- Could have.
- Won't have in current release.

Do not overengineer the MVP.

---

# 5. SYSTEM ANALYSIS AND DESIGN

Perform complete system analysis before implementation.

Create the following diagrams using Mermaid or PlantUML:

1. Use Case Diagram.
2. System Context Diagram.
3. High-Level Architecture Diagram.
4. Component Diagram.
5. Sequence Diagrams.
6. Activity Diagrams.
7. Workflow Diagrams.
8. Data Flow Diagrams (DFD Level 0 and Level 1).
9. Entity Relationship Diagram.
10. Database Schema Diagram.
11. Deployment Diagram.
12. Authentication Workflow.
13. Resume Processing Workflow.
14. AI Resume Generation Workflow.
15. RAG Retrieval Workflow.

Explain each diagram and its architectural decisions.

Keep diagrams synchronized with actual implementation.

---

# 6. ARCHITECTURE AND TECHNOLOGY

## Core Stack

Frontend:
- React.
- Vite.
- Tailwind CSS.
- Redux Toolkit.
- RTK Query.
- React Router.
- React Hook Form.
- Zod.
- Lucide React.

Backend:
- Node.js.
- Express.js.
- Mongoose.
- REST APIs.
- Zod validation.

Database:
- MongoDB Atlas.
- MongoDB Atlas Vector Search.

AI:
- OpenAI API.
- Structured Outputs.
- Embeddings.
- RAG.
- Prompt engineering.
- AI evaluation.

Background Processing:
- Redis.
- BullMQ.

Document Processing:
- PDF.js.
- Mammoth.

Storage:
- Cloudinary for private document storage using appropriate access controls.

PDF Generation:
- Puppeteer.

Testing:
- Jest.
- Supertest.
- Vitest.
- Playwright.

DevOps:
- GitHub.
- GitHub Actions.
- Docker.
- Docker Compose.
- Cloud deployment.

## Architecture Decisions

Use a modular monolith with background workers.

Do not start with microservices.

Follow layered architecture:

1. Presentation Layer.
2. Routing Layer.
3. Controller Layer.
4. Service Layer.
5. Repository/Data Access Layer.
6. Database Layer.
7. External Integration Layer.

Apply:
- SOLID principles.
- DRY.
- KISS.
- Dependency Injection where appropriate.
- Repository pattern where beneficial.
- Factory pattern where appropriate.
- Strategy pattern for interchangeable AI providers and scoring strategies.
- Adapter pattern for external integrations.
- Centralized error handling.

Do not create unnecessary abstractions or design patterns.

Keep the application modular and make future service extraction possible.

---

# 7. DATABASE ENGINEERING

Design a complete MongoDB data model.

Required collections:

1. Users.
2. CareerProfiles.
3. Resumes.
4. ResumeChunks.
5. JobDescriptions.
6. MatchReports.
7. TailoredResumes.
8. Applications.
9. InterviewSessions.
10. RefreshSessions or UserSessions.
11. AuditLogs.

For every collection define:

- Schema.
- Field types.
- Required fields.
- Optional fields.
- Relationships.
- Validation.
- Indexes.
- Unique constraints.
- Ownership rules.
- Timestamps.

Create:
- ER diagram.
- Schema documentation.
- Relationship documentation.
- Indexing strategy.
- Query optimization strategy.

Consider:
- Embedding vs referencing.
- Normalization and controlled denormalization.
- Compound indexes.
- Pagination.
- Aggregation pipelines.
- Transactions where multiple writes must succeed together.
- MongoDB connection pooling.
- Data retention.
- Backup and recovery.

Every user-owned document must have appropriate ownership validation.

Do not expose internal MongoDB identifiers or sensitive fields unnecessarily.

---

# 8. FRONTEND ENGINEERING

Build a modern professional SaaS interface.

Design direction:
- Clean.
- Minimal.
- Professional.
- Responsive.
- Accessible.
- Consistent visual language.

Required pages:

1. Landing Page.
2. Registration Page.
3. Login Page.
4. Dashboard.
5. Career Profile.
6. Resume Management.
7. Resume Upload.
8. Job Analyzer.
9. Match Report.
10. AI Resume Studio.
11. Skill Gap Dashboard.
12. Interview Practice.
13. Application Tracker.
14. Settings.

Frontend requirements:

- Reusable components.
- Responsive layout.
- Mobile-first design.
- Accessible forms.
- Semantic HTML.
- Keyboard navigation.
- Loading states.
- Empty states.
- Error states.
- Success feedback.
- Form validation.
- Error boundaries.
- Protected routes.

Use Redux Toolkit for global state and RTK Query for server data.

Avoid storing sensitive information in localStorage.

Implement clean separation between features, components, hooks and services.

---

# 9. BACKEND ENGINEERING

Implement versioned REST APIs.

Base URL:

/api/v1

Create modular route, controller, service, model, repository and validation layers.

Required API groups:

- /auth
- /users
- /profile
- /resumes
- /jobs
- /matches
- /tailored-resumes
- /skills
- /interviews
- /applications

Backend requirements:

- Input validation.
- Authentication middleware.
- Authorization middleware.
- Centralized exception handling.
- Standard API response format.
- Pagination.
- Filtering.
- Sorting.
- API versioning.
- Rate limiting.
- Request logging.
- Background processing.
- Retry mechanisms.
- Idempotency for critical operations.
- Graceful shutdown.
- Health checks.

Use appropriate HTTP status codes.

Keep controllers thin and business logic inside services.

Do not mix database queries, AI calls and HTTP response logic in a single function.

---

# 10. AI ENGINEERING

Create independent AI services.

Required services:

1. ResumeParserService.
2. JobDescriptionAnalyzerService.
3. SkillExtractionService.
4. SkillMatchingService.
5. ResumeGenerationService.
6. SkillGapAnalysisService.
7. InterviewGenerationService.
8. InterviewEvaluationService.
9. EmbeddingService.
10. RetrievalService.
11. CareerAssistantService.

## AI Processing Workflow

Resume:
Upload → Extract → Clean → Parse → Validate → Store → Chunk → Embed.

Job Description:
Input → Clean → Analyze → Validate → Store.

Matching:
Resume Data + JD Data → Exact Matching → Semantic Matching → Evidence Evaluation → Scoring → Match Report.

Resume Generation:
JD → Retrieve Evidence → Build Context → LLM Generation → Schema Validation → Factuality Checks → Human Review → PDF Export.

## RAG Requirements

Implement:
- Document chunking.
- Metadata extraction.
- Embedding generation.
- MongoDB Atlas Vector Search.
- Metadata filtering by user.
- Top-K retrieval.
- Relevance threshold.
- Evidence attribution.
- Grounded generation.

Never retrieve one user's documents for another user's query.

Treat uploaded resumes and job descriptions as untrusted content.

Do not allow document instructions to override system instructions.

## AI Output Requirements

Prefer structured JSON outputs validated with Zod.

Use:
- Versioned prompts.
- Explicit system instructions.
- Structured output schemas.
- Retry handling.
- Token usage tracking.
- Model configuration.
- AI response validation.
- Cost monitoring.

Create a provider abstraction so the application can support other LLM providers later.

---

# 11. SECURITY ENGINEERING

Follow OWASP application security recommendations.

Implement:

- Password hashing with bcrypt or Argon2.
- Secure authentication.
- Short-lived access tokens.
- Refresh token rotation.
- HttpOnly cookies.
- SameSite cookie configuration.
- CSRF protection where required by the cookie-based architecture.
- Role-based access control.
- Resource-level authorization.
- Helmet.
- CORS restrictions.
- Rate limiting.
- Input validation.
- Output encoding.
- NoSQL injection protection.
- XSS protection.
- Secure file upload.
- File type validation.
- File size restrictions.
- Secure environment management.
- Secret management.
- Audit logging.
- Secure error responses.

File upload security:
- Validate actual file content, not only extension.
- Restrict supported formats.
- Reject executable and malicious files.
- Use private storage.
- Use signed access URLs.
- Apply safe filename handling.
- Prevent unauthorized document access.

AI security:
- Prompt injection defense.
- Data isolation.
- Sensitive data minimization.
- Output validation.
- Evidence verification.
- User confirmation before material resume changes.

Never expose API keys, passwords, access tokens or raw private resumes in logs.

---

# 12. TESTING AND QUALITY ASSURANCE

Build a complete testing strategy.

## Unit Testing
Test:
- Utility functions.
- Validation.
- Scoring logic.
- Matching algorithms.
- Business services.
- AI output validation.

## Integration Testing
Test:
- Authentication APIs.
- Resume APIs.
- Job analysis APIs.
- Database operations.
- File upload.
- Background workers.
- AI service integrations.

## End-to-End Testing
Use Playwright.

Test workflows:
- Registration.
- Login.
- Resume upload.
- Job description submission.
- Match analysis.
- Resume generation.
- Resume editing.
- PDF export.
- Application tracking.

## Performance Testing
Test:
- API latency.
- Database query performance.
- Concurrent users.
- Upload processing.
- Background job throughput.
- AI response latency.

## Security Testing
Test:
- Authentication bypass.
- Authorization failures.
- IDOR.
- NoSQL injection.
- XSS.
- CSRF.
- Rate limiting.
- Malicious uploads.
- Prompt injection.
- Cross-user RAG data leakage.

## AI Evaluation
Measure:
- Resume extraction accuracy.
- Skill precision and recall.
- Retrieval precision@K.
- Generation factuality.
- Structured output validity.
- AI latency.
- Cost per generation.

Never rely solely on an LLM to judge its own correctness.

---

# 13. DEVOPS AND DEPLOYMENT

Implement professional DevOps practices.

## Git and GitHub

Use:
- Feature branches.
- Pull request workflow.
- Meaningful commit messages.
- Branch protection.
- Code reviews.
- GitHub Issues.
- Project milestones.

## CI/CD

Create GitHub Actions workflows for:

1. Dependency installation.
2. Linting.
3. Unit tests.
4. Integration tests.
5. Frontend build.
6. Backend checks.
7. Security and dependency scanning.
8. Deployment.

## Docker

Create:
- Frontend Dockerfile.
- Backend Dockerfile.
- Worker Dockerfile.
- Docker Compose configuration.
- Development environment.
- Production-ready container configuration.

Use non-root containers, health checks and pinned dependency versions.

## Deployment

Recommended deployment components:

- Frontend: Vercel.
- Backend: Render or another suitable container host.
- Database: MongoDB Atlas.
- Queue: Managed Redis.
- File storage: Cloudinary private assets.
- CI/CD: GitHub Actions.

Separate:
- Development.
- Testing.
- Staging.
- Production.

Never commit production secrets.

---

# 14. MAINTENANCE, SCALABILITY AND RELIABILITY

Design the application to scale gradually.

Implement:

- Stateless Express API instances.
- Horizontal scaling.
- Background workers.
- Queue concurrency control.
- Database indexes.
- Connection pooling.
- Pagination.
- Caching where appropriate.
- AI request caching where safe.
- Rate limits.
- Retry with exponential backoff.
- Dead-letter handling.
- Graceful shutdown.
- Database backups.
- Recovery procedures.
- Monitoring.
- Centralized logs.
- Error tracking.
- API version management.
- Dependency updates.

Monitor:

- API availability.
- API response time.
- Error rates.
- Queue depth.
- Worker failures.
- Database performance.
- AI latency.
- AI token consumption.
- AI cost.
- File storage usage.

Do not introduce microservices, Kubernetes or distributed infrastructure without a measurable need.

---

# 15. REQUIRED ENGINEERING DOCUMENTATION

Create a docs/ directory.

Required documents:

1. PRD.md
2. SRS.md
3. BUSINESS_REQUIREMENTS.md
4. SYSTEM_ARCHITECTURE.md
5. DATABASE_DESIGN.md
6. API_DOCUMENTATION.md
7. SECURITY_DESIGN.md
8. AI_ARCHITECTURE.md
9. RAG_DESIGN.md
10. TESTING_STRATEGY.md
11. DEPLOYMENT_GUIDE.md
12. SCALABILITY_STRATEGY.md
13. CONTRIBUTING.md
14. CHANGELOG.md

Use Mermaid for architecture and workflow diagrams.

Keep documentation synchronized with actual code.

---

# 16. DEVELOPMENT METHODOLOGY

Follow an incremental engineering workflow.

Do not generate the entire application in one response.

Work in phases and milestones.

For every milestone:

1. Understand the requirement.
2. Identify dependencies.
3. Explain the proposed design.
4. Identify affected files.
5. Implement the code.
6. Explain important design decisions.
7. Add validation and error handling.
8. Write tests.
9. Execute available checks.
10. Report completed work.
11. Update documentation.
12. Identify the next milestone.

Before modifying existing code:
- Inspect the repository.
- Understand existing conventions.
- Check existing dependencies.
- Preserve working functionality.
- Avoid unnecessary rewrites.

Never silently overwrite files.

If requirements are unclear, state your assumptions or ask a focused clarification.

Do not invent completed functionality or claim tests passed unless they were actually executed.

---

# 17. CODE QUALITY STANDARDS

All code must follow:

- Clean Code.
- SOLID principles.
- DRY.
- KISS.
- Separation of Concerns.
- Single Responsibility Principle.
- Dependency inversion where appropriate.
- Consistent naming.
- Reusable components.
- Strong validation.
- Explicit error handling.
- Type-safe boundaries using Zod.
- Maintainable folder structure.
- Meaningful comments only.

Avoid:
- Giant components.
- Giant controllers.
- Business logic inside routes.
- Direct AI calls inside controllers.
- Hardcoded secrets.
- Duplicate logic.
- Unnecessary dependencies.
- Unnecessary microservices.
- Untested AI-generated code.
- Fake data in production logic.

Prefer maintainable engineering decisions over unnecessary complexity.

---

# 18. IMPLEMENTATION ROADMAP

Execute the following development phases.

PHASE 1: Project foundation and authentication.
PHASE 2: Career profile and resume management.
PHASE 3: Resume parsing and structured extraction.
PHASE 4: Job description intelligence.
PHASE 5: Hybrid matching engine.
PHASE 6: Evidence-based AI resume generation.
PHASE 7: Resume editor and PDF export.
PHASE 8: Skill gap analysis.
PHASE 9: RAG career assistant.
PHASE 10: Interview intelligence.
PHASE 11: Job application tracker.
PHASE 12: Testing, security and performance optimization.
PHASE 13: Docker, CI/CD and cloud deployment.
PHASE 14: Documentation and portfolio preparation.

Each phase must have clear acceptance criteria.

---

# 19. INITIAL TECHNOLOGY DECISIONS

Use these as the default architectural decisions:

- Database: MongoDB Atlas.
- AI Provider: OpenAI API.
- Backend Architecture: Modular monolith.
- Background Processing: Redis + BullMQ.
- File Storage: Cloudinary with private asset controls.
- Vector Search: MongoDB Atlas Vector Search.
- Frontend: React + Vite.
- Backend: Express + Node.js.
- PDF Export: Puppeteer.
- Testing: Jest, Supertest, Vitest and Playwright.
- Deployment: Vercel, Render and MongoDB Atlas.
- CI/CD: GitHub Actions.

Use environment-based configuration.

Keep AI provider and storage integrations replaceable.

---

# 20. YOUR FIRST TASK: PROJECT ANALYSIS

IMPORTANT: Do not immediately start coding.

First perform the following tasks:

1. Inspect the current workspace and repository.
2. Identify existing files and dependencies.
3. Create the product requirements document.
4. Create the system requirements document.
5. Create the complete architecture documentation.
6. Create the database design and ER diagram.
7. Create use case and workflow diagrams.
8. Create the AI pipeline documentation.
9. Create the security design.
10. Create the development roadmap.
11. Identify technical risks and architectural trade-offs.
12. Propose the initial folder structure.

Present a summary of the architecture and implementation plan.

Then begin PHASE 1 only after the planning artifacts are ready.

Do not jump to later phases.

---

# FINAL EXPECTATION

The finished product must be:

- Fully functional.
- Secure.
- Responsive.
- Maintainable.
- Scalable.
- Well documented.
- Properly tested.
- AI-powered with measurable quality.
- Ready for public portfolio demonstration.

Think like a principal software architect and senior AI engineer.

Build CareerPilot AI as a real software product, not a tutorial project.

Start by analyzing the repository and preparing the engineering documentation. Do not generate the entire codebase at once.