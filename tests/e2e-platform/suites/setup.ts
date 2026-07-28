import { afterAll, beforeAll } from 'vitest';
import { PlatformHarness } from '../harness/platform-harness';
import { MockOrchestrationEnvironment } from '../mock/mock-orchestration-environment';

let environment: MockOrchestrationEnvironment | undefined;

export let harness: PlatformHarness;

beforeAll(async () => {
  if (process.env.E2E_USE_EXTERNAL_PLATFORM === 'true') {
    harness = new PlatformHarness();
    await harness.waitForHealth();
    return;
  }

  environment = await new MockOrchestrationEnvironment().start();
  harness = new PlatformHarness(environment.urls);
});

afterAll(async () => {
  await environment?.stop();
});
