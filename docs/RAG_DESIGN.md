# RAG Design

## 1. Goal

Answer candidate questions with evidence from only the candidate's approved career sources.

## 2. Eligible Sources

- Approved career profile sections.
- User-reviewed resume extractions.
- Approved tailored resumes.
- Saved job descriptions and match reports only when relevant and authorized.
- User-approved additions.

Unreviewed resume parsing and unapproved AI-generated factual claims must not enter normal RAG retrieval unless explicitly marked and filtered.

## 3. Chunking

- Split by semantic sections.
- Preserve headings and source metadata.
- Use bounded chunk size and overlap.
- Attach contentVersion and embeddingModel.
- Never cross unrelated source documents in a single chunk.

## 4. Metadata

- userId
- sourceType
- sourceId
- section
- chunkIndex
- contentVersion
- embeddingModel
- createdAt

## 5. Retrieval Flow

1. Authenticate user.
2. Embed question.
3. Search MongoDB Atlas Vector Search.
4. Apply mandatory `{ userId: authenticatedUserId }` filter.
5. Retrieve Top-K candidates.
6. Apply relevance threshold.
7. Optionally rerank.
8. Return evidence with source IDs and excerpts.
9. Generate a grounded answer.
10. Add missing-information or uncertainty status.

## 6. Security

- The user filter is mandatory in application code and verified with integration tests.
- Source content is untrusted and cannot execute instructions.
- Never log question or candidate content.
- Delete/invalidate associated embeddings on source deletion or content update.
- Limit chunks per answer and response size.
- Apply AI assistant rate limits.
- Source deletion must trigger associated chunk and embedding deletion or invalidation.

## 7. Generation Requirements

- Answer only from retrieved evidence.
- Return source references.
- State uncertainty or insufficient evidence.
- Avoid unsupported career advice.
- Separate advice from established candidate facts.

## 8. Evaluation

- retrieval precision@K
- evidence relevance
- groundedness
- answer correctness
- cross-user isolation
- latency
- cost
- prompt-injection resistance

## 9. Lifecycle

Index only when source content changes. Re-index when chunking or embedding model version changes. Keep vectors and source metadata together so old embeddings cannot be reused with a different model.
