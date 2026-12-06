# Features (Next App Router)

Inspiration from internal frontend guidance, mapped for this monorepo:

- Prefer feature folders under `src/features/<name>/` for new client UI (components, hooks, model).
- Keep Next `app/` routes as thin wrappers that compose features + server data.
- Shared primitives live in `@booking/ui` (shadcn/Radix + Tailwind), not feature folders.
- Named exports, no `React.FC`. Pages may use `export default` (Next requirement).
- Zustand for client UI only; server data via RSC / Route Handlers (TanStack Query later — see `lib/query/keys.ts`).
