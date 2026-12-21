
"use client";

import { useEffect, useMemo, useState } from "react";
import {
  ArrowRight,
  BarChart3,
  CheckCircle2,
  ChevronDown,
  Cpu,
  Plus,
  ShieldCheck,
  Sparkles,
  Zap,
  Trash2,
  RotateCcw,
  Sun,
  Moon,
} from "lucide-react";

import {
  calculateAllWorkloads,
  MODEL_PRICES,
} from "@/lib/cost-engine";

// --------------------------------------------------
// TYPES
// --------------------------------------------------

type Workload = {
  id: number;
  name: string;
  model: string;
  requests: number;
  inputTokens: number;
  outputTokens: number;
  task: string;
  quality: string;
  repeatedPrefix: number;
  batchEligible: number;
};

type ParsedWorkload = {
  name: string;
  requests: number;
  inputTokens: number;
  outputTokens: number;
  task: string;
  quality: string;
  repeatedPrefix: number;
  batchEligible: number;
};

type AnalysisData = ReturnType<typeof calculateAllWorkloads>;

const MODEL_NAMES = Object.keys(MODEL_PRICES);

const TASKS = [
  "Chat",
  "Classification / Extraction",
  "Summarisation",
  "Code Generation",
  "RAG / Q&A",
  "Agentic / Multi-step",
];

const QUALITIES = [
  "Must stay frontier",
  "Good enough is fine",
  "Cheapest that works",
];

const STORAGE_KEY = "tokenwise-workloads";

// --------------------------------------------------
// HELPERS
// --------------------------------------------------

const DEFAULT_MODEL = MODEL_NAMES.includes("GPT-4.1")
  ? "GPT-4.1"
  : MODEL_NAMES[0] ?? "";

function createWorkload(
  id: number,
  name = "Customer Support Bot"
): Workload {
  return {
    id,
    name,
    model: DEFAULT_MODEL,
    requests: 40000,
    inputTokens: 1200,
    outputTokens: 500,
    task: "Chat",
    quality: "Good enough is fine",
    repeatedPrefix: 30,
    batchEligible: 20,
  };
}

function clampPercent(value: unknown): number {
  const number = Number(value);

  if (!Number.isFinite(number)) return 0;

  return Math.min(100, Math.max(0, number));
}

function formatMoney(value: number): string {
  const safeValue = Number.isFinite(value) ? value : 0;

  return `$${safeValue.toFixed(2)}`;
}

function isValidWorkload(value: unknown): value is Workload {
  if (!value || typeof value !== "object") return false;

  const w = value as Workload;

  return (
    Number.isSafeInteger(w.id) &&
    typeof w.name === "string" &&
    typeof w.model === "string" &&
    MODEL_NAMES.includes(w.model) &&
    Number.isFinite(w.requests) &&
    w.requests > 0 &&
    Number.isFinite(w.inputTokens) &&
    w.inputTokens >= 0 &&
    Number.isFinite(w.outputTokens) &&
    w.outputTokens >= 0 &&
    TASKS.includes(w.task) &&
    QUALITIES.includes(w.quality) &&
    Number.isFinite(w.repeatedPrefix) &&
    w.repeatedPrefix >= 0 &&
    w.repeatedPrefix <= 100 &&
    Number.isFinite(w.batchEligible) &&
    w.batchEligible >= 0 &&
    w.batchEligible <= 100
  );
}

// --------------------------------------------------
// LOCAL WORKLOAD PARSER
// --------------------------------------------------

