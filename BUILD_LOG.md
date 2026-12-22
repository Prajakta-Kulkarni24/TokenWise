# Build Log — TokenWise

## 1. Project Information

**Project:** TokenWise  
**Category:** AI API Cost Optimization  
**Framework:** Next.js  
**Language:** TypeScript  
**Styling:** CSS  
**Version Control:** Git and GitHub

## 2. Build Configuration

The project uses Next.js with TypeScript.

Project dependencies and scripts are managed through package.json.

## 3. Implemented Components

- Landing page and navigation.
- AI workload description interface.
- Workload cost calculator.
- Multiple workload management.
- Model selection and task classification.
- Monthly and annual cost estimation.
- Optimization savings breakdown.
- Model recommendations and comparisons.
- Local storage persistence.
- Input validation and error handling.

## 4. AI Integration

The application includes a Gemini-based workload parsing endpoint.

The parsing functionality extracts:
- Monthly requests.
- Average input tokens.
- Average output tokens.
- Task category.
- Quality requirements.
- Repeated input prefix percentage.
- Batch-eligible request percentage.

A local parsing fallback is included when Gemini is unavailable.

## 5. Build and Run Instructions

Install dependencies:

```bash
npm install
```

Start the development server:

```bash
npm run dev
```

Open the application at:

```text
http://localhost:3000
```

Create a production build:

```bash
npm run build
```

Start the production server:

```bash
npm start
```

## 6. Configuration and Security

- Environment variables are excluded from Git using .gitignore.
- Local environment files are not intended for public repository commits.
- API keys must be configured through environment variables.
- Provider pricing and optimization assumptions should be verified before production use.

## 7. Build Verification

The development application has been opened and its functionality checked manually.

Production build verification and deployment verification should be recorded after completing those steps.

## 8. Current Build Status

The main application functionality has been implemented.

Remaining submission activities:
- Complete production build verification.
- Deploy the application.
- Verify the public URL in an incognito browser.
- Complete final submission checks.