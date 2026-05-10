# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Context

**WorthIt** backend — Node.js + Express + TypeScript API for a manual-entry net worth tracker. Pairs with `../frontend/`.

## Commands

```bash
npm run dev      # tsx watch mode — hot reload
npm run build    # tsc → dist/
npm run start    # run compiled dist/index.js
```

Requires `.env` with `MONGODB_URI`, `JWT_SECRET`, `PORT` (default 4000), `NODE_ENV`.

## Architecture

Entry: `src/index.ts` — Express app, middleware chain (helmet, morgan, cors, express-async-errors), route mounting.

```
src/
├── middleware/auth.ts          # JWT validation; attaches req.user
├── models/
│   ├── Asset.ts                # 13 categories with category-specific optional fields
│   ├── Liability.ts            # 4 categories
│   └── Snapshot.ts             # Indexed by userId + createdAt for history queries
├── controllers/                # Route handlers
├── routes/                     # Express routers (all non-auth routes require auth middleware)
└── services/
    ├── CalculationService.ts   # calculateNetWorth() — totals, breakdowns, ratios
    └── SnapshotService.ts      # createSnapshot() — called automatically on every write
```

**Auto-snapshot pattern**: Every asset/liability create/update/delete calls `SnapshotService.createSnapshot()`. This is how 12-month history works — never skip it on write operations.

**CalculationService** categorizes assets into three buckets (liquid, investment, tangible) and derives ratios (debt-to-asset, debt-coverage, secured vs unsecured). Changes to asset categories in the model must be reflected here.

JWT tokens expire in 7 days. The `express-async-errors` package auto-catches unhandled promise rejections in route handlers — no need to wrap handlers in try/catch.

## Data Model Notes

**Asset categories** (13): `cash`, `bank`, `mutual_fund`, `shares`, `sip`, `physical_metals`, `loan_given`, `fd`, `property`, `crypto`, `retirement`, `collectibles`, `insurance`, `business`. Each has a `status` field: `active | sold | archived`. The `liquidate` endpoint marks an asset as sold and optionally transfers proceeds to another asset.

**Liability categories** (4): `credit_card`, `bank_loan`, `personal_loan`, `emi`.

**User preferences** stored on the User model: currency symbol (default `₹`), number format (`indian` vs `international`), date format, avatar, profession, monthly income.
