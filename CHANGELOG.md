## v1.4.0

The fifth release of CatatZ introduces **full Indonesian and English support**, **report exports and account data backup**, and a **hardened authentication and session lifecycle**. This release also includes report and pagination improvements, an updated Next.js security release, and expanded session management.

This release includes 48 commits (32 non-merge) touching 213 files since v1.3.0.

---

### ✨ Highlights & New Features

#### 🌐 Full Bilingual Support (Indonesian & English) ([#49](https://github.com/kupzed/catatz/pull/49))

- Added a zero-dependency localization architecture using typed TypeScript dictionaries in `src/i18n/`.
- Added server-first locale resolution using `user_preferences.language`, with Indonesian as the default.
- Translated all user-facing dashboard and authentication flows, Zod validation messages, Server Action responses, page metadata, and PWA content.
- Added a language selector in `/settings` with optimistic updates.
- Added the additive `017-user-preferences-language.sql` migration.

#### 📊 Report Exports & Account Data Backup ([#51](https://github.com/kupzed/catatz/pull/51), [#53](https://github.com/kupzed/catatz/pull/53))

- Moved report export actions to `/reports` and improved report detail headings, breadcrumbs, and layout.
- Added account data backup from settings.
- Refined pagination controls and replaced modal/drawer backdrop blur with a solid overlay.

#### 🔐 Authentication & Session Security ([#44](https://github.com/kupzed/catatz/pull/44), [#46](https://github.com/kupzed/catatz/pull/46), [#56](https://github.com/kupzed/catatz/pull/56), [#57](https://github.com/kupzed/catatz/pull/57))

- Preserved the public tunnel origin through authentication callback redirects.
- Hardened callback redirect validation, voice action authorization, password re-authentication, avatar uploads, and session revocation checks.
- Moved the Supabase service role key into server-only configuration.
- Scoped sign-out to the current local session, leaving other devices' sessions active.
- Added active-session heartbeat and lifecycle management. Migration `018-user-sessions-cleanup.sql` revokes sessions inactive for more than 30 days, deduplicates sessions per device, and schedules daily cleanup when `pg_cron` is available.

---

### ⚙️ Platform & Tooling

- Updated Next.js, `@next/bundle-analyzer`, and `eslint-config-next` from `16.4.2` to `16.4.6` to address a security advisory.
- Added a repository-local CodeGraph MCP configuration exposing `codegraph_explore` while retaining the existing VS Code configuration ([#54](https://github.com/kupzed/catatz/pull/54)).
- Updated bilingual feature, authentication, session, and security documentation.

---

### 🧪 Tests & Quality

- Passed all **355 unit tests** across 39 test files.
- `npm run verify` completed successfully, including ESLint, TypeScript, coverage, and the production Webpack build.
- Coverage: **97.26% lines**, **100% functions**, and **87.38% branches**.

---

### 📊 Release Stats

| Metric | Value |
| --- | --- |
| Commits since v1.3.0 | 48 (32 non-merge) |
| Files changed | 213 |
| Lines added | 16,694 |
| Lines removed | 2,624 |
| Pull requests merged to `master` | #44, #46, #49, #53, #54, #56 |

---

### 🔗 Links

- [Full Changelog](https://github.com/kupzed/catatz/compare/v1.3.0...v1.4.0)
- [README](./README.md)
- [Technical Documentation](./docs/README.md)
- [Database Migrations](./docs/database-migrations.md)
