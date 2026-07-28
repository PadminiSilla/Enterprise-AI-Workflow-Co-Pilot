# Development Workflow

- Run `npm install` at repo root to install workspace dependencies.
- Generate Prisma client: `npm run prisma:generate`.
- Build shared utilities: `npm --workspace @enterprise-copilot/shared run build`.
- Build individual services: `npm --workspace <service> run build`.
- Run dev servers using `npm --workspace <service> run dev`.
- Use `npm run lint` and `npm run format:check` before committing.

Pre-commit hooks run via `husky` + `lint-staged`.
