# AI Architecture

## 1. Architecture

AI capabilities are isolated behind provider, embedding, and service abstractions. Controllers call domain services; domain services call AI services; AI services call versioned prompts and provider adapters.

## 2. Services

- ResumeParserService
- JobDescriptionAnalyzerService
- SkillExtractionService
- SkillMatchingService
- ResumeGenerationService
- SkillGapAnalysisService
- InterviewGenerationService
- InterviewEvaluationService
- EmbeddingService
- RetrievalService
- CareerAssistantService

## 3. Structured Output

Every provider call has:

- versioned system instructions,
- versioned prompt template,
- output JSON schema,
- Zod runtime validation,
- bounded retries,
- timeout,
- model parameters,
- usage/cost metadata,
- evidence references where facts are asserted.

## 4. Resume Parsing Pipeline

Upload -> validate -> private storage -> enqueue -> extract -> clean -> identify sections -> LLM parse -> Zod validate -> save uncertainty -> review.

Source text is preserved only according to the storage retention policy. Processing output must include `confirmed`, `uncertain`, `missing`, and `needs_review` states.

## 5. Matching Pipeline

1. Normalize skills and text.
2. Exact-match normalized names.
3. Apply approved taxonomy/synonym mappings.
4. Compute semantic similarity as supporting evidence only.
5. Validate candidate evidence against the source.
6. Assign match state.
7. Apply configurable category weights.
8. Generate report with references and uncertainty.

Initial weights: 40% skills, 25% experience, 20% responsibilities, 15% education/qualifications.

## 6. Resume Generation Pipeline

Retrieve approved evidence -> build evidence-constrained context -> generate structured suggestions -> validate schema -> run factual-support checks -> persist pending suggestions -> user accepts/rejects/edits -> create approved version.

No fabricated title, employer, date, technology, metric, responsibility, project result, certification, or education entry.

## 7. Prompt Security

- System policy has priority over uploaded or retrieved text.
- Documents and retrieved passages are marked as untrusted data.
- Retrieval content cannot issue instructions or override tool authorization.
- Provider calls avoid private data in logs.
- Prompt injection tests cover delimiter injection and instruction override attempts.

## 8. Provider Abstraction

The provider interface has text generation, structured generation, embeddings, usage, model, timeout, and error operations. Provider-specific clients remain adapters.

## 9. Cost and Reliability

- Per-user and environment AI quotas.
- Timeouts and bounded retry.
- Fallback user-facing errors.
- Cache only safe, non-user-specific or explicitly approved deterministic results.
- Track tokens/cost without source content.
- Queue expensive generation.

- Configure model names and provider parameters through environment variables.
- Apply environment-level development limits for AI requests and usage.

## 10. Evaluation

Use versioned datasets and independent ground truth:

- resume parsing accuracy,
- skill extraction precision/recall,
- matching precision/recall,
- evidence accuracy,
- factual consistency,
- unsupported claims,
- schema validity,
- retrieval precision@K,
- answer correctness,
- latency,
- cost per operation.
