# Risk Register

| ID | Risk | Likelihood | Impact | Mitigation | Owner | Trigger |
|---|---|---:|---:|---|---|---|
| R-01 | AI fabricates candidate facts | High | Critical | Evidence constraints, source references, Zod, factuality checks, human approval | AI lead | Unsupported claim detected |
| R-02 | Cross-user RAG/IDOR leak | Medium | Critical | Mandatory userId filters, ownership middleware, security tests | Security lead | Cross-user fixture fails |
| R-03 | Malicious resume upload | Medium | High | Signature/MIME/size validation, private storage, worker isolation | Backend lead | Malformed/malicious upload |
| R-04 | Prompt injection via documents | High | High | Documents as data, prompt boundaries, chunk controls, test corpus | AI lead | Instruction override succeeds |
| R-05 | Matching misinterpreted as ATS certainty | Medium | High | Disclaimers, explainability, score labels | Product lead | UI/API implies guarantee |
| R-06 | Missing profile evidence classified as lack of skill | High | High | Separate missing-evidence state and transparency | Product/AI | gap report uses absence claim |
| R-07 | AI/provider cost spikes | Medium | High | Quotas, budgets, limits, queue, cost metrics | Platform lead | spend threshold exceeded |
| R-08 | Atlas Vector Search limits or performance | Medium | Medium | Metadata filters, Top-K limits, evaluate early | AI lead | p95 latency/cost threshold |
| R-09 | Weak PDF/DOCX extraction | High | Medium | Retry/status, manual review, extraction fixtures | Backend lead | quality threshold missed |
| R-10 | Queue/retry duplicates effects | Medium | High | Idempotency keys, job state, atomic transitions | Backend lead | duplicate side effects |
| R-11 | Private storage misconfiguration | Medium | Critical | Default private, signed URLs, automated checks | DevOps lead | public URL or unauthorized download |
| R-12 | MongoDB index/query degradation | Medium | High | Index review, slow-query monitoring, pagination | DB lead | slow query plan |
| R-13 | Scope overgrowth | High | Medium | MVP MoSCoW, stop after approved phases | Product lead | roadmap scope expands |
| R-14 | Data retention/compliance gaps | Medium | Critical | Jurisdiction/privacy decision, deletion/retention policy | Legal/security | region or requirement unknown |
| R-15 | Provider outage | Medium | Medium | Timeout/retry/failure UI, provider adapter | Platform lead | provider unavailable |
| R-16 | Legal retention/regional compliance unresolved | Medium | Critical | Environment-configurable retention, documented jurisdiction decisions, deletion procedures | Product/security | jurisdiction or policy unknown |

## Residual Acceptance Criteria

- Critical security risks require passing tests before production.
- AI factual and cross-user risks require measured evaluation, not review only.
- Open provider/model and storage decisions remain explicit assumptions until confirmed.