function parseWorkloadLocally(
  description: string
): ParsedWorkload {
  const extract = (patterns: RegExp[]): number | null => {
    for (const pattern of patterns) {
      const match = description.match(pattern);

      if (match?.[1]) {
        const value = Number(match[1].replace(/,/g, ""));

        if (Number.isFinite(value)) return value;
      }
    }

    return null;
  };

  const requests = extract([
    /([\d,]+)\s*(?:monthly\s+)?(?:requests|calls|queries)\b/i,
    /\b(?:requests|calls|queries)\s*(?:per month|monthly)?\s*[:=]?\s*([\d,]+)/i,
  ]);

  const inputTokens = extract([
    /([\d,]+)\s*(?:average\s+)?input\s+tokens?\b/i,
    /\binput\s+tokens?\s*[:=]?\s*([\d,]+)/i,
  ]);

  const outputTokens = extract([
    /([\d,]+)\s*(?:average\s+)?output\s+tokens?\b/i,
    /\boutput\s+tokens?\s*[:=]?\s*([\d,]+)/i,
  ]);

  let task = "Chat";

  if (/classif|extract/i.test(description)) {
    task = "Classification / Extraction";
  } else if (/summari/i.test(description)) {
    task = "Summarisation";
  } else if (/code generation|coding assistant/i.test(description)) {
    task = "Code Generation";
  } else if (/rag|retrieval|knowledge base|q\s*&\s*a/i.test(description)) {
    task = "RAG / Q&A";
  } else if (/agent|multi.step/i.test(description)) {
    task = "Agentic / Multi-step";
  }

  let quality = "Good enough is fine";

  if (/frontier|highest quality|best model/i.test(description)) {
    quality = "Must stay frontier";
  } else if (/cheapest|lowest cost|minimum cost/i.test(description)) {
    quality = "Cheapest that works";
  }

  const repeatedPrefix = extract([
    /repeated input prefix\s*[:=]?\s*(\d+)/i,
    /(\d+)%?\s*(?:of\s*)?input tokens are repeated/i,
  ]);

  const batchEligible = extract([
    /batch eligible requests\s*[:=]?\s*(\d+)/i,
    /(\d+)%?\s*(?:of\s*)?requests are batch eligible/i,
  ]);

  return {
    name: "My AI Workload",
    requests: requests ?? 0,
    inputTokens: inputTokens ?? 0,
    outputTokens: outputTokens ?? 0,
    task,
    quality,
    repeatedPrefix: clampPercent(repeatedPrefix ?? 0),
    batchEligible: clampPercent(batchEligible ?? 0),
  };
}

// --------------------------------------------------
// MAIN COMPONENT
// --------------------------------------------------

