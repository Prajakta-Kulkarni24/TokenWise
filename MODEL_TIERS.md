# Model Tiers – TokenWise

## Overview

TokenWise uses preliminary quality tiers to help compare AI models according to workload requirements and estimated cost.

## Quality Categories

### 1. Must Stay Frontier
For workloads requiring high model capability, complex reasoning, or demanding output quality.

### 2. Good Enough Is Fine
For general-purpose applications where a balance between cost and output quality is acceptable.

### 3. Cheapest That Works
For simpler workloads where reducing API expenses is a major priority.

## Supported Workload Categories

- Chat
- Classification / Extraction
- Summarisation
- Code Generation
- RAG / Q&A
- Agentic / Multi-step

## Recommendation Method

The application compares model costs using:
- Current model selection.
- Workload task.
- Selected quality requirement.
- Estimated monthly token usage.
- Reference model pricing.

## Limitations

- Quality tiers are preliminary heuristics, not benchmark results.
- Recommendations do not guarantee equivalent model performance.
- Real-world model evaluation is required before production migration.
- Provider model availability and pricing may change.

## Future Improvements

- Add verified model benchmark datasets.
- Include latency comparisons.
- Improve task-specific model recommendations.
- Introduce user-defined quality constraints.
