# Webly Tech

Interactive studio website for Webly Tech: Digital Engineering, Content Studio and Growth Lab.
Next.js 16, React 19, TypeScript, Tailwind CSS v4, React Three Fiber.

```bash
npm ci             # install (Node 22.12+)
npm run dev        # http://localhost:3000
npm run test       # unit and integration tests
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
