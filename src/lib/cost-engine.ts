
export type CostWorkload = {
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

export type ModelPrice = {
  provider: string;
  input: number;
  output: number;
  cachedInput: number;
  tier: number;
};

export type ModelComparison = {
  name: string;
  provider: string;
  inputPrice: number;
  outputPrice: number;
  monthlyCost: number;
  monthlySavings: number;
  qualityTier: number;
  meetsQuality: boolean;
  isCurrent: boolean;
  isCheaper: boolean;
};

export type WorkloadAnalysis = {
  id: number;
  name: string;
  currentModel: string;
  recommendedModel: string;
  currentCost: number;
  downgradedCost: number;
  optimizedCost: number;
  totalSavings: number;
  cachingSavings: number;
  batchSavings: number;
  routingSavings: number;
  committedCapacitySavings: number;
  annualSavings: number;
  modelComparisons: ModelComparison[];
  alternatives: ModelComparison[];
  topOptions: ModelComparison[];
  assumptions: string[];
};

// All prices are USD per 1 million tokens.
// Reference pricing values supplied for this project.
// Verify official provider pricing before submission.

export const MODEL_PRICES: Record<string, ModelPrice> = {
  "GPT-4.1": {
    provider: "OpenAI",
    input: 2,
    output: 8,
    cachedInput: 0.5,
    tier: 3,
  },

  "GPT-4.1 mini": {
    provider: "OpenAI",
    input: 0.4,
    output: 1.6,
    cachedInput: 0.1,
    tier: 2,
  },

  "Claude Sonnet": {
    provider: "Anthropic",
    input: 2,
    output: 10,
    cachedInput: 0.1,
    tier: 3,
  },

  "Claude Haiku": {
    provider: "Anthropic",
    input: 0.1,
    output: 0.5,
    cachedInput: 0.01,
    tier: 1,
  },

  "Gemini 2.5 Pro": {
    provider: "Google",
    input: 1.25,
    output: 10,
    cachedInput: 0.125,
    tier: 3,
  },

  "Gemini 2.5 Flash": {
    provider: "Google",
    input: 0.3,
    output: 2.5,
    cachedInput: 0.03,
    tier: 2,
  },

  "DeepSeek V3": {
    provider: "DeepSeek",
    input: 0.3,
    output: 1.2,
    cachedInput: 0.003,
    tier: 2,
  },

  "Mistral Small": {
    provider: "Mistral",
    input: 0.15,
    output: 0.6,
    cachedInput: 0.015,
    tier: 1,
  },
};

const MILLION = 1_000_000;

// Quality requirements.
const QUALITY_TIERS: Record<string, number> = {
  "Must stay frontier": 3,
  "Good enough is fine": 2,
  "Cheapest that works": 1,
};

// Explicit illustrative assumptions.
// These are not guaranteed provider discounts.
const ASSUMPTIONS = {
  batchDiscount: 0.5,
  easyTrafficShare: 0.2,
  committedCapacityDiscount: 0.2,
  routingEnabled: true,
};

function roundMoney(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

// Calculate the cost of one workload.
function calculateRawCost(
  requests: number,
  inputTokens: number,
  outputTokens: number,
  inputPrice: number,
  outputPrice: number
): number {
  return (
    requests *
    (
      inputTokens * inputPrice +
      outputTokens * outputPrice
    )
  ) / MILLION;
}

// Validate workload before calculations.
function validateWorkload(workload: CostWorkload): void {
  if (!workload || !workload.name?.trim()) {
    throw new Error("Please enter a valid workload name.");
  }

  if (!MODEL_PRICES[workload.model]) {
    throw new Error(`Unknown model: ${workload.model}`);
  }

  if (
    !Number.isFinite(workload.requests) ||
    workload.requests <= 0
  ) {
    throw new Error("Monthly requests must be greater than zero.");
  }

  if (
    !Number.isFinite(workload.inputTokens) ||
    workload.inputTokens < 0 ||
    !Number.isFinite(workload.outputTokens) ||
    workload.outputTokens < 0
  ) {
    throw new Error("Token values must be zero or greater.");
  }

  if (
    !Number.isFinite(workload.repeatedPrefix) ||
    workload.repeatedPrefix < 0 ||
    workload.repeatedPrefix > 100
  ) {
    throw new Error("Repeated prefix must be between 0 and 100.");
  }

  if (
    !Number.isFinite(workload.batchEligible) ||
    workload.batchEligible < 0 ||
    workload.batchEligible > 100
  ) {
    throw new Error("Batch eligibility must be between 0 and 100.");
  }
}

// Main cost engine.
export function calculateWorkload(
  workload: CostWorkload
): WorkloadAnalysis {
  validateWorkload(workload);

  // ------------------------------------------------
  // STEP 1: CURRENT MONTHLY COST
  // ------------------------------------------------

  const currentPrice = MODEL_PRICES[workload.model];

  const currentCost = calculateRawCost(
    workload.requests,
    workload.inputTokens,
    workload.outputTokens,
    currentPrice.input,
    currentPrice.output
  );

  // ------------------------------------------------
  // STEP 2: QUALITY REQUIREMENT
  // ------------------------------------------------

  const requiredTier =
    QUALITY_TIERS[workload.quality] ??
    QUALITY_TIERS["Good enough is fine"];

  // ------------------------------------------------
  // STEP 3: COMPARE ALL AVAILABLE MODELS
  // ------------------------------------------------

  const modelComparisons: ModelComparison[] =
    Object.entries(MODEL_PRICES)
      .map(([name, price]) => {
        const monthlyCost = calculateRawCost(
          workload.requests,
          workload.inputTokens,
          workload.outputTokens,
          price.input,
          price.output
        );

        return {
          name,
          provider: price.provider,
          inputPrice: price.input,
          outputPrice: price.output,
          monthlyCost: roundMoney(monthlyCost),
          monthlySavings: roundMoney(
            currentCost - monthlyCost
          ),
          qualityTier: price.tier,
          meetsQuality: price.tier >= requiredTier,
          isCurrent: name === workload.model,
          isCheaper: monthlyCost < currentCost,
        };
      })
      .sort((a, b) => a.monthlyCost - b.monthlyCost);

  // ------------------------------------------------
  // STEP 4: FIND THE BEST MODEL ALTERNATIVE
  // ------------------------------------------------

  const alternatives = modelComparisons.filter(
    (model) =>
      !model.isCurrent &&
      model.meetsQuality &&
      model.isCheaper
  );

  // Cheapest alternative satisfying quality requirement.
  const recommended = alternatives[0];

  const recommendedModel =
    recommended?.name ?? workload.model;

  const selectedPrice = MODEL_PRICES[recommendedModel];

  const downgradedCost = recommended
    ? recommended.monthlyCost
    : currentCost;

  // ------------------------------------------------
  // STEP 5: PROMPT CACHING
  // ------------------------------------------------

  // Apply caching to the selected model, not the old model.
  const repeatedInputTokens =
    workload.inputTokens *
    (workload.repeatedPrefix / 100);

  const cachingSavings = Math.min(
    downgradedCost,
    calculateRawCost(
      workload.requests,
      repeatedInputTokens,
      0,
      selectedPrice.input - selectedPrice.cachedInput,
      0
    )
  );

  const afterCaching = Math.max(
    0,
    downgradedCost - cachingSavings
  );

  // ------------------------------------------------
  // STEP 6: BATCH PROCESSING
  // ------------------------------------------------

  // Assumes 50% discount on eligible remaining traffic.
  const batchSavings =
    afterCaching *
    (workload.batchEligible / 100) *
    ASSUMPTIONS.batchDiscount;

  const afterBatch = Math.max(
    0,
    afterCaching - batchSavings
  );

  // ------------------------------------------------
  // STEP 7: SMART MODEL ROUTING
  // ------------------------------------------------

  // Route a limited share of easy traffic to the
  // cheapest tier-1 model, when it offers a saving.
  // This is an illustrative scenario requiring quality validation.

  const routingCandidate = Object.entries(MODEL_PRICES)
    .filter(
      ([name, price]) =>
        name !== recommendedModel &&
        price.tier === 1 &&
        (
          price.input < selectedPrice.input ||
          price.output < selectedPrice.output
        )
    )
    .map(([name, price]) => ({
      name,
      price,
    }))
    .sort((a, b) => {
      const costA =
        workload.inputTokens * a.price.input +
        workload.outputTokens * a.price.output;

      const costB =
        workload.inputTokens * b.price.input +
        workload.outputTokens * b.price.output;

      return costA - costB;
    })[0];

  let routingSavings = 0;

  if (
    ASSUMPTIONS.routingEnabled &&
    routingCandidate
  ) {
    const routePrice = routingCandidate.price;

    // Effective input price accounts for caching.
    const selectedEffectiveInput =
      selectedPrice.input -
      (workload.repeatedPrefix / 100) *
      (selectedPrice.input - selectedPrice.cachedInput);

    const routeEffectiveInput =
      routePrice.input -
      (workload.repeatedPrefix / 100) *
      (routePrice.input - routePrice.cachedInput);

    const perRequestSavings =
      workload.inputTokens *
        (selectedEffectiveInput - routeEffectiveInput) +
      workload.outputTokens *
        (selectedPrice.output - routePrice.output);

    // Exclude the batch-discounted portion to avoid overlap.
    const nonBatchShare =
      1 -
      (workload.batchEligible / 100) *
      ASSUMPTIONS.batchDiscount;

    routingSavings = Math.min(
      afterBatch,
      Math.max(
        0,
        (
          workload.requests *
          ASSUMPTIONS.easyTrafficShare *
          perRequestSavings /
          MILLION
        ) * nonBatchShare
      )
    );
  }

  const afterRouting = Math.max(
    0,
    afterBatch - routingSavings
  );

  // ------------------------------------------------
  // STEP 8: COMMITTED CAPACITY
  // ------------------------------------------------

  // Meterline assignment assumption:
  // Additional flat 20% discount on remaining spend.

  const committedCapacitySavings =
    afterRouting *
    ASSUMPTIONS.committedCapacityDiscount;

  const optimizedCost = Math.max(
    0,
    afterRouting - committedCapacitySavings
  );

  // ------------------------------------------------
  // STEP 9: FINAL SAVINGS
  // ------------------------------------------------

  const totalSavings = Math.max(
    0,
    currentCost - optimizedCost
  );

  // ------------------------------------------------
  // STEP 10: RETURN COMPLETE ANALYSIS
  // ------------------------------------------------

  return {
    id: workload.id,
    name: workload.name,

    currentModel: workload.model,
    recommendedModel,

    currentCost: roundMoney(currentCost),
    downgradedCost: roundMoney(downgradedCost),
    optimizedCost: roundMoney(optimizedCost),

    totalSavings: roundMoney(totalSavings),
    annualSavings: roundMoney(totalSavings * 12),

    cachingSavings: roundMoney(cachingSavings),
    batchSavings: roundMoney(batchSavings),
    routingSavings: roundMoney(routingSavings),
    committedCapacitySavings: roundMoney(
      committedCapacitySavings
    ),

    modelComparisons,

    alternatives,

    topOptions: modelComparisons
      .filter((model) => model.meetsQuality)
      .slice(0, 3),

    assumptions: [
      "Model prices are reference values and must be verified against official provider pricing.",
      "Quality tiers are preliminary heuristics and require task-specific benchmark validation.",
      "Caching assumes the repeated prefix is eligible and successfully cached.",
      "Batch processing assumes a 50% discount on eligible remaining traffic.",
      "Routing assumes 20% of easy traffic can use a smaller model.",
      "Routing savings are calculated using the difference in model token prices.",
      "Committed capacity assumes an additional 20% discount on remaining spend.",
      "Optimization stages are applied sequentially to avoid double-counting.",
    ],
  };
}

// --------------------------------------------------
// MULTIPLE WORKLOAD AGGREGATION
// --------------------------------------------------

export function calculateAllWorkloads(
  workloads: CostWorkload[]
) {
  const lines = workloads.map(calculateWorkload);

  const sum = (
    key:
      | "currentCost"
      | "downgradedCost"
      | "optimizedCost"
      | "totalSavings"
      | "annualSavings"
      | "cachingSavings"
      | "batchSavings"
      | "routingSavings"
      | "committedCapacitySavings"
  ): number =>
    roundMoney(
      lines.reduce(
        (total, line) => total + line[key],
        0
      )
    );

  const currentCost = sum("currentCost");
  const downgradedCost = sum("downgradedCost");
  const optimizedCost = sum("optimizedCost");
  const totalSavings = sum("totalSavings");

  return {
    lines,

    currentCost,
    downgradedCost,
    optimizedCost,

    totalSavings,
    annualSavings: roundMoney(totalSavings * 12),

    cachingSavings: sum("cachingSavings"),
    batchSavings: sum("batchSavings"),
    routingSavings: sum("routingSavings"),
    committedCapacitySavings: sum(
      "committedCapacitySavings"
    ),

    modelComparisons: lines.flatMap(
      (line) => line.modelComparisons
    ),
  };
}
