export function evaluateCondition(expression: unknown, context: Record<string, unknown>): boolean {
  if (typeof expression === "boolean") return expression;
  if (typeof expression !== "string" || expression.trim().length === 0) return true;

  const normalized = expression.trim();
  if (normalized === "true") return true;
  if (normalized === "false") return false;

  const match = normalized.match(/^([a-zA-Z0-9_.-]+)\s*(==|!=|>=|<=|>|<)\s*(.+)$/);
  if (!match) return Boolean(resolvePath(context, normalized));

  const [, leftPath, operator, rawRight] = match;
  const left = resolvePath(context, leftPath);
  const right = parseLiteral(rawRight);

  switch (operator) {
    case "==":
      return left === right;
    case "!=":
      return left !== right;
    case ">":
      return Number(left) > Number(right);
    case "<":
      return Number(left) < Number(right);
    case ">=":
      return Number(left) >= Number(right);
    case "<=":
      return Number(left) <= Number(right);
    default:
      return false;
  }
}

export function resolvePath(source: Record<string, unknown>, path: string): unknown {
  return path.split(".").reduce<unknown>((value, key) => {
    if (!value || typeof value !== "object") return undefined;
    return (value as Record<string, unknown>)[key];
  }, source);
}

function parseLiteral(value: string): unknown {
  const trimmed = value.trim().replace(/^["']|["']$/g, "");
  if (trimmed === "true") return true;
  if (trimmed === "false") return false;
  if (!Number.isNaN(Number(trimmed))) return Number(trimmed);
  return trimmed;
}
