# Главное правило: строго соблюдать границы задачи

- Выполнять только то, что пользователь явно поручил. Не расширять задачу по собственной инициативе.
- Любые дополнительные улучшения, возможности, рефакторинги, изменения поведения и ограничения доступа сначала предлагать пользователю. Вносить их только после явного подтверждения точной фразой «да,исполняй» применительно к конкретному предложению.
- Не считать полезность, безопасность, архитектурные соображения или связь с текущей задачей разрешением на дополнительные изменения. Если для задачи требуется изменение за пределами явно согласованного объёма, сначала объяснить необходимость и получить указанное подтверждение.
- Не изменять попутно другие модули, API, права доступа или пользовательские сценарии. Не выполнять незапрошенные откаты и исправления.
- Это главное рабочее правило проекта: оно имеет приоритет над рекомендациями о проактивности и улучшениях в остальных проектных инструкциях.

<!-- BEGIN:nextjs-agent-rules -->
# This is NOT the Next.js you know

This version has breaking changes - APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` before writing any code. Heed deprecation notices.
<!-- END:nextjs-agent-rules -->

# Project Notes

## Stack
- Next.js `16.2.6` with App Router under `src/app`.
- React `19.2.4` and React DOM `19.2.4`.
- TypeScript `^5` with `strict` enabled and `moduleResolution: "bundler"`.
- React Query `@tanstack/react-query` `^5.100.9` is configured in `src/app/providers.tsx`.
- MobX `^6.16.1` and `mobx-react-lite` `^4.1.1` are configured through `src/store`.
- Ant Design `^6.4.3` is registered in `src/app/layout.tsx` with `@ant-design/nextjs-registry` `^1.3.0`, and `antd/dist/reset.css` is imported globally.
- Axios `^1.16.0` is available through the shared client in `src/api/apiClient.ts`.
- Forms and validation dependencies are installed: `react-hook-form` `^7.75.0`, `@hookform/resolvers` `^5.2.2`, and `zod` `^4.4.3`. There are no current form feature modules in `src/features`.
- Styling uses global CSS, SCSS (`sass` `^1.100.0`), and an unused legacy CSS Module file in `src/components/layout/Header/Header.module.css`.
- Tests use Vitest `^4.1.5`; Testing Library and jsdom are installed for React test support.
- Formatting/lint dependencies include ESLint `^9`, `eslint-config-next` `16.2.6`, `eslint-config-prettier` `^10.1.8`, and Prettier `^3.8.3`.

## Commands
- Install dependencies: `npm install`
- Start development server: `npm run dev`
- Build production bundle: `npm run build`
- Lint: `npm run lint`
- Run tests: `npm test`

## Architecture Reference
- Read `docs/architecture.md` before changing project structure, routes, API access, i18n, feature boundaries, static assets, or shared types.
- Keep detailed architecture notes in `docs/architecture.md`; keep this file focused on operating rules for agents.
- If the source tree and `docs/architecture.md` disagree, inspect the current source first and update the docs as part of the change.

## Current Source Layout
- `src/app` contains the root App Router shell: `layout.tsx`, `page.tsx`, `providers.tsx`, and `globals.css`.
- `src/app/page.tsx` redirects `/` to `/${defaultLocale}`. At the time of this update, localized route folders such as `src/app/[lang]` are not present, so localized pages must be added before `/en` or `/fr` can render.
- `src/app/layout.tsx` loads the Lato font with `next/font/google`, imports Ant Design reset styles, wraps children in `AntdRegistry`, and then renders `Providers`.
- `src/app/providers.tsx` is a client component that creates a React Query `QueryClient` and wraps the app in `StoreWrapper`.
- `src/components/layout/Header/Header.tsx` is a client component for logo/navigation language switching, but it is not currently mounted by any route in `src/app`.
- `src/features/home` contains `HomePage.tsx` and `HomePage.Styles.scss`. It links to `/${lang}/training`, but no localized training route currently exists.
- `src/features/training` contains `TrainingPage.tsx`, `TrainingPage.Styles.scss`, and `data/trainingData.ts`. It is a client-side recipe/ingredient training UI using Ant Design `Carousel` and `Modal`.
- `src/i18n` contains locale config, dictionary lookup, and `en`/`fr` dictionaries. Some dictionary content still refers to the earlier mortgage/application domain.
- `src/store` contains MobX root-store wiring, `StoreWrapper`, `useStores`, and `modalStore`.
- `src/types` contains shared product/application domain types that are currently not wired to active routes or API modules.
- `src/api/apiClient.ts` exports a shared Axios instance with `baseURL = "placeholderForBaseURL"`, JSON headers, `X-Nesto-Candidat: Artem`, and `timeout: 25000`.
- `public` contains favicons, default Next SVG template assets, Grouse Mountain logo PNGs, icon images, and ingredient PNG assets.

## Repository Conventions
- Commit messages use `[TYPE]:description.`. Allowed types: `FEAT` for new functionality, `FIX` for bug fixes, `REF` for refactoring, `ADD` for adding a library, and `VER` for version changes. Use uppercase types, a concise English description, no space after the colon, and a final period. Check recent commits and the actual changes before suggesting a message; do not use `feat(scope): ...` or substitute other type names.
- Each typed entry `[TYPE]:description.` must be no more than 75 characters, including the type prefix, punctuation, spaces and final period. Apply this limit separately to every typed entry when a commit contains multiple types.
- A single commit may include multiple typed entries when it contains different kinds of changes. Keep each entry concise and use its own `[TYPE]:description.` format, for example: `[FEAT]:add organization management, employee hierarchy and UI updates.` + `[REF]:unify icon rendering and styling.`. Describe the full intended commit scope, not only the most recent task.
- Return requested commit messages as plain text only, without code fences, inline code, headings, or explanatory commentary, so the entire response can be copied directly.
- Use the `@/*` TypeScript path alias for imports from `src`.
- Keep routes in `src/app`; add localized pages under `src/app/[lang]` when locale-aware routing is restored.
- Supported locales are defined in `src/i18n/config.ts`; currently `en` and `fr`, with `en` as `defaultLocale`.
- Keep feature code grouped under `src/features/<feature-name>`.
- Keep MobX stores under `src/store/reducers` and expose them through `src/store/combineReducers.ts`.
- Use `src/store/hooks/useStores.ts` to access stores from client components. It currently returns `useContext(StoreContext)`, and `StoreContext` has `RootStore` as its default value.
- Keep shared API clients under `src/api` and shared types under `src/types`.
- Prefer the existing global CSS/SCSS patterns before introducing another styling approach. The active Header styling is `Header.Styles.scss`; `Header.module.css` is legacy/unused unless a component imports it.
- Static assets in `public` must be referenced with root-relative URLs, for example `/assets/logo/GMR_logo_white.png` or `/assets/ingredients/BeefPatty.png`.
- UI icon filenames use `icon-<name>` in lowercase kebab-case (for example, `icon-add-image.svg` and `icon-save.svg`). Do not keep download prefixes, hashes, or spaces in icon filenames. Update all source and documentation references when renaming an icon. PWA icons keep their existing size-based names.
- All application-owned UI icons use the single `UiIcon` component from `@/components/Ui/UiIcon/UiIcon`, with root-relative asset URLs. Do not create per-icon React components (such as `UiPlusIcon` or `UiMinusIcon`), inline SVGs, text-symbol icons, local CSS masks, or CSS-drawn interface glyphs.
- Monochrome SVG icons use `UiIcon`'s default CSS mask and inherit `currentColor`. Set their context color directly with existing palette variables such as `var(--color_primary-300)` or `var(--color_neutral-500)`. Do not add `--icon-*` / `--button-*` color aliases, hardcoded CSS icon colors, or color filters. If the palette lacks a required color, state the missing token and ask before extending it.
- `preserveColors` is reserved for original artwork (raster illustrations, branding, or an existing fixed-color asset awaiting an approved palette token). Do not recolor original artwork or replace a supplied asset to force it into a mask. The green Done asset currently uses this mode because there is no matching green palette token.
- Icons alongside text or inside a named button/link are decorative (`UiIcon` hides them from assistive technology by default). Every icon-only control needs its own localized accessible action name. Use `UiIcon label` only when the icon itself conveys information without a named parent control. Never use a filename as an accessible label.
- By default, Edit and Delete actions use circular icon-only `UiButton` controls with `variant="secondary"`, a white background, and a circular outline. Use `UiIcon` with `/assets/icons/icon-edit.svg` for Edit and `/assets/icons/icon-delete.svg` (the trash-can artwork) for Delete. In enabled controls, both the icon and outline use `var(--color_primary-300)`. Follow the existing Menu page action-button pattern, including responsive sizing and localized accessible action names. Add visible Edit/Delete button text only when the user explicitly requests buttons with text.
- Size icons through the existing context CSS class, preserving responsive sizes, focus targets and alignment. Photos/content images continue to use `next/image`; PWA/favicons remain metadata assets. Ant Design's internal control/status icons remain owned by the library; any application-supplied icon slot uses `UiIcon`. See the icon standard and official references in `docs/architecture.md`.
- Use the shared `UiModalRoot` / `modalStore` flow for confirmations and app dialogs. Do not use `window.confirm`, `window.alert`, or direct Ant Design `Modal` calls for new app UI unless the shared modal cannot support the case.
- Module tile settings use `UiModuleCard`'s top-right `settingsAction` with `/assets/icons/icon-dots.svg` through `UiIcon`. Keep the settings button separate from the tile navigation link. Open settings through `modalStore` / `UiModalRoot`, using the same catalog form pattern as the add (+) action: shared title/body/footer, localized Cancel/Save, `confirmForm`, validation and `confirmLoading`. Reuse this pattern for module settings throughout the project; do not introduce feature-local dialogs or alternate settings glyphs.
- When a modal footer has only one button, center that button horizontally. Apply this through the shared modal footer styles.
- For all buttons in every language, labels with two or three words capitalize the first letter of each word (for example, `Add Recipe`, `Back To Recipes`). Other labels use sentence case (for example, `Save`, `Reset search and filters`). Remaining letters are lowercase. The shared `UiButton` enforces this for plain and nested text; native button labels must follow the same rule. Do not force all-uppercase text through CSS or an uppercase option.
- Keep module headers consistent with order entry: module title above organization / location, matching typography, spacing, and back-button sizing. Reuse `src/styles/moduleHeader.scss` instead of introducing different header text styles.
- On mobile, if the full organization / location subtitle does not fit the header, show only the final segment (location). Use the shared `ModuleHeaderSubtitle` component so this responds to actual text overflow and available width.
- Dish photos are always square (1:1) across the app. Design image containers and previews as squares and fill them without empty side bands; do not place square dish photos in wide landscape frames. This does not apply to preparation-step photos or video.
- When adding user-facing localized text, update both `src/i18n/dictionaries/en.ts` and `src/i18n/dictionaries/fr.ts`.

## Loading indicators
- Use `UiButton loading={pending}` for an asynchronous button action. In shared dialogs, set `modalStore`'s `confirmLoading` while the request is pending. Preserve the action's accessible name, dimensions and original label; disable duplicate submission and keep existing synchronous submit guards.
- Use the single global loader only when the whole screen is unavailable. `src/app/loading.tsx` connects route fallback lifetime to it. For explicit blocking operations, use `loadingStore.run(localizedLabel, operation)`; in effects, return the release function from `loadingStore.begin(localizedLabel)`. Never activate it for every fetch, background refetch, polling or a local form submission.
- Prefer the smallest relevant loading scope. Existing table loading stays local. Do not show a global overlay and a button spinner for the same operation. Use skeletons for progressive content and determinate progress when real progress is available; do not invent percentages or add artificial waits.
- The global loader waits 200ms before appearing to avoid flashes, then covers the viewport with a 50% black overlay. It blocks pointer/keyboard interaction and scrolling, and restores them when loading finishes. Always release loading after success, failure and unmount. Overlapping operations must retain separate release tokens; never clear another operation's loading state.
- Reuse `UiSpinner` and `/assets/icons/icon-spinner.svg` through `UiIcon`; do not add feature-specific spinner drawings or colors. Button spinners inherit their button color; the global spinner uses existing palette tokens. Respect `prefers-reduced-motion`, preserve localized status text and `aria-busy`, and display request errors after loading ends.
- The global loader is an independent native top-layer status surface because the single shared `modalStore` cannot cover an already open dialog without replacing it. Continue using `UiModalRoot` for application dialogs and confirmations.
- Implementation details and primary references: `docs/architecture.md`, section "Loading indicators".

## Verification
- Do not run `npm run lint` or `npm run build` unless the user explicitly asks for it.
- When implementation is complete, tell the user: "Можно проверить билд и линт."
- For utility or data-shaping changes, add or update focused Vitest coverage and run `npm test`.
- Before changing any Next.js API usage, read the relevant version-matched docs in `node_modules/next/dist/docs/`.
