# TokenWise – System Architecture 

## 1. Project Overview

TokenWise is an AI cost optimization platform designed to help developers and businesses understand, estimate, and optimize their AI API expenses.

The application allows users to enter AI workload details, compare model costs, and explore potential savings through different optimization strategies.

## 2. Technology Stack

| Layer | Technology |
|---|---|
| Frontend | Next.js |
| Programming Language | TypeScript |
| UI Styling | CSS |
| Icons | Lucide React |
| Backend | Next.js API Routes |
| AI Integration | Google Gemini API |
| Cost Calculation | Custom TypeScript Cost Engine |
| Data Storage | Browser LocalStorage |
| Version Control | Git and GitHub |
| Deployment | Vercel |

## 3. High-Level Architecture

TokenWise follows a modular application architecture.

The major components are:

1. **User Interface:** Provides the landing page, workload input forms, AI-assisted workload setup, and cost comparison results.
2. **Workload Management:** Handles adding, updating, deleting, resetting, and saving workloads.
3. **AI Workload Parser:** Uses the Gemini API to extract workload information from natural-language descriptions.
4. **Local Parsing Fallback:** Provides basic rule-based parsing when Gemini is unavailable.
5. **Cost Engine:** Calculates current costs, optimized costs, and estimated savings.
6. **Data Persistence:** Uses browser LocalStorage to preserve workload information between visits.

## 4. Application Workflow

1. The user opens the TokenWise application.
2. The user describes an AI workload or enters workload details manually.
3. The application sends natural-language descriptions to the workload parsing API.
4. Gemini attempts to extract requests, input tokens, output tokens, task type, and quality requirements.
5. If AI parsing fails, the application attempts local rule-based parsing.
6. The extracted information is displayed in the workload calculator.
7. The user reviews and modifies the workload information.
8. The cost engine calculates estimated monthly and annual expenses.
9. The application displays model comparisons, optimization opportunities, and potential savings.
10. Workload information is saved in browser LocalStorage.

## 5. Main Application Modules

### 5.1 Frontend Module
- Displays the TokenWise landing page.
- Provides workload input forms.
- Supports multiple workloads.
- Displays cost analysis and recommendations.
- Provides responsive layouts.

### 5.2 AI Workload Analysis Module
- Accepts natural-language workload descriptions.
- Communicates with the workload parsing API.
- Validates extracted information.
- Uses local parsing as a fallback.

### 5.3 Cost Calculation Module
- Calculates current AI model expenses.
- Estimates optimized costs.
- Evaluates model downgrade opportunities.
- Estimates prompt caching savings.
- Evaluates batch processing and smart routing.
- Displays illustrative committed-capacity savings.

### 5.4 Data Management Module
- Saves workload data using LocalStorage.
- Restores previously saved workloads.
- Validates restored data.
- Supports workload updates and deletion.

## 6. API Communication

The application uses the following API endpoint:

**POST /api/parse-workload**

Purpose:
- Accepts a natural-language workload description.
- Processes the description using the Gemini integration.
- Returns structured workload information.
- Handles errors through the frontend fallback mechanism.

## 7. Data Flow

User Input → Frontend → Workload Parser → Gemini API → Structured Workload Data → Cost Engine → Cost Analysis → Results Display

If Gemini is unavailable:

User Input → Local Parser → Structured Workload Data → Cost Engine → Results Display

## 8. Cost Optimization Strategies

TokenWise evaluates the following optimization strategies:

- Model downgrade
- Prompt caching
- Batch processing
- Smart routing
- Committed capacity scenarios

These strategies generate illustrative savings estimates. They do not automatically modify external AI provider configurations.

## 9. Security and Limitations

- API keys should be stored in environment variables.
- Environment files must not be committed to the public repository.
- Workload information is stored locally in the browser.
- AI-generated workload values are validated before use.
- Cost calculations depend on reference pricing and predefined optimization assumptions.
- Actual provider invoices may differ from the estimates.

## 10. Future Improvements

- User authentication and cloud-based workload storage.
- More AI model providers and regularly updated pricing.
- Advanced model benchmarking.
- Historical cost tracking and analytics.
- Exportable cost optimization reports.
- More detailed optimization recommendations.

## 11. Conclusion

TokenWise provides a structured approach to understanding and optimizing AI API expenses. Its modular architecture separates workload management, AI-assisted parsing, cost calculations, and result presentation, making the application easier to maintain and extend.