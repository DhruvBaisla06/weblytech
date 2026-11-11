# Webly Tech

Interactive studio website for Webly Tech: Digital Engineering, Content Studio and Growth Lab.
Next.js 16, React 19, TypeScript, Tailwind CSS v4, React Three Fiber.

```bash
npm ci             # install (Node 22.12+)
npm run dev        # http://localhost:3000
npm run test       # unit and integration tests
npm run test:e2e   # browser suites (needs a production build and a browser; playwright-core is a pinned devDependency; see docs/DEPLOYMENT.md section 6A)
npm run check      # typecheck + lint + test + production build
```

Configuration lives in `.env.example`. Without any configuration the site runs fully, and the inquiry form reports demo mode.

| Document | Contents |
|---|---|
| [CLAUDE.md](CLAUDE.md) | Architecture, conventions, quality rules |
| [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md) | Environment variables, commands, Vercel steps, post-deploy checklist |
| [docs/PRODUCTION-READINESS.md](docs/PRODUCTION-READINESS.md) | What is verified, what is incomplete, known limitations |
| [docs/INTEGRATIONS.md](docs/INTEGRATIONS.md) | Inquiry delivery, CRM webhook, analytics and consent |
| [docs/STUDIO-ASSETS.md](docs/STUDIO-ASSETS.md) | Replacing 3D stand-ins with GLB models |
| [docs/PROGRESS.md](docs/PROGRESS.md) | Build history and remaining work |
| [docs/ENVIRONMENT_SETUP.md](docs/ENVIRONMENT_SETUP.md) | Local database, CRM, production database, email, storage |
| [docs/COMBINED_WEBSITE_CRM_EXECUTION_ROADMAP.md](docs/COMBINED_WEBSITE_CRM_EXECUTION_ROADMAP.md) | Combined website and CRM launch roadmap, audit, decisions, gates |
| [docs/COMPLETE_AGENCY_CRM_IMPLEMENTATION_PLAN.md](docs/COMPLETE_AGENCY_CRM_IMPLEMENTATION_PLAN.md) | The governing CRM and client portal plan |
| [docs/PORTFOLIO_INVENTORY.md](docs/PORTFOLIO_INVENTORY.md), [docs/PORTFOLIO-CHECKLIST.md](docs/PORTFOLIO-CHECKLIST.md) | Portfolio source data and what is outstanding |
| [docs/3D_ASSET_MANIFEST.md](docs/3D_ASSET_MANIFEST.md) | The 3D models and textures, and what is not recorded about them |