export default function Home() {
  const [workloads, setWorkloads] = useState<Workload[]>([
    createWorkload(1),
  ]);

  const [loaded, setLoaded] = useState(false);
  const [result, setResult] = useState(false);

  const [aiDescription, setAiDescription] = useState("");
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState("");
  const [aiNotice, setAiNotice] = useState("");

  const [calculationError, setCalculationError] = useState("");

  const [theme, setTheme] = useState<"dark" | "light">("dark");

useEffect(() => {
  const savedTheme = localStorage.getItem("tokenwise-theme");

  if (savedTheme === "light" || savedTheme === "dark") {
    setTheme(savedTheme);
    document.documentElement.dataset.theme = savedTheme;
  }
}, []);

function toggleTheme() {
  const nextTheme = theme === "dark" ? "light" : "dark";

  setTheme(nextTheme);
  document.documentElement.dataset.theme = nextTheme;

  localStorage.setItem("tokenwise-theme", nextTheme);
}

  // --------------------------------------------------
  // RESTORE SAVED WORKLOADS
  // --------------------------------------------------

  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);

      if (saved) {
        const parsed: unknown = JSON.parse(saved);

        if (Array.isArray(parsed)) {
          const valid = parsed.filter(isValidWorkload);

          if (valid.length > 0) {
            // Prevent duplicate IDs in restored data.
            const unique = Array.from(
              new Map(valid.map((w) => [w.id, w])).values()
            );

            if (unique.length > 0) {
              setWorkloads(unique);
            }
          }
        }
      }
    } catch (error) {
      console.warn("Could not restore workloads:", error);
    } finally {
      setLoaded(true);
    }
  }, []);

  // --------------------------------------------------
  // SAVE WORKLOADS
  // --------------------------------------------------

  useEffect(() => {
    if (!loaded) return;

    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify(workloads)
      );
    } catch (error) {
      console.warn("Could not save workloads:", error);
    }
  }, [workloads, loaded]);

  // --------------------------------------------------
  // COST CALCULATION
  // --------------------------------------------------

  const analysis: AnalysisData | null = useMemo(() => {
    if (!workloads.length) return null;

    try {
      return calculateAllWorkloads(workloads);
    } catch (error) {
      console.error("Cost calculation failed:", error);
      return null;
    }
  }, [workloads]);

  const totalCost = analysis?.currentCost ?? 0;
  const optimizedCost = analysis?.optimizedCost ?? 0;
  const savings = analysis?.totalSavings ?? 0;

  const annualCurrent = totalCost * 12;
  const annualOptimized = optimizedCost * 12;
  const annualSavings = savings * 12;

  const savingsPercent =
    totalCost > 0 ? (savings / totalCost) * 100 : 0;

  // --------------------------------------------------
  // WORKLOAD OPERATIONS
  // --------------------------------------------------

  function updateWorkload(
    id: number,
    field: keyof Workload,
    value: string | number
  ) {
    setWorkloads((old) =>
      old.map((item) =>
        item.id === id
          ? { ...item, [field]: value }
          : item
      )
    );

    setResult(false);
    setCalculationError("");
  }

  function addWorkload() {
    setWorkloads((old) => {
      const newId =
        Math.max(0, ...old.map((w) => w.id)) + 1;

      return [
        ...old,
        {
          ...createWorkload(
            newId,
            `Workload ${old.length + 1}`
          ),
          model: MODEL_NAMES.includes("GPT-4.1 mini")
            ? "GPT-4.1 mini"
            : DEFAULT_MODEL,
          requests: 10000,
          inputTokens: 1000,
          outputTokens: 500,
          task: "Summarisation",
        },
      ];
    });

    setResult(false);
  }

  function removeWorkload(id: number) {
    setWorkloads((old) =>
      old.filter((item) => item.id !== id)
    );

    setResult(false);
  }

  function resetWorkloads() {
    const confirmed = window.confirm(
      "Reset all workloads to the default example?"
    );

    if (!confirmed) return;

    setWorkloads([createWorkload(1)]);
    setResult(false);
    setCalculationError("");
    setAiError("");
    setAiNotice("");
    setAiDescription("");
  }

  // --------------------------------------------------
  // VALIDATION
  // --------------------------------------------------

  function validateWorkloads(): string {
    if (workloads.length === 0) {
      return "Add at least one workload before calculating.";
    }

    for (const [index, w] of workloads.entries()) {
      const label = w.name.trim() || `Workload ${index + 1}`;

      if (!w.name.trim()) {
        return `Enter a name for workload ${index + 1}.`;
      }

      if (!MODEL_NAMES.includes(w.model)) {
        return `Select a valid model for ${label}.`;
      }

      if (
        !Number.isFinite(w.requests) ||
        w.requests <= 0
      ) {
        return `Monthly requests for ${label} must be greater than zero.`;
      }

      if (
        !Number.isFinite(w.inputTokens) ||
        w.inputTokens < 0
      ) {
        return `Input tokens for ${label} cannot be negative.`;
      }

      if (
        !Number.isFinite(w.outputTokens) ||
        w.outputTokens < 0
      ) {
        return `Output tokens for ${label} cannot be negative.`;
      }

      if (
        w.repeatedPrefix < 0 ||
        w.repeatedPrefix > 100 ||
        w.batchEligible < 0 ||
        w.batchEligible > 100
      ) {
        return `Percentages for ${label} must be between 0 and 100.`;
      }
    }

    return "";
  }

  function calculate() {
    const error = validateWorkloads();

    if (error) {
      setCalculationError(error);
      setResult(false);
      return;
    }

    if (!analysis) {
      setCalculationError(
        "Cost calculation failed. Please check your inputs and model prices."
      );
      setResult(false);
      return;
    }

    setCalculationError("");
    setResult(true);
  }

  // --------------------------------------------------
  // AI RESPONSE VALIDATION
  // --------------------------------------------------

  function validateAIData(data: unknown): ParsedWorkload {
    if (!data || typeof data !== "object") {
      throw new Error("Invalid AI response.");
    }

    const raw = data as Record<string, unknown>;

    const requests = Number(raw.requests);
    const inputTokens = Number(raw.inputTokens);
    const outputTokens = Number(raw.outputTokens);

    if (
      !Number.isFinite(requests) ||
      requests <= 0 ||
      !Number.isFinite(inputTokens) ||
      inputTokens < 0 ||
      !Number.isFinite(outputTokens) ||
      outputTokens < 0
    ) {
      throw new Error(
        "Valid monthly requests, input tokens and output tokens are required."
      );
    }

    return {
      name:
        typeof raw.name === "string" && raw.name.trim()
          ? raw.name.trim()
          : "My AI Workload",

      requests,
      inputTokens,
      outputTokens,

      task:
        typeof raw.task === "string" &&
        TASKS.includes(raw.task)
          ? raw.task
          : "Chat",

      quality:
        typeof raw.quality === "string" &&
        QUALITIES.includes(raw.quality)
          ? raw.quality
          : "Good enough is fine",

      repeatedPrefix: clampPercent(raw.repeatedPrefix),
      batchEligible: clampPercent(raw.batchEligible),
    };
  }

  // --------------------------------------------------
  // APPLY PARSED DATA
  // --------------------------------------------------

  function applyParsedWorkload(data: ParsedWorkload) {
    setWorkloads((old) => {
      const first = old[0] ?? createWorkload(1);

      return [
        {
          ...first,
          ...data,
        },
        ...old.slice(1),
      ];
    });

    setResult(false);
    setCalculationError("");
  }

  // --------------------------------------------------
  // GEMINI WORKLOAD ANALYSIS
  // --------------------------------------------------

  async function analyzeWithGemini() {
    const description = aiDescription.trim();

    if (description.length < 10) {
      setAiError(
        "Please describe your workload in at least 10 characters."
      );
      setAiNotice("");
      return;
    }

    setAiLoading(true);
    setAiError("");
    setAiNotice("");

    try {
      const response = await fetch("/api/parse-workload", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          description,
        }),
      });

      const payload = await response.json();

      if (!response.ok) {
        throw new Error(
          payload?.error || "Gemini analysis failed."
        );
      }

      const parsed = validateAIData(payload?.data);

      applyParsedWorkload(parsed);

      setAiNotice(
        "Workload successfully analyzed. Review the extracted values below before calculating."
      );
    } catch (error) {
      console.warn("Gemini analysis failed:", error);

      // Local fallback
      const parsed = parseWorkloadLocally(description);

      if (
        parsed.requests <= 0 ||
        !Number.isFinite(parsed.requests) ||
        !Number.isFinite(parsed.inputTokens) ||
        !Number.isFinite(parsed.outputTokens) ||
        parsed.inputTokens < 0 ||
        parsed.outputTokens < 0
      ) {
        setAiError(
          "Unable to identify all required values. Include monthly requests, average input tokens and average output tokens."
        );
      } else {
        applyParsedWorkload(parsed);

        setAiNotice(
          "Gemini was unavailable. Local parsing was used instead. Please review the extracted values."
        );
      }
    } finally {
      setAiLoading(false);
    }
  }

  // --------------------------------------------------
  // RENDER
  // --------------------------------------------------

  return (
    <main>
      {/* NAVIGATION */}

      <nav className="navbar">
        <a href="#top" className="brand">
          <span className="brand-icon">
            <Zap size={21} fill="white" />
          </span>
          TokenWise<span className="brand-dot">.</span>
        </a>

        <div className="nav-links">
          <a href="#features">Features</a>
          <a href="#calculator">Cost Calculator</a>
          <a href="#how">How it works</a>
        </div>

        <div className="nav-actions">
    <button
      className="theme-toggle"
      onClick={toggleTheme}
      type="button"
      aria-label="Toggle color theme"
      title={`Switch to ${theme === "dark" ? "light" : "dark"} mode`}
    >
      {theme === "dark" ? (
        <>
          <Sun size={18} />
          <span>Light</span>
        </>
      ) : (
        <>
          <Moon size={18} />
          <span>Dark</span>
        </>
      )}
    </button>
    </div>

        <a href="#calculator" className="nav-button">
          Get started <ArrowRight size={15} />
        </a>
      </nav>

      {/* HERO */}

      <section className="hero" id="top">
        <div className="hero-badge">
          <Sparkles size={14} />
          SMARTER AI SPENDING STARTS HERE
        </div>

        <h1>
          Your AI costs are high.
          <br />
          <span>They don&apos;t have to be.</span>
        </h1>

        <p className="hero-description">
          Discover cheaper AI models, optimize your API usage,
          and identify potential savings with transparent,
          workload-based estimates.
        </p>

        <div className="hero-actions">
          <a href="#calculator" className="primary-button">
            Optimize my costs <ArrowRight size={17} />
          </a>

          <a href="#how" className="secondary-button">
            Explore how it works
          </a>
        </div>

        <div className="hero-trust">
          <span>
            <CheckCircle2 size={15} /> Free to use
          </span>
          <span>
            <CheckCircle2 size={15} /> No login required
          </span>
          <span>
            <CheckCircle2 size={15} /> Transparent estimates
          </span>
        </div>

        <div className="hero-stats">
          <div>
            <strong>{MODEL_NAMES.length}</strong>
            <span>Reference models</span>
          </div>

          <div>
            <strong>Multi</strong>
            <span>Workload analysis</span>
          </div>

          <div>
            <strong>Live</strong>
            <span>Interactive estimates</span>
          </div>
        </div>
      </section>

      {/* AI WORKLOAD SETUP */}

      <section className="ai-section" id="ai-workload">
        <div className="ai-card">
          <div className="ai-heading">
            <span className="eyebrow">
              <Sparkles size={15} />
              AI-ASSISTED WORKLOAD SETUP
            </span>

            <h2>Describe your AI workload.</h2>

            <p>
              Let Gemini extract your usage details and prepare
              the calculator automatically.
            </p>
          </div>

          <textarea
            className="ai-textarea"
            placeholder="Example: I run a customer support chatbot with 40,000 monthly requests, 1,200 average input tokens and 500 average output tokens per request..."
            value={aiDescription}
            onChange={(e) => {
              setAiDescription(e.target.value);
              setAiError("");
              setAiNotice("");
            }}
            rows={5}
            aria-label="Describe your AI workload"
          />

          <button
            className="calculate-button"
            onClick={analyzeWithGemini}
            disabled={aiLoading}
          >
            <Sparkles size={18} />

            {aiLoading
              ? "Analyzing workload..."
              : "Analyze workload"}

            {!aiLoading && <ArrowRight size={18} />}
          </button>

          {aiError && (
            <p role="alert" style={{ color: "#ef4444" }}>
              {aiError}
            </p>
          )}

          {aiNotice && (
            <p role="status" style={{ color: "#16a34a" }}>
              {aiNotice}
            </p>
          )}

          <p className="ai-note">
            AI-extracted values are estimates. Review and edit
            them before calculating costs.
          </p>
        </div>
      </section>

      {/* COST CALCULATOR */}

      <section className="calculator-section" id="calculator">
        <div className="section-heading">
          <span className="eyebrow">THE COST OPTIMIZER</span>

          <h2>Know what your AI really costs.</h2>

          <p>
            Add workloads and explore model and usage
            optimization opportunities.
          </p>
        </div>

        <div className="calculator-card">
          <div className="card-top">
            <div>
              <h3>
                <BarChart3 size={20} />
                Your AI workloads
              </h3>

              <p>
                Enter monthly usage for each model-powered application.
              </p>
            </div>

            <span className="live-tag">
              <span className="live-dot" />
              ESTIMATOR
            </span>
          </div>

          {/* WORKLOADS */}

          {workloads.map((w, index) => (
            <div className="workload-item" key={w.id}>
              <div className="workload-heading">
                <span className="workload-number">
                  {String(index + 1).padStart(2, "0")}
                </span>

                <input
                  className="workload-name"
                  value={w.name}
                  onChange={(e) =>
                    updateWorkload(
                      w.id,
                      "name",
                      e.target.value
                    )
                  }
                  aria-label={`Workload ${index + 1} name`}
                />

                {workloads.length > 1 && (
                  <button
                    className="delete-button"
                    onClick={() => removeWorkload(w.id)}
                    aria-label={`Remove ${w.name}`}
                    type="button"
                  >
                    <Trash2 size={16} />
                  </button>
                )}
              </div>

              <div className="input-grid">
                <label>
                  Current model

                  <div className="select-wrap">
                    <select
                      value={w.model}
                      onChange={(e) =>
                        updateWorkload(
                          w.id,
                          "model",
                          e.target.value
                        )
                      }
                    >
                      {MODEL_NAMES.map((model) => (
                        <option key={model} value={model}>
                          {model}
                        </option>
                      ))}
                    </select>

                    <ChevronDown size={15} />
                  </div>
                </label>

                <label>
                  Task type

                  <div className="select-wrap">
                    <select
                      value={w.task}
                      onChange={(e) =>
                        updateWorkload(
                          w.id,
                          "task",
                          e.target.value
                        )
                      }
                    >
                      {TASKS.map((task) => (
                        <option key={task} value={task}>
                          {task}
                        </option>
                      ))}
                    </select>

                    <ChevronDown size={15} />
                  </div>
                </label>

                <label>
                  Requests per month

                  <input
                    type="number"
                    min="1"
                    value={w.requests}
                    onChange={(e) =>
                      updateWorkload(
                        w.id,
                        "requests",
                        e.target.value === ""
                          ? 0
                          : Number(e.target.value)
                      )
                    }
                  />
                </label>

                <label>
                  Average input tokens

                  <input
                    type="number"
                    min="0"
                    value={w.inputTokens}
                    onChange={(e) =>
                      updateWorkload(
                        w.id,
                        "inputTokens",
                        e.target.value === ""
                          ? 0
                          : Number(e.target.value)
                      )
                    }
                  />
                </label>

                <label>
                  Average output tokens

                  <input
                    type="number"
                    min="0"
                    value={w.outputTokens}
                    onChange={(e) =>
                      updateWorkload(
                        w.id,
                        "outputTokens",
                        e.target.value === ""
                          ? 0
                          : Number(e.target.value)
                      )
                    }
                  />
                </label>

                <label>
                  Quality requirement

                  <div className="select-wrap">
                    <select
                      value={w.quality}
                      onChange={(e) =>
                        updateWorkload(
                          w.id,
                          "quality",
                          e.target.value
                        )
                      }
                    >
                      {QUALITIES.map((quality) => (
                        <option key={quality} value={quality}>
                          {quality}
                        </option>
                      ))}
                    </select>

                    <ChevronDown size={15} />
                  </div>
                </label>

                <label>
                  Repeated input prefix (%)

                  <input
                    type="number"
                    min="0"
                    max="100"
                    value={w.repeatedPrefix}
                    onChange={(e) =>
                      updateWorkload(
                        w.id,
                        "repeatedPrefix",
                        clampPercent(e.target.value)
                      )
                    }
                  />
                </label>

                <label>
                  Batch eligible requests (%)

                  <input
                    type="number"
                    min="0"
                    max="100"
                    value={w.batchEligible}
                    onChange={(e) =>
                      updateWorkload(
                        w.id,
                        "batchEligible",
                        clampPercent(e.target.value)
                      )
                    }
                  />
                </label>
              </div>
            </div>
          ))}

          {/* WORKLOAD ACTIONS */}

          <button
            className="add-button"
            onClick={addWorkload}
            type="button"
          >
            <Plus size={17} />
            Add another workload
          </button>

          <button
            className="add-button"
            onClick={resetWorkloads}
            type="button"
          >
            <RotateCcw size={16} />
            Reset workloads
          </button>

          {calculationError && (
            <p role="alert" style={{ color: "#ef4444" }}>
              {calculationError}
            </p>
          )}

          <button
            className="calculate-button"
            onClick={calculate}
            type="button"
          >
            Calculate my AI costs
            <ArrowRight size={18} />
          </button>

          {/* RESULTS */}

          {result && analysis && (
            <div className="result-panel">
              <span className="eyebrow">
                ESTIMATED MONTHLY ANALYSIS
              </span>

              <div className="result-grid">
                <div>
                  <span>Current monthly cost</span>
                  <strong>{formatMoney(totalCost)}</strong>
                </div>

                <div>
                  <span>Illustrative optimized cost</span>
                  <strong>{formatMoney(optimizedCost)}</strong>
                </div>

                <div>
                  <span>Illustrative savings</span>
                  <strong className="saving">
                    {formatMoney(savings)}
                  </strong>
                </div>
              </div>

              {/* ANNUAL ANALYSIS */}

              <div className="annual-analysis">
                <span className="eyebrow">
                  ESTIMATED ANNUAL ANALYSIS
                </span>

                <div className="result-grid">
                  <div>
                    <span>Current annual cost</span>
                    <strong>{formatMoney(annualCurrent)}</strong>
                  </div>

                  <div>
                    <span>Optimized annual cost</span>
                    <strong>{formatMoney(annualOptimized)}</strong>
                  </div>

                  <div>
                    <span>Estimated annual savings</span>
                    <strong className="saving">
                      {formatMoney(annualSavings)}
                    </strong>
                  </div>
                </div>
              </div>

              {/* SAVINGS BREAKDOWN */}

              <div className="breakdown">
                <h3>Where your savings come from</h3>

                <div className="breakdown-row">
                  <span>Model downgrade</span>
                  <strong>
                    {formatMoney(
                      Math.max(
                        0,
                        analysis.currentCost -
                          analysis.downgradedCost
                      )
                    )}
                  </strong>
                </div>

                <div className="breakdown-row">
                  <span>Prompt caching</span>
                  <strong>
                    {formatMoney(analysis.cachingSavings)}
                  </strong>
                </div>

                <div className="breakdown-row">
                  <span>Batch processing</span>
                  <strong>
                    {formatMoney(analysis.batchSavings)}
                  </strong>
                </div>

                <div className="breakdown-row">
                  <span>Smart routing</span>
                  <strong>
                    {formatMoney(analysis.routingSavings)}
                  </strong>
                </div>

                <div className="breakdown-row">
                  <span>Committed capacity (illustrative)</span>
                  <strong>
                    {formatMoney(
                      analysis.committedCapacitySavings
                    )}
                  </strong>
                </div>

                <div className="breakdown-row total">
                  <span>Total estimated savings</span>
                  <strong>
                    {formatMoney(analysis.totalSavings)}
                  </strong>
                </div>
              </div>

              {/* MODEL RECOMMENDATIONS */}

              <div className="breakdown">
                <h3>Model recommendations by workload</h3>

                {analysis.lines.map((line) => (
                  <div
                    className="breakdown-row"
                    key={line.id}
                  >
                    <span>
                      {line.name} · {line.currentModel}
                    </span>

                    <strong>
                      {line.recommendedModel}

                      {line.recommendedModel !== line.currentModel
                        ? ` · saves ${formatMoney(
                            Math.max(
                              0,
                              line.currentCost -
                                line.downgradedCost
                            )
                          )}`
                        : " · keep current"}
                    </strong>
                  </div>
                ))}
              </div>

              {/* MODEL COMPARISON */}

              <div className="breakdown">
                <h3>Model comparison</h3>

                <p>
                  Estimated monthly model cost using the
                  entered token volume, before optimization
                  assumptions.
                </p>

                <div className="model-comparison-list">
                  {analysis.lines.map((line) => (
                    <div key={`models-${line.id}`}>
                      <h4>{line.name}</h4>

                      <div className="breakdown-row">
                        <span>
                          Current: {line.currentModel}
                        </span>

                        <strong>
                          {formatMoney(line.currentCost)}
                        </strong>
                      </div>

                      {line.topOptions.map((model) => (
                        <div
                          className="breakdown-row"
                          key={`${line.id}-${model.name}`}
                        >
                          <span>
                            {model.name}{" "}

                            {model.isCurrent
                              ? "(current)"
                              : model.meetsQuality
                                ? "(meets selected quality tier)"
                                : "(below selected quality tier)"}
                          </span>

                          <strong>
                            {formatMoney(model.monthlyCost)}
                          </strong>
                        </div>
                      ))}
                    </div>
                  ))}
                </div>
              </div>

              <p className="disclaimer">
                Savings are scenario estimates, not guaranteed
                discounts. Model quality tiers are preliminary
                heuristics. Confirm official provider pricing,
                cache eligibility, batch availability, routing
                quality and committed-capacity terms before
                making production changes. Annual values assume
                monthly usage remains constant for 12 months.
              </p>
            </div>
          )}

          {/* COMPARISON */}

          <div className="comparison-panel">
            <h3>Monthly cost comparison</h3>

            <div className="comparison-item">
              <div className="comparison-label">
                <span>Current spending</span>
                <strong>{formatMoney(totalCost)}</strong>
              </div>

              <div className="comparison-track">
                <div
                  className="comparison-fill current-fill"
                  style={{
                    width: totalCost > 0 ? "100%" : "0%",
                  }}
                />
              </div>
            </div>

            <div className="comparison-item">
              <div className="comparison-label">
                <span>Optimized spending</span>
                <strong>{formatMoney(optimizedCost)}</strong>
              </div>

              <div className="comparison-track">
                <div
                  className="comparison-fill optimized-fill"
                  style={{
                    width:
                      totalCost > 0
                        ? `${Math.min(
                            100,
                            Math.max(
                              0,
                              (optimizedCost / totalCost) * 100
                            )
                          )}%`
                        : "0%",
                  }}
                />
              </div>
            </div>

            <div className="comparison-footer">
              Estimated monthly savings:

              <strong>
                {formatMoney(savings)} (
                {savingsPercent.toFixed(1)}%)
              </strong>
            </div>

            {!result && (
              <p className="ai-note">
                Calculate your workloads to view the
                comparison report.
              </p>
            )}
          </div>

          <p className="disclaimer">
            Reference prices and optimization assumptions are
            maintained in the cost engine. Estimates may differ
            from actual invoices and provider-specific pricing.
          </p>
        </div>
      </section>

      {/* FEATURES */}

      <section className="features-section" id="features">
        <div className="section-heading">
          <span className="eyebrow">WHY TOKENWISE?</span>

          <h2>Optimize beyond the model.</h2>

          <p>
            Understand the cost drivers behind your AI infrastructure.
          </p>
        </div>

        <div className="feature-grid">
          <article className="feature-card">
            <span className="feature-icon">
              <Cpu />
            </span>

            <h3>Model intelligence</h3>

            <p>
              Compare available models using reference token
              prices and preliminary quality tiers.
            </p>
          </article>

          <article className="feature-card">
            <span className="feature-icon">
              <Zap />
            </span>

            <h3>Usage optimization</h3>

            <p>
              Explore caching, batch processing, routing
              and capacity scenarios.
            </p>
          </article>

          <article className="feature-card">
            <span className="feature-icon">
              <ShieldCheck />
            </span>

            <h3>Transparent insights</h3>

            <p>
              Review assumptions and validate recommendations
              before implementation.
            </p>
          </article>
        </div>
      </section>

      {/* HOW IT WORKS */}

      <section className="how-section" id="how">
        <span className="eyebrow">SIMPLE PROCESS</span>

        <h2>Three steps to smarter spending.</h2>

        <div className="steps-grid">
          <div>
            <span>01</span>
            <h3>Enter your usage</h3>
            <p>
              Describe your AI workloads and monthly token usage.
            </p>
          </div>

          <div>
            <span>02</span>
            <h3>Analyze your costs</h3>
            <p>
              Compare reference model costs and optimization scenarios.
            </p>
          </div>

          <div>
            <span>03</span>
            <h3>Review potential savings</h3>
            <p>
              Validate model quality and provider eligibility
              before applying changes.
            </p>
          </div>
        </div>
      </section>

      {/* FOOTER */}

      <footer className="footer">
        <a href="#top" className="brand">
          <span className="brand-icon">
            <Zap size={18} fill="white" />
          </span>

          TokenWise<span className="brand-dot">.</span>
        </a>

        <p>Smarter AI spending. Better engineering.</p>

        <span>© 2026 TokenWise. All rights reserved.</span>
      </footer>
    </main>
  );
}
