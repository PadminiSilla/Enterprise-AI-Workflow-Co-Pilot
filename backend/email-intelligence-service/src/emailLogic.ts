export type Sentiment = "positive" | "neutral" | "negative" | "needs_attention";
export type Priority = "low" | "normal" | "high" | "urgent";

export function classifySentiment(text: string): Sentiment {
  if (/blocked|angry|escalat|risk|concern|failed/i.test(text)) return "needs_attention";
  if (/thanks|great|approved|excellent|happy/i.test(text)) return "positive";
  if (/bad|delay|issue|problem/i.test(text)) return "negative";
  return "neutral";
}

export function classifyPriority(text: string): Priority {
  if (/urgent|asap|immediately|sev1|critical/i.test(text)) return "urgent";
  if (/blocked|approval|contract|risk|deadline/i.test(text)) return "high";
  if (/follow up|review|schedule/i.test(text)) return "normal";
  return "low";
}

export function recommendActions(text: string) {
  const actions = [];
  if (/schedule|meet|call/i.test(text)) actions.push("Create meeting follow-up");
  if (/approve|approval|sign/i.test(text)) actions.push("Request approval");
  if (/contract|risk|legal/i.test(text)) actions.push("Route to contract risk scan");
  if (/blocked|urgent|critical/i.test(text)) actions.push("Notify workflow owner");
  return actions.length ? actions : ["Summarize and archive"];
}

export function fallbackSummary(text: string) {
  const normalized = text.replace(/\s+/g, " ").trim();
  if (!normalized) return "No email content provided.";
  return normalized.length > 220 ? `${normalized.slice(0, 217)}...` : normalized;
}
