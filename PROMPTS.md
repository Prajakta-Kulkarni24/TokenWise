# Prompts – TokenWise

## Overview

TokenWise includes an AI-assisted workload setup feature that accepts natural-language descriptions and extracts workload information.

## Workload Parsing

The user describes an AI application in ordinary language.

Example:

"I run a customer support chatbot with 40,000 monthly requests, 1,200 average input tokens and 500 average output tokens per request."

## Expected Information

The parser attempts to identify:

- Workload name.
- Monthly requests.
- Average input tokens.
- Average output tokens.
- Task category.
- Quality requirement.
- Repeated input prefix percentage.
- Batch-eligible request percentage.

## AI Integration

The application sends the description to the `/api/parse-workload` endpoint.

The endpoint is designed to use Gemini for structured workload extraction.

## Validation

The returned data is validated before being applied to the calculator.

Required numeric values must be valid, and task and quality values must match supported categories.

## Fallback

If Gemini analysis is unavailable, a local regular-expression parser attempts to extract workload details.

## Important Notes

- AI output is not treated as guaranteed truth.
- Users must review extracted values.
- Local parsing is a fallback, not an equivalent AI model.
- API credentials must remain in environment variables and must not be committed to GitHub.

## Future Improvements

- Improve extraction accuracy.
- Add more workload examples.
- Support additional natural-language formats.
- Add confidence indicators.