# PHASE 10 — RAG-Powered Career Assistant

Act as a Senior AI Architect and Retrieval-Augmented Generation Engineer.

Implement a user-specific RAG system.

## Objective

Allow users to ask questions about their career information and receive evidence-grounded responses.

Example questions:
- What are my strongest technical skills?
- Which projects are relevant to this job?
- What evidence supports my Python experience?
- What skills should I improve?
- Help me prepare for this role.
- Which achievements should I highlight?

## Pipeline

1. Collect approved candidate information.
2. Normalize source documents.
3. Split content into meaningful chunks.
4. Attach metadata.
5. Generate embeddings.
6. Store vectors in MongoDB Atlas Vector Search.
7. Embed user questions.
8. Retrieve relevant evidence.
9. Filter results by authenticated user.
10. Re-rank relevant evidence where useful.
11. Generate grounded answers.
12. Return source references.

## Metadata

Store:
- userId.
- sourceType.
- sourceId.
- section.
- chunkIndex.
- contentVersion.
- embeddingModel.
- createdAt.

## Security

- Enforce user isolation at retrieval time.
- Never retrieve another user's documents.
- Treat documents as untrusted input.
- Defend against prompt injection.
- Never allow document instructions to override system policies.
- Avoid logging private candidate content.
- Delete associated embeddings when source data is deleted.

## Response format

Return:
- Answer.
- Evidence sources.
- Confidence or uncertainty.
- Missing information.
- Recommended next action.

If the evidence is insufficient, say so.

## Engineering

Implement:
- ChunkingService.
- EmbeddingService.
- VectorSearchService.
- RetrievalService.
- ReRankingService where justified.
- CareerAssistantService.

Add prompt versioning, provider abstraction, usage tracking and caching only where safe.

## Evaluation

Measure:
- Retrieval precision@K.
- Evidence relevance.
- Groundedness.
- Answer correctness.
- Cross-user isolation.
- Latency.
- Cost.

Do not proceed to voice-based AI or agentic workflows in this phase.