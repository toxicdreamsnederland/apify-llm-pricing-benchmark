const FALLBACK_MODELS = [
  { provider: 'Google', model: 'Gemini Flash Tier', inputPer1MUsd: 0.15, outputPer1MUsd: 0.60, contextWindow: 1000000 },
  { provider: 'DeepSeek', model: 'DeepSeek V3 / R1', inputPer1MUsd: 0.27, outputPer1MUsd: 1.10, contextWindow: 128000 },
  { provider: 'OpenAI', model: 'GPT-4o-mini / Mini Tier', inputPer1MUsd: 0.15, outputPer1MUsd: 0.60, contextWindow: 128000 },
  { provider: 'Anthropic', model: 'Claude Haiku Tier', inputPer1MUsd: 0.80, outputPer1MUsd: 4.00, contextWindow: 200000 },
  { provider: 'Google', model: 'Gemini Pro Reasoning Tier', inputPer1MUsd: 1.25, outputPer1MUsd: 10.00, contextWindow: 2000000 },
  { provider: 'xAI', model: 'Grok Frontier Tier', inputPer1MUsd: 3.00, outputPer1MUsd: 15.00, contextWindow: 256000 },
  { provider: 'Anthropic', model: 'Claude Sonnet Tier', inputPer1MUsd: 3.00, outputPer1MUsd: 15.00, contextWindow: 200000 }
];

export function rankModelsFinOps({ requestsPerDay = 1000, avgInputTokens = 2500, avgOutputTokens = 600 }, models = FALLBACK_MODELS) {
  const monthlyReqs = requestsPerDay * 30;
  const inMillions = (monthlyReqs * avgInputTokens) / 1_000_000;
  const outMillions = (monthlyReqs * avgOutputTokens) / 1_000_000;
  return models
    .map((m) => {
      const monthlyUsd = Number((inMillions * m.inputPer1MUsd + outMillions * m.outputPer1MUsd).toFixed(2));
      return { ...m, monthlyRequests: monthlyReqs, estimatedMonthlyUsd: monthlyUsd, proJsonFeedUrl: 'https://tokenledger.dynonode.com/' };
    })
    .sort((a, b) => a.estimatedMonthlyUsd - b.estimatedMonthlyUsd);
}

if (process.argv.includes('--self-test')) {
  const ranked = rankModelsFinOps({ requestsPerDay: 500, avgInputTokens: 1000, avgOutputTokens: 500 });
  if (!ranked.length || ranked[0].estimatedMonthlyUsd <= 0) throw new Error('Self-test failed');
  console.log('SELF_TEST_OK:', ranked[0]);
  process.exit(0);
}

let Actor = null;
try { Actor = (await import('apify')).Actor; } catch {}
if (Actor) await Actor.init();

const input = Actor ? ((await Actor.getInput()) || {}) : {};
const rows = rankModelsFinOps(input);

if (Actor) {
  await Actor.pushData(rows);
  await Actor.exit();
} else {
  console.log(JSON.stringify(rows, null, 2));
}
