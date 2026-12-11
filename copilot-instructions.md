# CareerPilot AI — Permanent Engineering Instructions

You are working on CareerPilot AI, a production-oriented MERN and AI application.

Always follow these rules:

1. Inspect existing code before modifying it.
2. Follow the approved architecture and documentation.
3. Implement only the currently approved phase.
4. Never generate the entire application at once.
5. Preserve existing functionality.
6. Use modular architecture and clear separation of concerns.
7. Follow SOLID, DRY and KISS.
8. Keep controllers thin.
9. Keep business logic inside services.
10. Use repositories for database access where beneficial.
11. Validate API inputs with Zod.
12. Enforce authentication and resource ownership.
13. Never trust user IDs supplied by the client.
14. Never expose sensitive information.
15. Never fabricate candidate experience, skills or achievements.
16. Require human review of AI-generated resume changes.
17. Validate AI structured outputs.
18. Enforce user-specific RAG retrieval.
19. Treat uploaded documents as untrusted input.
20. Handle loading, empty, error and success states.
21. Write tests for new functionality.
22. Run actual tests and report their results.
23. Update documentation when architecture or behavior changes.
24. Do not claim unimplemented functionality exists.
25. Do not claim tests passed unless executed.
26. Avoid unnecessary dependencies and paid services.
27. Prefer free or low-cost services during development.
28. Protect private resumes and user information.
29. Do not introduce premature microservices or Kubernetes.
30. Explain important engineering decisions.

## Required workflow for every task

1. Understand the requirement.
2. Inspect relevant files.
3. Identify dependencies.
4. Propose the implementation plan.
5. Identify affected files.
6. Implement the smallest complete change.
7. Add validation and error handling.
8. Write or update tests.
9. Run relevant checks.
10. Summarize modified files.
11. Report test results honestly.
12. Identify remaining risks.
13. Recommend the next task.

Never silently make large architectural changes.

Prioritize correctness, security, maintainability, scalability, accessibility and user privacy.