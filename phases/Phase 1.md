# PHASE 1 — CareerPilot AI Project Foundation

Act as a Senior MERN Stack Engineer and Software Architect.

Implement the foundational architecture based on the approved Phase 0 documentation.

## Tasks

### 1. Repository setup

Create a clean project structure:

- client/
- server/
- worker/
- docs/
- scripts/
- .github/

Use a modular monolith architecture.

### 2. Frontend setup

Configure:
- React.
- Vite.
- Tailwind CSS.
- React Router.
- Redux Toolkit.
- RTK Query.
- React Hook Form.
- Zod.
- Lucide React.

Create:
- Application entry point.
- Routing configuration.
- Global layout.
- Sidebar.
- Header.
- Dashboard shell.
- Reusable components.
- Error boundary.
- Loading states.
- Not-found page.

### 3. Backend setup

Configure:
- Node.js.
- Express.js.
- MongoDB.
- Mongoose.
- Environment configuration.
- Centralized error handling.
- Request validation.
- Logging.
- Security middleware.
- API versioning under /api/v1.

### 4. Backend architecture

Use:

- config/
- modules/
- middleware/
- shared/
- infrastructure/
- utils/
- routes/

Organize each business module into appropriate controller, service, repository, model and validation layers.

Avoid creating unnecessary abstractions.

### 5. Database

Configure MongoDB connection management.

Implement:
- Connection lifecycle.
- Graceful shutdown.
- Environment-based configuration.
- Database health check.

### 6. Development experience

Create:
- .env.example.
- .gitignore.
- ESLint configuration.
- Prettier configuration.
- README.md.
- Dockerfiles where useful.
- Docker Compose for local development.

Do not commit secrets.

### 7. Initial UI

Create a professional CareerPilot AI application shell.

Design should be:
- Modern.
- Minimal.
- Responsive.
- Accessible.
- Professional SaaS quality.

Do not implement future business features yet.

### 8. Testing

Configure:
- Vitest.
- Jest.
- Supertest.
- Basic frontend and backend tests.

## Engineering requirements

Follow SOLID, DRY, KISS and separation of concerns.

Validate all configuration at startup.

Use consistent naming conventions and error responses.

## Completion criteria

- Frontend starts successfully.
- Backend starts successfully.
- Database connects successfully.
- Health endpoint works.
- Basic tests run successfully.
- Lint and build commands work.
- Documentation reflects the implementation.

Run the actual commands and report their results.

Do not claim tests passed unless they were executed.

Do not begin Phase 2 until I review the results.