import type { WorkflowStep } from "../types/workflow";
import { sleep } from "../utils/sleep";

export class RetryManager {
  async execute<T>(step: WorkflowStep, operation: (attempt: number) => Promise<T>): Promise<T> {
    let lastError: unknown;

    for (let attempt = 1; attempt <= step.retryPolicy.maxAttempts; attempt += 1) {
      try {
        return await this.withTimeout(operation(attempt), step.timeout.timeoutMs);
      } catch (error) {
        lastError = error;
        if (attempt >= step.retryPolicy.maxAttempts || !this.isRetryable(step, error)) break;
        await sleep(this.delayFor(step, attempt));
      }
    }

    throw lastError;
  }

  private delayFor(step: WorkflowStep, attempt: number): number {
    if (step.retryPolicy.strategy === "fixed") return step.retryPolicy.backoffMs;
    return step.retryPolicy.backoffMs * 2 ** Math.max(0, attempt - 1);
  }

  private isRetryable(step: WorkflowStep, error: unknown): boolean {
    const name = error instanceof Error ? error.name : "Error";
    return step.retryPolicy.retryableErrors.includes(name) || step.retryPolicy.retryableErrors.includes("Error");
  }

  private async withTimeout<T>(promise: Promise<T>, timeoutMs: number): Promise<T> {
    let timeout: NodeJS.Timeout | undefined;
    const timeoutPromise = new Promise<never>((_resolve, reject) => {
      timeout = setTimeout(() => {
        const error = new Error(`Step timed out after ${timeoutMs}ms`);
        error.name = "TimeoutError";
        reject(error);
      }, timeoutMs);
    });

    try {
      return await Promise.race([promise, timeoutPromise]);
    } finally {
      if (timeout) clearTimeout(timeout);
    }
  }
}
