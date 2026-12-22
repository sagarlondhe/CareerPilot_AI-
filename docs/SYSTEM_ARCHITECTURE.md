# System Architecture

## 1. System Context

```mermaid
flowchart LR
  Candidate[Candidate] --> Web[CareerPilot AI Web Application]
  Web --> API[Express API /api/v1]
  API --> Mongo[(MongoDB Atlas)]
  API --> Redis[(Redis)]
  Redis --> Worker[Background Worker]
  API --> Storage[Private Object Storage]
  API --> AI[OpenAI-compatible AI Provider]
  Worker --> Storage
  Worker --> AI
  Worker --> Mongo
  API --> Email[Email Provider]
```

## 2. High-Level Architecture

```mermaid
flowchart TB
  subgraph Client
    UI[React Vite UI]
    State[Redux Toolkit / RTK Query]
  end
  subgraph API Process
    Routes[Versioned Routes]
    Controllers[Controllers]
    Services[Business/AI Services]
    Repos[Repositories]
    Adapters[Provider Adapters]
  end
  subgraph Workers
    ResumeWorker[Resume Worker]
    PDFWorker[PDF Worker]
  end
  UI --> Routes
  Routes --> Controllers --> Services --> Repos
  Services --> Adapters
  Services --> Redis
  Repos --> Mongo[(MongoDB)]
  Redis --> Workers
  Workers --> Adapters
  Workers --> Storage[(Private Storage)]
```

## 3. Module Boundaries

Recommended modules:

- auth
- users
- profile
- resumes
- jobs
- matches
- tailored-resumes
- skills
- assistant
- interviews
- applications
- audit

Shared infrastructure covers configuration, database, logging, queue, storage, AI provider, email, HTTP middleware, and centralized errors.

## 4. Request Flow

Client -> route -> schema validation -> authentication/authorization -> controller -> service -> repository/provider -> response mapper.

No HTTP objects enter services. Controllers do not contain business logic or direct database calls.

## 5. Resume Processing Workflow

```mermaid
sequenceDiagram
  actor User
  participant API
  participant Storage
  participant Queue
  participant Worker
  participant AI
  participant DB
  User->>API: Upload resume
  API->>API: Validate size/MIME/signature
  API->>Storage: Store private object
  API->>DB: Create processing record
  API->>Queue: Enqueue job(reference IDs)
  Worker->>Storage: Fetch private object
  Worker->>Worker: Extract and clean text
  Worker->>AI: Parse structured JSON
  AI-->>Worker: Structured response
  Worker->>Worker: Zod + factuality validation
  Worker->>DB: Save extraction, status and version
  User->>API: Review/correct extraction
```

If Redis is temporarily unavailable after an upload is persisted, the resume remains in `pending` state with retryable queue status. The worker periodically scans records in that state and dispatches jobs when Redis reconnects; upload success does not imply processing has started. Deletion first marks a record `deleting`, then removes its private object and database record so cleanup can be retried after a failure.

## 6. Job Matching Workflow

```mermaid
flowchart LR
  Profile[Approved profile/resume evidence] --> Match
  JD[Analyzed job requirements] --> Match
  Match[Hybrid Match Engine] --> Exact[Exact/normalized matching]
  Match --> Semantic[Semantic assistance]
  Match --> Evidence[Evidence validation]
  Exact --> Score[Configurable weighted score]
  Semantic --> Score
  Evidence --> Report[Explainable match report]
  Score --> Report
```

## 7. AI Resume Generation Workflow

```mermaid
sequenceDiagram
  actor User
  participant Studio
  participant Retrieval
  participant AI
  participant Validator
  participant DB
  User->>Studio: Request generation
  Studio->>Retrieval: Retrieve approved evidence + job context
  Retrieval-->>Studio: Evidence references
  Studio->>AI: Generate versioned prompt
  AI-->>Validator: Structured JSON
  Validator->>Validator: Zod schema + provenance/factuality checks
  Validator->>DB: Save pending suggestions
  User->>Studio: Accept/reject/edit
  Studio->>DB: Create approved version
```

## 8. RAG Retrieval Workflow

```mermaid
flowchart LR
  Sources[Approved career sources] --> Chunk[Chunk]
  Chunk --> Embed[Embedding]
  Embed --> Atlas[(MongoDB Atlas Vector Search)]
  Question[User question] --> QEmbed[Question embedding]
  QEmbed --> Search[Vector search]
  Search --> Filter[Mandatory userId filter]
  Filter --> Optional[Rerank]
  Optional --> Context[Evidence context]
  Context --> LLM[Grounded generation]
  LLM --> Answer[Answer + sources + uncertainty]
```

## 9. Authentication Workflow

```mermaid
sequenceDiagram
  actor User
  participant Client
  participant API
  participant DB
  User->>Client: Credentials
  Client->>API: POST /auth/login
  API->>DB: Verify password + active session
  API-->>Client: HttpOnly cookies
  Client->>API: Protected request
  API->>API: Validate access credential
  API-->>Client: Resource
  Client->>API: Refresh
  API->>DB: Validate/rotate refresh session
  API-->>Client: New credentials
```

## 10. Initial Folder Structure

```text
client/src/{app,features,components,hooks,routes,services,store}
server/src/{config,modules,middleware,shared,infrastructure,utils,routes}
server/src/modules/<feature>/{controllers,services,repositories,models,validation,routes}
worker/src/{jobs,processors,services}
docs/
scripts/
.github/workflows/
```

## 11. Data Flow Diagram

```mermaid
flowchart LR
  User[User] -->|Credentials/profile/resume/jobs| API[API]
  API -->|User-owned records| DB[(MongoDB)]
  API -->|Private file| Storage[(Private Storage)]
  API -->|Job payload| Queue[(Redis Queue)]
  Queue --> Worker[Worker]
  Worker -->|Extracted/parsed data| DB
  Worker -->|Private file + text| Storage
  Worker -->|Structured AI request| AI[AI Provider]
  AI -->|Structured response| Worker
  DB -->|Approved evidence| Retrieval[Retrieval]
  Retrieval -->|User-filtered context| AI
  AI -->|Answer/suggestions| API
  API -->|Safe response| User
```
