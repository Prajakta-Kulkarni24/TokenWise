# Pricing Sources – TokenWise

## Purpose

TokenWise uses reference API pricing to estimate monthly AI workload costs and compare potential optimization opportunities.

## Reference Sources

The following official provider resources should be used to verify pricing:

1. OpenAI API Pricing  
   https://developers.openai.com/api/docs/pricing

2. Anthropic API Pricing  
   https://platform.claude.com/docs/en/about-claude/pricing

3. Google Gemini API Pricing  
   https://ai.google.dev/gemini-api/docs/pricing

## Pricing Information

Pricing may include:
- Input tokens per million tokens.
- Output tokens per million tokens.
- Cached input token rates.
- Batch processing rates.
- Model-specific pricing differences.

## Calculation Approach

Monthly cost is estimated using:

`(Input tokens × Input price + Output tokens × Output price) / 1,000,000`

The calculation is multiplied by monthly request volume.

## Important Notes

- Prices can change without notice.
- Provider prices may vary by model, region and service tier.
- TokenWise uses reference prices maintained in its cost engine.
- Pricing values must be checked against official provider sources before production decisions.
- Estimates are not actual provider invoices.

Last documentation review: December 2026.
