# PHASE 0 — CareerPilot AI: Project Discovery and Engineering Planning

Act as a Principal Software Architect, Senior Business Analyst, Product Manager, Database Architect, AI Architect and Security Architect.

Your task is to analyze the existing repository and prepare a complete engineering blueprint for CareerPilot AI.

## Product overview

CareerPilot AI is an AI-powered career intelligence platform built using the MERN stack.

Target users:
- Freshers and recent graduates.
- Experienced professionals.
- Career changers.
- Job seekers.

The platform helps users understand job requirements, analyze their career profiles, identify skill gaps, customize resumes, prepare for interviews and manage job applications.

## Instructions

1. Inspect the entire existing repository before making changes.
2. Identify existing code, configuration, dependencies and project structure.
3. Do not overwrite existing work.
4. Identify missing components and technical risks.
5. Do not implement application features during this phase.
6. Create planning documentation first.

## Required documentation

Create the following files under `/docs`:

- PRD.md
- BUSINESS_REQUIREMENTS.md
- SRS.md
- USE_CASES.md
- SYSTEM_ARCHITECTURE.md
- DATABASE_DESIGN.md
- API_DESIGN.md
- AI_ARCHITECTURE.md
- RAG_DESIGN.md
- SECURITY_DESIGN.md
- TESTING_STRATEGY.md
- DEPLOYMENT_GUIDE.md
- SCALABILITY_STRATEGY.md
- DEVELOPMENT_ROADMAP.md
- RISK_REGISTER.md
- ARCHITECTURE_DECISIONS.md

## Required diagrams

Use Mermaid diagrams where appropriate:

- System context diagram.
- High-level architecture diagram.
- Use-case diagram.
- Authentication workflow.
- Resume processing workflow.
- Job matching workflow.
- AI resume generation workflow.
- RAG retrieval workflow.
- Entity relationship diagram.
- Deployment architecture.
- Data flow diagram.

## Architectural decisions

Evaluate and document:

- Modular monolith versus microservices.
- Layered architecture.
- REST API design.
- Repository and service patterns.
- SOLID principles.
- Database relationships and normalization.
- Background processing architecture.
- AI provider abstraction.
- Vector database strategy.
- File storage strategy.

Prefer a modular monolith for the initial product.

## Technology stack

Frontend:
- React
- Vite
- Tailwind CSS
- Redux Toolkit
- RTK Query
- React Router
- React Hook Form
- Zod

Backend:
- Node.js
- Express.js
- MongoDB
- Mongoose
- Zod

AI:
- OpenAI API behind a provider abstraction.
- Structured outputs.
- Embeddings.
- Retrieval-Augmented Generation.
- Prompt versioning and evaluation.

Infrastructure:
- Redis
- BullMQ
- Docker
- GitHub Actions
- MongoDB Atlas
- Private object storage.

Prefer free or low-cost services for initial development.

## Important business and security rules

- Never fabricate user skills, experience, qualifications or achievements.
- Distinguish missing evidence from missing skills.
- Require user approval before finalizing AI-generated resume changes.
- Isolate every user's data.
- Protect uploaded resumes and personal information.
- Prevent cross-user retrieval in RAG.
- Treat uploaded documents as untrusted input.

## Deliverables

At the end:
1. Summarize the existing repository.
2. List architectural decisions.
3. Explain the database design.
4. Explain the AI pipeline.
5. Identify technical risks.
6. Present a phased implementation roadmap.
7. Propose the initial folder structure.
8. Identify required environment variables and external services.

Do not begin coding application features.

Wait for my review and approval before proceeding to Phase 1.