import type { StartedDockerComposeEnvironment } from 'testcontainers';

export type ComposeEnvironmentOptions = {
  composeFilePath?: string;
  composeFile?: string;
};

export class ComposeEnvironment {
  private environment?: StartedDockerComposeEnvironment;

  constructor(
    private readonly options: ComposeEnvironmentOptions = {
      composeFilePath: 'infra/docker',
      composeFile: 'docker-compose.e2e.yml'
    }
  ) {}

  async start() {
    const { DockerComposeEnvironment, Wait } = await import('testcontainers');
    this.environment = await new DockerComposeEnvironment(
      this.options.composeFilePath ?? 'infra/docker',
      this.options.composeFile ?? 'docker-compose.e2e.yml'
    )
      .withWaitStrategy('mock-platform', Wait.forHttp('/health', 8090).forStatusCode(200))
      .up();
    return this.environment;
  }

  async stop() {
    if (this.environment) {
      await this.environment.down({ removeVolumes: true });
      this.environment = undefined;
    }
  }
}
