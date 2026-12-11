# Scalability Strategy

## 1. Initial Target

Optimize for low operational complexity and hundreds to low thousands of active users before introducing microservices or Kubernetes.

## 2. Stateless API

- Keep API instances stateless.
- Store session state in server-backed refresh sessions or signed access credentials plus revocation.
- Externalize Redis, MongoDB and storage.
- Scale API instances horizontally after metrics justify it.

## 3. Workers

- Separate resume/PDF/embedding jobs into workers.
- Bound concurrency and payload sizes.
- Use BullMQ retries and dead-letter handling.
- Scale workers independently from API.
- Never pass private resume content as the queue payload; pass IDs and storage references.

## 4. Database

- Add indexes for userId plus status/time/filter fields.
- Paginate and cap list limits.
- Monitor slow queries and Atlas metrics.
- Use transactions only for atomic state transitions.
- Archive or delete old personal data according to policy.
- Consider controlled denormalization for frequently read dashboards.

## 5. Caching

- Cache only safe, bounded, non-sensitive or explicitly authorized values.
- Candidate-specific RAG and resume content use short TTL or no cache.
- Cache job/skill taxonomy data and public configuration.
- Use Redis with cache invalidation and size limits.

## 6. AI

- Queue expensive operations.
- Enforce per-user and global concurrency/rate limits.
- Track and budget tokens.
- Cache only deterministic, non-sensitive outputs approved for reuse.
- Consider provider fallback only after the adapter contract and evaluation are stable.

## 7. Storage

- Stream uploads where possible.
- Reject oversize files early.
- Generate PDFs in workers.
- Use private storage and signed URLs.
- Clean orphan objects.

## 8. Service Extraction Trigger

Extract a module only with measured evidence such as independent scaling, team ownership, provider isolation, or latency/reliability requirements. Default to module boundaries inside the monolith.
