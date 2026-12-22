# Project Architecture

This document describes the current architecture of the Horecan AI application.

## Overview

The app is a Next.js `16.2.6` project using the App Router, React `19.2.4`, TypeScript, React Query, MobX, Axios, Ant Design, global CSS, and SCSS.

Safe areas are configured centrally in the root layout with Next.js `viewport`
(`viewportFit: "cover"`, device width and initial scale 1) and iOS standalone
`appleWebApp.statusBarStyle: "default"`. Recent iOS versions can apply a native
scroll-edge blur with `black-translucent`, including over header controls.
`globals.css` exposes all four `env(safe-area-inset-*, 0px)` values as CSS
variables and paints a noninteractive primary-color strip behind the status
bar, including during scrolling. `src/styles/safeArea.scss` owns reusable
header sizing and edge padding. `src/components/layout/Footer/Footer.tsx`
owns the shared action footer used by recipe list/detail, order entry, training,
Skills, Knowledge, Knowledge management and the cart drawer. Reuse this component
for page action footers; feature pages supply actions without duplicating its shell.
Its action area is 96px high (72px up to 640px),
with 48px buttons, and the bottom safe inset is added exactly once. Height,
min-height and max-height prevent flex/grid stretching or shrinking. The
`position` prop accepts `flow` (default), `fixed`, or `sticky`; fixed mode
renders an equal-height spacer so callers do not duplicate reservations.
Children supply page-specific buttons and handlers. Order entry stays in its
viewport grid, the recipe list is fixed, recipe detail stays in document flow,
and training actions stay inside their existing fixed ingredient panel.
The headerless organization picker reserves its own top inset. Training's
sticky heading sits below the top inset. Fixed-footer content reservations grow
by the same bottom inset; do not add safe-area padding to body or route layouts,
which would duplicate the spacing and break viewport-height order-entry grids.
Bottom cart actions own their bottom inset, while navigation drawers reserve it
in the body. Side insets protect header and footer controls in landscape.

The root HTML includes an empty, aria-hidden `.ios-pwa-status-bar-tint` surface.
Only iOS standalone mode enables it (`-webkit-touch-callout` support plus
`display-mode: standalone`). It is fixed, full width, and declares the same
opaque `--color-primary` as Header, without any gradient or filters. WebKit
samples this colour to extend the burgundy background behind the system status
bar and select contrasting (white on burgundy) system text/icons. Empty-text
background clipping prevents the element from painting over app content. Its
11px minimum satisfies WebKit's greater-than-10px colour-sampling threshold
when the native status bar reserves its own space and the top safe inset is
zero; this is not a layout offset. Insets and header/footer sizes are unchanged.
The HTML canvas and body keep the neutral page background, and body has a
viewport minimum height. Do not paint the entire HTML canvas burgundy for the
status bar: iOS standalone scrolling can expose that canvas behind page content,
creating a large area that looks like an expanded footer even on pages without
one. Only the dedicated top surfaces own the status-bar tint.
Android and browser tabs keep the element hidden. This is a WebKit compatibility
workaround, not a supported API for disabling native blur or forcing icon colour;
verify on target iPhones in light/dark appearance and after scrolling.

Evidence and WebKit source references:
[iOS PWA top blur investigation](https://github.com/rexdotsh/ios-pwa-top-blur)
and [WebKit issue 301994](https://bugs.webkit.org/show_bug.cgi?id=301994#c20).
When testing a metadata change, remove the old Home Screen icon and reinstall
from Safari: an existing installation may retain its old status-bar mode.

Button labels with two or three words capitalize each word in every language;
other labels use sentence case. `UiButton` applies `formatButtonLabel` to plain and nested text while
preserving markup, icons and numeric badges. Shared modal action buttons use
the same formatter. Native button captions follow this convention in their source;
button styles must not force all-uppercase text.

Action button typography uses shared CSS variables from `globals.css`: 1.375rem
(22px at the default root size) for all button sizes, CSS weight 600 and
line-height 1.25, as explicitly requested by the user. The loaded Lato faces
are 300/400/700/900, so browsers resolve 600 to the available 700 face.
Shared buttons, modal/drawer actions, training controls and kitchen
actions use these tokens. Footer actions inherit the shared button typography
instead of overriding it with heading-sized text. Button heights stay independent
from text size. Reference: [Carbon button specifications](https://www.carbondesignsystem.com/building-blocks/core/components/button/specifications)
(updated October 15, 2026).

## Switcher

`components/Ui/UiSwitcher/UiSwitcher.tsx` provides a controlled
single-choice selector for two or more options. Pass a localized group `label`,
`options` (`value`, localized `label`, optional root-relative `iconSrc` and
`disabled`), the selected `value` and `onChange`. The component also accepts
group-level `disabled` and a context `className` for sizing and placement.
Optional decorative icons use `UiIcon`. Every instance has its own native radio
group name, providing browser keyboard navigation and checked/disabled semantics.

The Telegram-inspired capsule combines a translucent white surface with
`backdrop-filter: blur(24px) saturate(160%)`, a subtle border/shadow and an animated
neutral selection pill. Text and icons remain sharp because the filter applies
to the backdrop. Blur is visible when detailed content lies behind the surface;
a uniform background has no detail to blur. Colors use existing palette tokens.
Browsers without backdrop filtering use an opaque white fallback. Reduced motion
disables selection animation; reduced transparency uses the opaque surface.

```tsx
<UiSwitcher
    label={labels.view}
    options={[
        { value: "all", label: labels.all },
        { value: "work", label: labels.work },
    ]}
    value={view}
    onChange={setView}
/>
```

References: [MDN backdrop-filter](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Properties/backdrop-filter)
and [WAI radio group pattern](https://www.w3.org/WAI/ARIA/apg/patterns/radio/).

## Loading indicators

`UiSpinner` renders the shared `icon-spinner.svg` through `UiIcon` and inherits
context color. Its animation stops under `prefers-reduced-motion`. `UiButton`
accepts `loading`; `UiButtonContent` keeps the original content in the layout
and accessibility tree while visually replacing it with the spinner. Button
dimensions and accessible action names remain stable. Loading disables the
button and sets `aria-busy`; loading links expose `aria-disabled` and have no
navigation target. Shared modal confirmations use `confirmLoading`, independently
of `confirmDisabled`, through the same content renderer. Organization-type
create/edit/delete, organization create/edit/delete/deactivation and sign-out
now use this state. Existing pending guards and localized errors are retained.

`loadingStore` owns independent operation tokens. `run(label, operation)` uses
`finally` to release its token; `begin(label)` returns an idempotent release
callback suitable for effect cleanup. The latest pending operation supplies the
localized label, and the root remains active until every token is released.
`UiGlobalLoaderRoot` is mounted once in `Providers`. `src/app/loading.tsx`
registers its mounted fallback through `UiRouteLoading`, releasing on unmount.
The fallback reads the current `lang` query on the client for EN/FR status text;
the overlay requires client hydration and covers page Suspense loading, not
uncached work in the root layout before that boundary or browser document loads.

The global loader delays display by 200ms and cancels the timer if the operation
finishes first; it never extends an operation with an artificial minimum wait.
It opens a native modal `dialog` in the browser top layer, above Ant Design
portals, with a 50% black backdrop and a centered palette-colored spinner/status.
Native modality makes the background inert to pointer and keyboard interaction
and restores prior focus on close; layout-effect cleanup closes it before DOM
removal. The component locks and restores root document scrolling independently
of Ant Design's body scroll lock, preserving an underlying modal's lock.
Escape cannot dismiss a running operation. It does not use `modalStore` because
that store can hold only one application dialog: replacing a pending form would
destroy its state. This status-surface exception does not change the dialog
standard for normal app UI. Loading text is localized and uses `role="status"`.

Use global blocking only when the whole screen is unavailable. Action requests
use the button loader; table refreshes retain the existing local table indicator.
Background refetches and polling do not trigger the global overlay. Avoid two
indicators for the same operation. Skeletons suit progressive content; use real
determinate progress if available, without fabricated percentages. Failures must
release the loader and leave the existing error/retry UI available. No blanket
fetch/Axios interceptor is installed. The 200ms delay is a project choice, not a
WCAG requirement.

Primary references reviewed for this implementation:

- [Carbon loading guidelines](https://www.carbondesignsystem.com/building-blocks/core/components/loading/guidelines): scope, placement, overlays and avoiding redundant indicators.
- [Carbon inline loading accessibility](https://www.carbondesignsystem.com/building-blocks/core/components/inline-loading/accessibility): disabled dependent actions and accessible status text.
- [W3C WCAG status messages](https://www.w3.org/WAI/WCAG22/Understanding/status-messages.html): programmatically exposed waiting and result messages.
- [W3C reduced motion technique C39](https://www.w3.org/WAI/WCAG22/Techniques/css/C39): honoring user motion preferences.
- [WHATWG dialog element](https://html.spec.whatwg.org/multipage/interactive-elements.html#the-dialog-element): native modal top layer and inert background behavior.
- Version-matched Next.js `node_modules/next/dist/docs/01-app/03-api-reference/03-file-conventions/loading.md`: fallback boundaries and their layout limitations.

## Icon standard

All application-owned interface glyphs are rendered through
`src/components/Ui/UiIcon/UiIcon.tsx`. There are no separate React components per
icon. Assets use root-relative `/assets/icons/icon-<name>.svg` URLs, including
menu catalog icons supplied by data. The same component renders Back, Plus,
Minus, upload, save, trash, edit/delete, dropdown/play/navigation arrows and the
nine-dot menu. Existing CSS-drawn glyphs were extracted into SVG assets; their
buttons and event handlers are unchanged.

The default renderer is a CSS alpha mask with `background: currentColor`.
Context styles define size and color directly through the existing palette
variables in `src/styles/tokens.css`; do not add icon/button color alias variables.
There are no feature-local mask rules or icon color filters. Responsive Back
sizes remain 28px/24px through `moduleHeader.scss`. Forced-color mode preserves
the glyph against its inherited foreground color.

`preserveColors` uses the same component to render original artwork without a
mask: branded graphics, raster module illustrations and the existing green Done
asset. The palette currently has no green matching Done (`#11d211`); moving that
asset to a palette-colored mask requires approval for a matching green token.
No new palette color was introduced. Product/ingredient photos and other content
images remain `next/image`; PWA installation icons and favicons remain browser
metadata. Ant Design's built-in icons belong to the library rather than the
application asset system; application-provided icon slots use `UiIcon`.

Accessibility: icons adjacent to text and icons inside named controls are hidden
from assistive technology. Icon-only buttons/links keep their action name on the
control (`aria-label` or visually hidden text). An informative standalone icon
can receive `label`, which exposes one named image role. Original artwork inside
`UiIcon` has an empty alt to avoid duplicate announcements.

These accessibility rules follow
[W3C WAI decorative images](https://www.w3.org/WAI/tutorials/images/decorative/)
and [W3C WAI functional images](https://www.w3.org/WAI/tutorials/images/functional/).
The choice of CSS masking for recolorable glyphs is this project's implementation
decision, supported by the documented
[CSS mask-image behavior](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Properties/mask-image).
It is not a requirement imposed by W3C. Do not use CSS masks for multicolor
artwork, whose individual colors would be lost.

The project uses one routing standard:

```txt
/org
/org/[organizationSlug]
/org/[organizationSlug]/location/[locationSlug]
/org/[organizationSlug]/location/[locationSlug]/skills
/org/[organizationSlug]/location/[locationSlug]/skills/training
/org/[organizationSlug]/location/[locationSlug]/skills/knowledge
/org/[organizationSlug]/location/[locationSlug]/skills/knowledge/manage
/org/[organizationSlug]/location/[locationSlug]/training
/org/[organizationSlug]/location/[locationSlug]/orders
/org/[organizationSlug]/location/[locationSlug]/orders/public
/org/[organizationSlug]/location/[locationSlug]/orders/make
/org/[organizationSlug]/location/[locationSlug]/orders/prepare
/org/[organizationSlug]/location/[locationSlug]/orders/prepare/expo
/org/[organizationSlug]/location/[locationSlug]/kitchen
/org/[organizationSlug]/location/[locationSlug]/menu
/org/[organizationSlug]/location/[locationSlug]/recipes
/org/[organizationSlug]/location/[locationSlug]/inventory
/org/[organizationSlug]/location/[locationSlug]/employees
/org/[organizationSlug]/location/[locationSlug]/reports
/org/[organizationSlug]/location/[locationSlug]/schedule
```

Do not use query parameters for organization or location. URLs always use slugs, never Mongo ObjectIds.

## Domain Model

```txt
Organization
  -> Location
    -> Modules
  -> Users
  -> Workstations
  -> Shifts
```

Mongo documents should expose:

```txt
_id
slug
name
```

Route modules receive:

```txt
organizationSlug
locationSlug
```

The API shape should follow the same nested route convention:

```txt
/api/org/[organizationSlug]/location/[locationSlug]/training
```

The API resolves slugs to Mongo `_id` values internally before querying module data.

## Database

MongoDB is connected on the server through `src/lib/mongodb.ts`. The active
database is selected by `MONGODB_ENV`:

```txt
MONGODB_ENV=dev | demo | prod
MONGODB_URI_DEV=...
MONGODB_URI_DEMO=...
MONGODB_URI_PROD=...
```

`MONGODB_URI` is still supported as a local fallback for `dev`. Do not expose
database connection strings with `NEXT_PUBLIC_`.

Active Mongo models:

- `features/users/model/User.ts` stores application users.
- `features/organizations/model/Organization.ts` stores tenant organizations.
- `features/locations/model/Location.ts` stores organization locations.
- `features/menu/model/MenuItem.ts` stores menu items and their production routing defaults.
- `features/menu/model/MenuGroup.ts` stores menu item groups.
- `features/orders/model/Order.ts` stores guest orders and order item workflow snapshots.
- `features/recipes/model/Recipe.ts` stores recipe metadata, video URL, steps, ingredient quantities, and creator reference.
- `features/workstations/model/Workstation.ts` stores configurable production stations per location.
- `features/shifts/model/Shift.ts` stores location business-day shifts.
- `features/shifts/model/ShiftStationAssignment.ts` stores users assigned to stations for a shift.
- `features/auth/model/Session.ts` stores hashes of opaque session tokens and their expiry.
- `features/auth/model/LoginAttempt.ts` stores database-backed sign-in attempt windows.

User documents include `firstName`, `secondName`, `phone`, unique lowercase
`email`, hashed `password`, `jobTitle`, optional organization/department/manager references,
`groupIds[]`, `locationIds[]`, ranked `skills`, and `status`.

User creation is exposed through:

```txt
POST /api/users
```

Menu item creation is exposed through:

```txt
POST /api/menu-items
PATCH /api/menu-items/[menuItemId]
DELETE /api/menu-items/[menuItemId]
POST /api/menu-item-images
GET /api/menu-groups?organizationId=...&locationId=...
POST /api/menu-groups
```

Menu module routes:

```txt
/org/[organizationSlug]/location/[locationSlug]/menu
/org/[organizationSlug]/location/[locationSlug]/menu/create
/org/[organizationSlug]/location/[locationSlug]/menu/[menuItemId]/edit
```

The menu module resolves organization and location slugs to Mongo `_id`
references before reading or creating `MenuItem` documents. Menu items belong
to `MenuGroup` documents scoped by organization and location. Menu items should
link to recipes through optional `recipeId`; do not store recipe ingredients
directly on menu items. Menu items also expose optional `description`,
`imageUrl`, and `calories` for order-entry UI.

Menu items can be marked as modifiable with `isModifiable`. Until the recipe
and ingredients sprint is implemented, modification configuration stores
training ingredient codes only:

```txt
includedIngredientCodes[] = ingredients included by default and removable
addOnIngredientCodes[] = ingredients available as add-ons
```

Do not copy ingredient names/images into `MenuItem`; resolve them from the
training ingredient catalog in the UI.

During the test period, menu item photos are uploaded through
`POST /api/menu-item-images` and stored locally under
`public/assets/photo/menu/{organizationSlug}/{locationSlug}`. MongoDB stores only
the returned root-relative `imageUrl`, for example
`/assets/photo/menu/.../photo.png`. This is a temporary local filesystem
adapter; production file storage can replace the upload implementation later
without changing the `MenuItem.imageUrl` contract.

The recipes module reads and creates MongoDB recipes within the current
organization and location. Routes:

```txt
/org/[organizationSlug]/location/[locationSlug]/recipes
/org/[organizationSlug]/location/[locationSlug]/recipes/create
/org/[organizationSlug]/location/[locationSlug]/recipes/[recipeCode]
/org/[organizationSlug]/location/[locationSlug]/recipes/[recipeCode]/edit
POST /api/org/[organizationSlug]/location/[locationSlug]/recipes
PATCH /api/org/[organizationSlug]/location/[locationSlug]/recipes/[recipeCode]
DELETE /api/org/[organizationSlug]/location/[locationSlug]/recipes/[recipeCode]
```

Recipe detail URLs use portable recipe codes, never Mongo ObjectIds. New codes
are generated from the dish name with a random suffix. The API resolves slugs
server-side and assigns organization/location references itself. The list
supports immediate name search and one group filter; `q` and `group` preserve
the search when returning from a recipe. Recipes reuse the existing `MenuGroup`
catalog used by menu and orders in the current organization/location, loaded
through the shared `getMenuGroups` helper. The list's single-value dropdown
also receives each group's existing icon from that catalog and renders it in
the same neutral gray as order-entry group icons. Its arrow is a filled red
triangle; All remains the default option. The creation dropdown and list filters
include that catalog even before any recipes exist. Existing legacy recipe
group names also remain available as filters to keep old recipes discoverable.
Recipe creation checks the selected name against the scoped menu groups on the
server and returns 403 for unknown names, even if submitted directly to the
API; the menu group's canonical spelling is stored in `Recipe.groupName`.
Recipes do not create groups. Group administration is reserved for the
application owner or application-level administrator, not a location manager.
There is no trusted user session or privileged group-management screen/API yet,
so no role-based exception is currently enabled. A future group-management
flow must verify those application-level roles server-side. Existing menu groups
can be selected immediately without provisioning a separate recipe catalog.

On recipe module routes the shared Header replaces the brand logo/text with
the module name, organization / location subtitle and a circular back button matching order
entry. The list does not repeat that heading in its body. The back button goes back
one browser-history step, falling back to the parent workspace/list for direct
entry with no prior history. The recipe title and group stay in the page body.
Recipe and order-entry header titles, subtitles and back buttons use shared
SCSS mixins from `src/styles/moduleHeader.scss` to keep their typography and
responsive sizing identical: 28px/16px desktop and 20px/13px up to 640px.
Both use `ModuleHeaderSubtitle` to measure the complete organization/location
text. On mobile only, if it overflows the available width, the organization
prefix is hidden and only the location remains. ResizeObserver rechecks this
when text or available width changes; the full path remains in the tooltip.
Video playback uses a circular play icon over the top-right of the dish photo;
without a photo the same control sits at the top-right of a compact media row.
It remains disabled without a valid YouTube link.

Dish images use square (1:1) frames throughout the app, including recipe detail,
upload preview and menu-item detail dialogs, without landscape letterboxing.
Recipe detail on desktop (>900px) places the square photo on the left and
ingredients on the right in equal columns. The ingredient panel uses compact
rows sized for 12 typical ingredients beside a 448px photo at the 920px content
width. Long names wrap and additional rows remain visible without clipping.
Preparation spans both columns below. Smaller screens stack photo, ingredients
and preparation. At widths up to 1366px (including large tablets in landscape), the recipe detail photo is centered at
75% of the square frame's width and height on a white background; the frame
keeps its existing size. Step photos and video retain their own aspect ratios.

Edit and Delete actions appear in a compact full-width footer outside the
constrained recipe content, at the end of the page in normal document flow,
with the shared Footer's primary background, standard height and short button labels.
It is not fixed or sticky. Actions follow
their separate permissions. Delete uses the
shared confirmation modal. The edit
route reuses `RecipeCreatePage` with initial values and PATCH submission. Both
mutation endpoints verify permissions on the server before accessing data.
Delete is refused with 409 if a MenuItem references the recipe; image files
are not deleted. Data mutations filter by organization, location and recipe
code. `recipePermissions.ts` is the server authorization adapter. It grants
edit/delete capabilities only to a verified current Super admin session.
Client-provided flags and `jobTitle` do not grant permissions.

Views live under `src/views/RecipesPage`, persistence under
`src/features/recipes/lib/recipes.ts`, and shared validation/search/media
helpers under `recipeUtils.ts`. Ingredient codes come from the training
catalog; creation rejects unknown or duplicate codes. Ingredient units use a
shared dropdown/validation catalog (`recipeUnits.ts`): each (default), g, kg,
oz, lb, ml, l, tsp, tbsp, cup, fl oz, pt, qt, gal. Labels show abbreviations only,
without explanations or regional suffixes. Legacy `pcs` input
is normalized to `each`; missing units default to `each`. No automatic quantity
conversion is performed. Photo URLs are optional
HTTPS URLs or root-relative asset paths. New dish and step photos are uploaded
directly from the browser to a public Vercel Blob store via `@vercel/blob/client`.
`POST /api/org/[organizationSlug]/location/[locationSlug]/recipes/images`
issues a short-lived upload token after validating the organization/location
and a UUID filename under `recipes/{organizationSlug}/{locationSlug}/`.
The token limits uploads to JPEG, PNG, or WebP, up to 5 MiB, with unique suffixes
and no overwrites. Files bypass the Vercel Function request-body size limit.
The form previews the uploaded photo and blocks submission and step removal
while uploading. Removing a photo clears the form reference; it does not delete
the Blob object. Abandoned/replaced uploads are not automatically cleaned up yet.
MongoDB stores the resulting HTTPS URL, never the image bytes.

Setup: in Vercel Project > Storage, create/connect a **public** Blob store and
enable its read-write token environment variable. Set `BLOB_READ_WRITE_TOKEN`
for Production/Preview and in `.env.local` for local development, then redeploy
or restart the dev server. Never prefix this secret with `NEXT_PUBLIC_`.
In `next dev`, when the token is absent, the form uses multipart uploads to
the same endpoint and stores photos under
`public/assets/photo/recipes/{organizationSlug}/{locationSlug}/`.
This development-only adapter checks file signatures, type, size and tenant
scope. Local uploaded files are ignored by Git and are not transferred to
Vercel on deployment. With a token, development uses Blob as well.
In production without the token the server disables upload controls and shows
a form warning; recipes without photos can still be created. The API returns
503 if called directly without storage configuration. Production never writes
uploads to the filesystem. The upload
completion callback does not update the recipe and is not required for saving
the URL, so local development does not require a public callback tunnel.
The current app has no authentication; the upload-token callback must be wired
to manager authorization alongside recipe creation before exposing staff roles.
Videos accept YouTube watch, short, share, and embed links and play through the
shared `RECIPE_VIDEO` modal using a validated youtube-nocookie iframe URL.
Without a valid video URL, the video button is disabled. New UI text is in both
English and French dictionaries, using the app's existing default locale.

The recipe list places Add Recipe in the shared fixed Footer matching order entry:
96px high (72px up to 640px) plus the bottom safe inset, primary background,
top shadow and a 48px button capped at 720px. Footer reserves its own space
below the results so it does not cover them.

`RecipesPage.canManage` controls the Add button and its footer. The route passes
the verified Super admin capability; create/edit routes and mutation/upload
endpoints enforce the same permission. Menu creation/edit controls and routes
also require Super admin access. Employees can read recipes and menu data for
their assigned location but cannot manage either catalog.

Recipe documents:

```txt
Recipe
  organizationId
  locationIds[]
  code
  name
  groupName
  imageUrl?
  videoUrl
  steps[] = stepNumber, description, durationSeconds, imageUrl?
  ingredients[] = ingredientCode, quantity, unit
  createdByUserId
  createdAt
  updatedAt
```

Recipe ingredients reference the existing training ingredient codes. Unknown
codes in legacy documents are shown with an explicit fallback; new recipes
must reference known codes. Future import logic should skip unknown codes.

## Order Workflow

Order automation is modeled as a Front Desk assembler workflow with optional
Kitchen work:

```txt
Front Desk accepts order
  -> Front Desk assembles front_desk items
  -> Kitchen prepares kitchen/bar/expo items
  -> Kitchen hands ready items back to Front Desk
  -> Front Desk packs the order
  -> Guest receives the order
```

MongoDB is the source of truth. Ably should be used later as the realtime
transport after successful MongoDB writes, not as the owner of business state.

Production routing uses two layers:

```txt
productionArea = front_desk | kitchen | bar | expo
workstation = configurable station inside a production area
```

Examples:

```txt
Kitchen Station 1 - Patties
Kitchen Station 2 - Buns / Hot Dogs / Sides / Salads
Kitchen Station 3 - Burger Assembly
```

The number of active workstations and assigned user accounts can change by
shift. `Workstation` stores reusable station definitions, `Shift` stores the
business day, and `ShiftStationAssignment` stores who is working each station
for that shift.

`MenuItem.station` remains for backward compatibility with the current UI.
New workflow code should use `productionArea` and optional
`defaultWorkstationId`. If the UI only sends `station`, the server infers
`productionArea` from it.

`Order.items` stores snapshots of menu item name, price, station,
productionArea, workstation, quantity, and item status at order creation time.
Do not rely on the live `MenuItem` document for historical orders.

Order statuses:

```txt
submitted
accepted
in_progress
assembling
ready
ready_for_pickup
completed
cancelled
```

Order item statuses:

```txt
queued
claimed
preparing
ready
handed_off
packed
cancelled
```

For Ably, start with one channel per location:

```txt
orders:{organizationSlug}:{locationSlug}
```

Do not create one channel per order or per workstation for the MVP. The UI can
filter events by `productionArea` and `workstationId`.

Orders module routes:

```txt
/org/[organizationSlug]/location/[locationSlug]/orders
/org/[organizationSlug]/location/[locationSlug]/orders/public
/org/[organizationSlug]/location/[locationSlug]/orders/make
/org/[organizationSlug]/location/[locationSlug]/orders/prepare
/org/[organizationSlug]/location/[locationSlug]/orders/prepare/expo
```

`/orders` is the staff hub for order tools. `/orders/public` is reserved for a
future guest phone ordering entry point and stays disabled until customer-facing
ordering has its own security/session/payment rules. `/orders/make` is the
Front Desk order entry screen. `/orders/prepare` is the shared production board
for Front Desk assembly, Kitchen, Bar, and Expo.

`/orders/make` is a mobile-first client view. Its menu group bar scrolls
horizontally, while menu items scroll vertically inside the bordered work area.
Menu item detail uses `UiModalRoot`. Order navigation and cart review use the
shared `UiDrawerRoot` / `drawerStore` flow with right and bottom placements.
Module headers use `HeaderMenuButton` to open the shared `HEADER_MENU`
drawer. It contains language selection and Sign Out; owner dashboard and
organization management headers use the same button. Language selection changes
the `lang` query parameter while preserving the current route, other parameters
and hash. Order workspaces keep their existing navigation drawer through the
same menu button's callback. Menu drawer surfaces
(`HEADER_MENU` and `ORDER_NAV`) share the translucent gradient and 24px backdrop
blur used by mobile Make Order groups; the cart drawer retains its own surface.
Menu panels have no bright border. Their sliding wrapper keeps opacity at 1
during enter/leave so the panel's backdrop blur can sample the page throughout
the slide instead of appearing only after the ancestor opacity animation ends.

Development seed data is exposed through:

```txt
POST /api/dev/seed
```

The seed endpoint upserts Grouse Mountain Resort and its initial locations.

Development menu transfer is exposed through:

```txt
GET /api/dev/menu-transfer
GET /api/dev/menu-transfer?action=export&organizationId=...&locationId=...
POST /api/dev/menu-transfer
```

The menu transfer endpoint is dev tooling for moving restaurant menu groups and
menu items between `dev`, `demo`, and `prod` databases. Export returns JSON with
`schemaVersion`, source organization/location metadata, groups, and menuItems.
Import targets the selected organization/location and upserts groups by name and
menu items by `code` within that location. Transfer JSON uses portable
`recipeCode`, not Mongo ObjectIds. During import, `recipeCode` is resolved to the
target database `Recipe`; if the recipe does not exist yet, the menu item is
imported without `recipeId`.

## Email service and development testing

Server SMTP delivery is implemented in `src/lib/email/sendEmail.ts` with
Nodemailer. `emailConfig.ts` validates server-only settings: `SMTP_HOST`,
`SMTP_PORT` (465 for implicit TLS, 587 for STARTTLS), `SMTP_USER`,
`SMTP_PASSWORD`, and `MAIL_FROM_NAME`. For Gmail use a dedicated service
account with two-step verification and an app password, never the ordinary
account password. Do not commit credentials or prefix them with `NEXT_PUBLIC_`.
An app password disclosed in chat or screenshots must be revoked and replaced.

The sender is fixed by server configuration. The shared service accepts a
recipient, subject and plain text, awaits SMTP acceptance, and returns a message
ID. It has bounded SMTP timeouts, no connection pooling, no automatic retries,
and disables Nodemailer's filesystem and URL content access. SMTP acceptance
does not prove inbox delivery; verify the recipient inbox, spam and bounces.

`/dev` includes `DevEmailPanel`: recipient email, message and Submit, plus an
email test key field outside development. Labels are in both dictionaries.
The server reads configuration per request using Next.js `connection()`.
`POST /api/dev/email` uses the Node.js runtime and sends a fixed test subject.
It requires all of:

- `EMAIL_TEST_ENABLED=true` (otherwise the panel is hidden and the API is 404).
- `EMAIL_TEST_RECIPIENTS`: a comma-separated, nonempty list of allowed emails.
- Outside `next dev`, `EMAIL_TEST_KEY` with at least 32 characters; enter this
  secret into the form. It is never rendered in HTML or stored by the app in
  browser storage. Its request header is compared server-side.
- A same-origin JSON request with one valid recipient and 1–10,000 characters
  of plain text. Request bodies are capped at 64 KiB.

The test endpoint allows one send attempt per 30 seconds per process. This is
not a distributed quota across serverless instances. Remote testing also needs
the secret and recipient allowlist; preferably use deployment access protection.
Disable this diagnostic tool after testing with `EMAIL_TEST_ENABLED=false`.
All dev pages and endpoints additionally require a verified Super admin session.
The email-specific key does not authorize other dev tools.

Local setup: add the SMTP settings and email test flag/allowlist to `.env.local`,
restart `npm run dev`, open `/dev`, send to an allowed address and confirm
delivery manually. The test subject is `Grouse Mountain Resort — Email test`.
For Vercel, set server secrets separately in the intended Preview/Production
environment, set a random test key, and redeploy. Test delivery from the deployed
function as well as localhost. No credentials are supplied by the client.
For a larger production rollout, reassess an HTTP transactional-email provider;
Gmail quotas and SMTP reliability are not delivery guarantees.

Tests mock SMTP (no real messages): config validation, safe transport options,
recipient normalization, access restrictions, bounded input, cooldown, SMTP
rejection and sanitized error responses. `vitest.config.ts` resolves `@/` to
`src/` for route tests. No real SMTP delivery occurs during unit tests.

## First owner invitation

Before an owner exists, `/owner` bootstraps the first application owner in the
currently configured MongoDB database. It contains an access key, recipient email, first and last
name, a Job title dropdown (Owner only) and a permissions dropdown (Super admin only).
`jobTitle` is descriptive text; `accessLevel` stores permissions separately.
There is no employee `role` field and no Position entity.
`?lang=fr` selects French; English is the default. Both dictionaries include
form, validation, status and invitation email text.

`POST /api/owner/invitation` requires `EMAIL_TEST_KEY` in the
`x-email-test-key` header in **all** environments, including development. The
key must have at least 32 characters and is compared using the existing
constant-time email-key helper. It is never rendered into HTML or persisted in
browser storage. `EMAIL_TEST_ENABLED` and `EMAIL_TEST_RECIPIENTS` apply only to
the diagnostic email endpoint, not to owner invitations. Possession of this
shared key now allows first-owner creation: treat it as a bootstrap secret.

The endpoint requires same-origin JSON, at most 8 KiB. The browser Origin must
match the request Host (falling back to the request URL), with HTTPS except
for loopback hosts during development. The validated origin becomes the email
link origin, so open `/owner` on the deployment where the account will be used.
No extra environment variables or new dependencies are required.

The server assigns `jobTitle: owner` and `accessLevel: super_admin`, independently
of the dropdown values; unknown request fields are rejected. Owner accounts
are global, without organization or location references. These are stored
attributes for the server session/authorization layer. `jobTitle` is
never used to decide permissions.

The `User` model has a unique partial `bootstrapOwnerKey` index. The service
awaits index initialization before writing. Only one bootstrap owner can exist
per database; a pending owner can be reinvited only at the original email after
a database-enforced 60-second cooldown. Concurrent creation/resend conflicts
are rejected by the unique owner and email indexes. An existing ordinary user
with the same email is never silently promoted. Once active, the owner cannot
be recreated, reinvited or demoted through this endpoint.

Before activation, pending invited accounts may have no password. Other users
still require one. Each invitation uses 32 cryptographically random
bytes; only its SHA-256 hash, expiry and send timestamp are stored. The link
expires in 48 hours and resending replaces the hash, invalidating the old link.
SMTP failure leaves the pending invitation intact because acceptance can be
ambiguous; retry on the same email after the cooldown. Errors expose no raw
SMTP/Mongo details. Delivery still needs manual inbox verification.

The email opens `/accept-invitation?lang=en#<token>`. A URL fragment keeps the
token out of HTTP page URLs and Referer headers. The client removes it from
browser history on mount and keeps it in memory; reopen the email link after
a reload. Both pages disable indexing and set a no-referrer policy.
`POST /api/auth/invitation/preview` returns only email, names, Job title and access
level for a valid pending invitation; reading it does not consume the token.
`POST /api/auth/invitation/accept` accepts only the token, password and
confirmation. Account details are disabled, read-only fields in the form and
cannot receive focus or be edited. Only password and confirmation are editable;
the activation request contains no profile or authority fields, and the server
rejects such extra fields. Passwords must match and
contain at least 12 characters, up to bcrypt's 72-byte UTF-8 limit. After bcrypt
hashing (cost 12), one atomic update checks token, pending state and expiry,
sets the password and active status, and removes the invitation fields. A
replayed, replaced or concurrently consumed token cannot activate the account.
After activation, the server creates a session and the browser replaces the
invitation page with `/dashboard`. Super admins are then redirected to `/owner`;
employees see their assigned organization and locations. Existing activated
accounts sign in through `/login`; do not recreate or reinvite the owner.

Tests mock SMTP/Mongo operations and cover input restrictions, secret/origin
checks, bounded JSON, schema/index constraints, safe errors, cooldown conflicts,
token rotation, profile DTOs, password hashing and the final atomic activation
filter. They do not substitute for a deployed MongoDB/SMTP end-to-end test.

## Owner dashboard and sessions

An authenticated Super admin sees `/owner` as the management dashboard. Without
a session, `/owner` redirects to `/login` once a bootstrap owner exists. The
dashboard lists organizations in Name, Employees, Departments, Locations and
Actions column order, with no organization count beside its heading. Inactive
organizations use muted row text instead of a status column; their management
actions remain available. Location counts use the existing visible-location
directory. Each row has circular icon controls for Manage (using
`/assets/icons/icon-manage-org.svg`, linking to
`/owner/organizations/[organizationSlug]`), Organization settings (the gear,
linking to `/owner/organizations/[organizationSlug]/settings`), Edit and Delete.
Both links preserve the locale. The settings route uses the existing super-admin
access check and validates the organization slug. `OrganizationSettings` renders
the organization name and placeholder sections for POS connection, module settings
and access settings; integrations and configuration controls are not implemented yet.
Edit opens the same
shared organization modal as Create, with an Edit Organization title and the
current name and logo prefilled; organization editing is available in the overview.
It saves through the existing PATCH endpoint. Organization Delete opens shared
`DELETE_ORGANIZATION`, offering Make Inactive (selected by default) or Delete
Permanently. Permanent deletion requires a user-entered key, sent only to the
server in `x-email-test-key` and checked against `EMAIL_TEST_KEY` through the
existing constant-time helper in all environments. The server key is never
sent to the client. Existing linked-record deletion checks remain in place.
Employee and
structure forms are not rendered on `/owner`. The table footer's plus button
opens `CREATE_ORGANIZATION` through `modalStore`/`UiModalRoot`, with a localized
Create Organization title, organization-name input and square `UiPhotoUpload`
logo picker with preview. The shared Cancel/Save footer submits the form without
closing on validation or server errors; it disables actions during the request.
The overview reuses the organization-management header, sidebar and workspace
layout. Its sidebar contains Organizations and Catalogs, using existing Horecan
illustrations. Sidebar selection uses a transparent background with a 2px
`--color_primary-300` border and matching bold text (weight 700). Inactive entries
use `--color_neutral-900` text. All artwork stays in its original colors. These
states also apply to the organization-management sidebar.
Both states reserve the same border space to keep selection from shifting rows.
Organizations uses `/assets/icons/horecan/icon-horecan-organizations.png`
(the supplied Warmly Lit Restaurant Facade artwork). Catalogs uses
`/assets/icons/horecan/icon-horecan-catalogs.png` (the supplied Burgundy Culinary
Catalog with Gold Embossing artwork). Organizations is selected initially; Catalogs shows seven
compact responsive tiles for organization types, location types, departments, job titles,
roles, ingredients and modules. Cards follow the location module menu format: horizontal
burgundy links with a 72px white icon circle on the left and a 24px title plus
localized description on the right. The grid fits as many 280px columns as space
allows, up to 1120px wide, with 18px gaps. Cards have 24px padding, a 120px minimum
height and the same shadow as the module menu. Each entire card is a link;
there is no separate Open button. Each link preserves the locale and opens
`/owner/catalogs/[catalogSlug]`, using the existing owner super-admin access check.
Organization types, location types and departments have editable catalog tables;
job titles, roles and ingredients retain empty Name table placeholders. The back link returns to `/owner?section=catalogs&lang=...`.
Catalog definitions live in `features/owner/model/ownerCatalogs.ts`.
The Modules catalog tile uses `/assets/icons/icon-centralized.svg`, normalized
from the supplied `icons8-centralized.svg` artwork and rendered through `UiIcon`.
`/owner/catalogs/modules` shows the nine existing location modules as a responsive
reference list with icons, titles and descriptions in English and French through
`OwnerModulesCatalog`. It reuses the shared `UiModuleCard` and `UiModuleGrid`.
The module cards have no location-specific navigation or editing actions.
The centered `UiSwitcher` above the cards selects Locations (default) or
Departments. All nine existing modules belong to the location category.
The department category currently shows a localized empty state until its
module definitions are supplied. Switching categories preserves the centered grid.
The Schedule module replaces Settings in both this catalog and the location
module menu, with the supplied schedule artwork normalized to
`/assets/icons/icon-schedule.svg`. Its location route is `/schedule`.
The supplied catalog SVGs use `UiIcon` with the same burgundy palette token as
the Lupin's module menu, `--color_primary-400`:
`icon-organization.svg`, `icon-location.svg`, `icon-department.svg`,
`icon-job-title.svg`, `icon-user-role.svg` and `icon-ingredients.svg` under
`public/assets/icons`. Imported filenames are normalized to the shared `icon-` convention.
The organization table retains its burgundy header and footer, white header
labels, column dividers, rounded corners, shadow and circular row actions.
On smaller screens the owner sidebar remains available above the workspace.
The management page handles the selected organization, its departments, groups,
locations and employees, using the existing structure and `/api/owner/users` mutation routes.
Organization Edit/Delete controls are available only in the overview.
`/api/owner/dashboard` retains the existing safe directory DTO contract. The
management page refreshes through `GET /api/org/[organizationSlug]/management`,
which returns only that organization and its associated records. Forms are
inline except organization creation/editing; user deletion uses shared `CONFIRM_ACTION`
through `modalStore`/`UiModalRoot`. Both languages include all new text.

`POST /api/owner/organizations` also accepts multipart `name` and an optional
`logo` file. Creation generates an ASCII slug with a random suffix and uses
active status; the existing JSON payload remains supported. Logos are stored in
the Organization model's optional `logoUrl` field. JPEG, PNG and WebP uploads
are limited to 5 MiB and checked by content signature. Configured Vercel Blob
stores logos persistently; development without a Blob token uses
`public/assets/photo/organizations/<slug>/`. Production without photo storage
returns a localized error for logo uploads; creating without a logo still works.
Shared modal options `confirmForm`, `confirmDisabled` and `cancelDisabled` support
the native form submission and pending state without changing other dialogs.
The organization directory DTO includes `logoUrl` for the edit preview.
`PATCH /api/owner/organizations/[id]` also accepts multipart name and an optional
replacement logo. It updates only those details, retaining the stored slug,
status and existing logo when no replacement is selected. Existing JSON PATCH
requests remain supported.
The management page does not expose organization editing or deletion.
Deactivation sends only `{status: "inactive"}` to PATCH and updates no other
fields or related records. User-deletion dialogs remain `CONFIRM_ACTION`.

Organizations can be created without locations (`defaultLocationSlug` defaults
to an empty string). Existing slugs are immutable to preserve workspace URLs
and image paths. Empty organizations may be physically deleted; any linked
users, locations or operational documents cause 409 instead of cascading data
loss. Inactive organizations are excluded from workspace navigation.

User creation accepts email, names, a free-text `jobTitle`, `accessLevel`
(Super admin or Employee), organization and available locations. Super admins
are global and have no tenant scope; employees require one active organization
and may only be assigned locations belonging to that organization. New users
are pending and get invitations through the shared SMTP service, without the
diagnostic recipient allowlist. The sender never sets a user's password.
`POST /api/owner/users/[id]/invitation` resends pending invitations with the
same 48-hour expiry and 60-second database cooldown. SMTP failure after creation
returns `created: true, invitationSent: false` so the UI offers a retry without
duplicating the account. Email changes on pending accounts invalidate the old
invitation and require a new send.

Pending accounts cannot be activated through profile edits. Edits use the
record's `updatedAt` and previous status to reject concurrent changes. The
bootstrap owner cannot be deleted, disabled or demoted, and an admin cannot
delete or remove their own access. User deletion is logical (`deletedAt` and
`status: fired`) to preserve references in orders, recipes and shifts. Deleted
accounts are hidden from directories, cannot sign in and lose pending links.
The email remains reserved. Other user edits advance `authVersion` and revoke
sessions; self profile edits keep the current session.

`POST /api/auth/login` validates same-origin bounded JSON and compares bcrypt
hashes for active accounts. Unknown emails use a dummy bcrypt comparison and
receive the same error as incorrect passwords. MongoDB limits an email to five
attempts per 15-minute bucket, shared across application instances. Login and
invitation activation set an opaque 32-byte random token in an HttpOnly,
SameSite=Lax, path=/ cookie, Secure outside development, valid for seven days.
Only its SHA-256 hash is stored in `Session`; a TTL index cleans up old records,
and every request checks expiry explicitly. Sessions load current user status,
permissions, tenant grants and `authVersion` from MongoDB. Logout deletes the
session record and cookie. Passwords and auth tokens never enter browser storage
or directory responses. No new secrets or external dependencies are required.

Owner management APIs and legacy `/api/users` require Super admin sessions.
`/dev` and its APIs are protected in all environments. Menu/recipe mutations
and uploads require Super admin access; recipe Blob completion callbacks retain
the SDK's signature verification instead of requiring a browser session. Order
APIs resolve active organization/location slugs and check both employee grants.
Menu-group reads perform the equivalent check for internal Mongo IDs. Mutations
also require the browser's same origin. The authenticated principal is always
loaded on the server, never inferred from a submitted job title or tenant field.

`features/tenancy/lib/tenancyServer.ts` supplies database-backed, authenticated
organization/location navigation, filtering employees to their granted scope.
App routes and recipe page loaders use it, preserving `/org/[organizationSlug]/
location/[locationSlug]`. `tenancyData.ts` and the pure `tenancy.ts` helpers now
remain as fixtures/reference data for existing unit tests, not route lookups.

Focused tests cover session expiry/rotation/revocation, cookie settings, login
validation/rate limits, permission gates on old and new endpoints, tenant
membership, owner protection, invitation activation, safe directory DTOs and
deletion constraints. Tests mock MongoDB and SMTP; deployed database and inbox
verification remains manual. Build and lint are run only on explicit request.

## Organization management workspace

### Organization types catalog

`/owner/catalogs/organization-types` reads the shared MongoDB `OrganizationType`
catalog with `name` and optional `description`. Creation, editing and deletion
use `ORGANIZATION_TYPE` in the shared modal registry and the existing super-admin
authorization through `/api/owner/organization-types` (GET/POST) and
`/api/owner/organization-types/[id]` (PATCH/DELETE). Writes use the existing
same-origin checks. The remaining catalogs, except location types, departments and job titles below, remain placeholders.

Types expose stable string `id` values in DTOs. Organization documents now have
an optional `organizationTypeId` ObjectId reference, defaulting to null. Renaming
a type preserves its ID. Deletion checks references across all organizations,
including inactive ones. No existing organizations are assigned or migrated.
Organization creation/editing selectors and module selection rules are future
integration work; they should use this reference rather than copy the type name.
When assignment is implemented, validate the reference and coordinate assignment
with deletion to prevent concurrent dangling references.

`OrganizationManagement` uses a left sidebar in fixed entity order: Users,
Departments, Locations, Groups, Metrics and Reports. Only the selected workspace
is mounted. Users retain the existing editor/table; departments retain employee
hierarchies; groups and locations have their own list and creation form. Metrics
and Reports currently show an explicit unavailable state, without invented data.
The organization name appears in the shared module header; the repeated body
heading, organization Edit/Delete actions and Structure heading were removed.

The page targets viewports from 1024 CSS pixels, including iPad Pro landscape.
Below that width CSS hides the management layout and displays a localized device
message. The layout uses a 280-320px sidebar, flexible workspace and 1920px maximum
width; wide tables scroll within their workspace. Sidebar artwork uses square
40-80px frames sized continuously against viewport height so all six entries fit
typical laptop windows. Row height follows the artwork plus 24px vertical padding.
At widths of 1024-1439px the sidebar uses 280px and artwork is capped at 64px;
larger windows retain the 320px panel and artwork up to 80px.
The panel stretches with the page,
with matching 32px gaps below the header and above the page bottom (plus the
bottom safe inset), a viewport minimum height and additional height for long content.

`availableSections` is a typed component input for server-resolved UI capabilities,
separate from the actor's identity. Current callers are owner/super-admin routes
and default to all six sections. Existing `canManageStructure` still controls
structure writes; it does not hide the entity lists from super admins. Sidebar
visibility is not API authorization. No new administrative grants are inferred
from job title, hierarchy, group or location membership.

Future organization, department, group and location administrators should reuse
this shell: the server must resolve explicit administrative grants, provide the
allowed sections and load only records within that grant's organization and
entity scope. Each read/write endpoint must enforce the same scope independently.
The current session/model only defines `super_admin` and `employee`; provisioning
and server authorization for delegated administrators are not implemented by this
layout change. Existing route and mutation authorization is preserved.

## Departments and employee hierarchy

The `/owner` dashboard lists organization summaries. Manage opens the separate
`/owner/organizations/[organizationSlug]` page. That page lets the verified
bootstrap owner create departments, employee groups and locations, and add
employees at a department root or under another employee. Its organization
context is fixed by the URL, without a cross-organization selector. Server page
props and refresh responses contain only the selected organization?s directory;
unknown slugs return 404. Employee counts include non-deleted employee accounts
(including pending invitations) and exclude global administrators and owner.
Department counts are scoped to the same organization. Both counts are zero
for an empty organization. Inactive organizations remain in the owner list and
can be opened for organization editing, including reactivation.
The expandable employee table uses `managerId` for direct reporting; indirect
reporting follows that chain. Groups are tags, not nodes in the hierarchy.
Owner remains a global account outside the organization tree.

`Department` stores `organizationId`, `name`, timestamps and an internal
`hierarchyVersion`. `EmployeeGroup` stores `organizationId`, `name` and timestamps.
`User` stores `jobTitle`, `organizationId`, `departmentId`, optional `managerId`,
`groupIds[]` and `locationIds[]`. Both membership arrays may be empty. Groups and
locations belong to the organization, not a department. Neither reporting nor
group membership grants administrative permissions. Existing explicit location
access checks are preserved; session `locations` is an internal projection of
`locationIds` for the existing tenancy adapters.

`POST /api/org/[organizationSlug]/structure` creates a department, group or
location (`kind` discriminates strict request schemas). The server resolves the
organization slug and requires an active verified `bootstrapOwnerKey: owner`;
`super_admin` alone is insufficient for this module. Future dev-admin and HR
permissions are not implemented. Creation uses the existing Location model;
its organization/slug pair has a unique index. Workspace routing remains
`/org/[organizationSlug]/location/[locationSlug]`.

The existing owner user endpoints create pending employees and send the existing
password-only invitation. A new managed employee requires a department. The
server validates its organization from the department and checks managers,
groups and locations within that scope. Managers must be employees in the same
department. Self-reporting and indirect cycles are rejected. Reassignment is
supported, but a manager with subordinates must have those subordinates
reassigned before moving department, becoming global, being dismissed or being
deleted. No cascade modifies subordinate accounts or grants.

Employee writes involving departments use MongoDB transactions and increment the
participating departments' `hierarchyVersion` in sorted ID order. This serializes
concurrent hierarchy changes; it requires a replica set or Atlas. External SMTP
runs only after employee creation commits. Tests mock database transactions and
SMTP; they do not certify a deployed MongoDB/SMTP environment.

New requests, DTOs and writes use only `jobTitle` and `locationIds`. A read adapter
supports the old stored `role` and `locations` fields; explicit new values take
precedence, including an empty location array. Editing an old account writes the
canonical fields. No bulk migration or production data change is run by this
feature. Old employees without a department remain in the existing user list
and can be assigned to a department in the editor. There is no Position entity.
Department/group deletion and future delegated administration are not included.

## PWA

The app exposes install metadata through `src/app/manifest.ts` and iPad/iOS
standalone metadata through `src/app/layout.tsx`. PWA icons live under
`public/assets/icons/pwa` and use the Grouse Mountain white logo on the primary
red background. The app is configured for `display: standalone` and portrait
orientation so installed Android PWAs open vertically. iPad users can install
it from the browser share menu, with
Safari "Add to Home Screen" as the most reliable path.

No service worker cache strategy is enabled yet. Add one only after defining
how dynamic order, menu, MongoDB, and future Ably traffic should be cached or
explicitly excluded from caching.

## Seeded Organization

The first seeded organization is `Grouse Mountain Resort`:

```txt
organization.slug = "grouse-mountain"
```

Locations:

- `rusty-rail`: Rusty Rail
- `altitudes-bistro`: Altitudes Bistro
- `the-observatory`: The Observatory
- `lupins`: Lupin's Cafe

Example URLs:

```txt
/org/grouse-mountain
/org/grouse-mountain/location/rusty-rail
/org/grouse-mountain/location/lupins/training
```

## Source Layout

```txt
src/
  app/
    org/
      page.tsx
      [organizationSlug]/
        page.tsx
        location/
          [locationSlug]/
            layout.tsx
            page.tsx
            training/page.tsx
            orders/page.tsx
            orders/public/page.tsx
            orders/make/page.tsx
            orders/prepare/page.tsx
            kitchen/page.tsx
            menu/page.tsx
            recipes/page.tsx
            inventory/page.tsx
            employees/page.tsx
            reports/page.tsx
            schedule/page.tsx
    layout.tsx
    page.tsx
    providers.tsx
    globals.css
  views/
    HomePage/
    TrainingPage/
  features/
    tenancy/
      lib/
      model/
    training/
      lib/
      model/
```

## App Router Rules

Routes live under `src/app`.

Route files stay thin:

- Read `params` with `await params`.
- Validate organization and location slugs.
- Delegate UI and business logic to `src/views` or `src/features`.

`src/app/org/[organizationSlug]/location/[locationSlug]/layout.tsx` loads and validates organization/location once for the location workspace and renders the module navigation.

Important Next.js 16 convention in this project: before changing route APIs, read the version-matched docs in `node_modules/next/dist/docs/`.

## Module headers

Every location module and submodule uses `components/layout/Header/ModuleHeader`:
a circular back control and module/submodule title at the left, the organization /
location subtitle below it, and the shared nine-dot `HeaderMenuButton` at the right.
`Header` selects the correct title for all module routes, including Orders and
Training inside Skills. The Orders landing page no longer repeats its module
heading in the body or shows an EN/FR toggle in place of the menu button.

Make Order, Prepare Order and production station pages render the same component
inside their viewport grids; the layout Header omits its own copy on those routes.
Their context menu callbacks are preserved. Station titles identify the current
station; the subtitle contains organization and location. Feature styles own only
the header's grid placement and outer margins. Shared styles own the 96px desktop /
72px mobile height, safe-area padding, colors, title/subtitle typography, back and
menu sizing. `ModuleHeaderSubtitle` keeps the existing mobile overflow behavior.

## Module settings

The owner module catalog uses the shared `UiModuleCard.settingsAction` in each
tile's top-right corner. Its `UiIcon` uses `/assets/icons/icon-dots.svg`, normalized
from the supplied dots SVG. The action is a sibling of the tile link, so opening
settings never navigates into the module. The reusable pattern is recorded in
`AGENTS.md`: use the same `modalStore` / `UiModalRoot` form shell as catalog add
actions, including localized Cancel/Save, `confirmForm`, validation, request
errors and `confirmLoading` with a synchronous duplicate-submit guard.

`MODULE_SETTINGS` renders `features/module-settings/components/ModuleSettingsModal`
inside the shared 520px catalog dialog. Long settings forms scroll in the body
while the shared header/footer remain visible. It edits the module name and
description, existing submodule names/descriptions, and allowed location types
and department types. Department choices come from the global DepartmentCatalog
reference catalog; location choices come from LocationType. Select all or specific
catalog entries; no selection with All off means no configured types.

`ModuleSettings` stores one MongoDB document per stable module slug. EN/FR text
overrides are stored separately, with dictionary defaults for an unedited locale;
availability is shared across locales. Built-in submodule identities/routes are
fixed. `PATCH /api/owner/modules/[slug]` follows existing owner authorization,
same-origin validation and sanitized errors, with a bounded 64 KiB JSON reader
for the multi-description form. It validates catalog references before saving.
The server catalog page loads settings and choice catalogs; saved values update
the current tile and remain after reload. Modules configured for departments
also appear in the catalog's Departments category. These are reference settings;
tenant navigation, route access and operational module behavior are unchanged.

## Module cards

`components/Ui/UiModuleCard` owns the standard horizontal module tile and grid,
extracted from the Lupin's location menu. `UiModuleCard` and `UiModuleGrid` are
used by the location menu, owner catalog overview and owner module reference
list. All three use the same responsive sizing: up to 1120px centered grid,
280px minimum columns (shrinking on narrower screens), 18px gaps, equal-height
rows, 120px minimum tile height and 24px padding. Icons are 48px inside 72px
white circles, with 24px/700 titles and 15px descriptions. Colors, radius,
shadow and link interaction also come from the single shared stylesheet.
Cards accept an optional `href` and heading level; reference-only tiles have
the same appearance without introducing navigation. Feature styles position
the module-category switcher and empty state, without overriding tile geometry.

## Submodule cards

All submodule selection cards use `UiSubmoduleCard` and `UiSubmoduleGrid` from
`components/Ui/UiSubmoduleCard`. Extracted from Orders, they provide the shared
white illustration area, burgundy title/description body, bottom `UiButton`,
optional status badge and unavailable state. Callers supply localized text,
root-relative `iconSrc`, action label, destination and availability. Original
illustrations render through `UiIcon preserveColors`. The shared responsive grid
centers the cards and keeps action buttons aligned when descriptions vary.
Orders and Skills use this component; order destinations and availability stay
the same. Main module tiles in the location menu and owner catalog keep their
existing horizontal layout.

## Skills module

Skills replaces Training as the location module entry in the home menu, owner
module catalog and order navigation. `/skills` renders `features/skills/components/SkillsPage`
with three submodules: Training (assembling dishes from ingredients), Knowledge
(instructional videos and questions) and Practice (supervisor requests for
hands-on experience with a menu item or task, such as closing the restaurant,
and accumulating practical hours). All descriptions are localized in EN/FR.

Training links to `/skills/training` and reuses the existing `TrainingPage`.
The existing `/training` route remains available. Knowledge links to
`/skills/knowledge`. `features/knowledge` stores YouTube video assignments in
MongoDB `KnowledgeAssignment` documents scoped to organization and location.
Skills and Knowledge show a fixed shared Footer with a localized Manage link
when the user has eligible direct reports or existing assignments they created.
Super administrators always see Manage, including when both lists are empty.
Within Knowledge they can select any active employee assigned to the current
location and view assignments created by all managers in that location.
Organization/location scoping and recipe-video validation still apply;
ordinary managers continue to use their direct-report scope.
`/skills/knowledge/manage` owns the assignment form and manager status list;
the Knowledge landing page displays only the user's own assigned videos.
Direct managers select an active direct report in the current location, optionally
filtering that list by organization department, and choose a recipe video.
Departments do not own location references: this filter does not grant access
to employees without a location assignment. The server loads recipe choices
from the current organization/location and accepts only valid YouTube videos.
Assignments submit employee ID and recipe code; the server resolves the stored
recipe name/video URL, saving them as a snapshot with the recipe code.
Existing assignments with a manually supplied video remain readable.
Employees see their assigned videos, open
the existing shared video modal (with a YouTube link as fallback), and mark
each video Done at the bottom of its card. Completion is self-reported and
retains its first timestamp. Managers see completion status on assignments
they created; the current page reflects updates after reload. POST/PATCH at
`/api/org/[organizationSlug]/location/[locationSlug]/skills/knowledge` reuse
the location access, same-origin and bounded JSON helpers. Assignment checks
the recipient's direct manager; completion is scoped to the signed-in recipient.
Labels are localized in EN/FR and styles use the existing palette tokens.
Practice remains an unavailable card with Coming soon/Disabled labels. Questions,
practice requests, approvals and hour tracking are not implemented.
The shared Header uses the standard module
title, organization/location subtitle and back control on Skills routes.
The supplied illustrations in `public/assets/icons/horecan` use normalized names:
`icon-horecan-training.png` (canvas apron), `icon-horecan-knowledge.png` (chef's hat)
and `icon-horecan-practice.png` (tool belt). Their original colors are preserved.

## Features

Business logic belongs under `src/features`.

Preferred feature structure:

```txt
features/
  tenancy/
    model/
    api/
    lib/
  training/
    model/
    api/
    lib/
    components/
  orders/
  kitchen/
  menu/
  recipes/
  inventory/
  employees/
  reports/
  schedule/
```

Current active features:

- `features/tenancy/model/tenancyData.ts` stores organization/location reference fixtures.
- `features/tenancy/lib/tenancy.ts` contains pure fixture lookup helpers for existing tests.
- `features/tenancy/lib/tenancyServer.ts` supplies authenticated MongoDB-backed route lookups.
- `features/training/model/trainingData.ts` stores ingredient and recipe data.
- `features/training/lib/trainingRecipe.ts` stores training business helpers.

The ingredient catalog is static shared application data, not a MongoDB collection.
Recipes and menu modifiers resolve ingredient names and photos by its stable codes.
It includes the 27 requested Lupin's ingredients checked against
`ai/LupinsMenuBoard_November 2026.pdf`. Names preserve the supplied English menu
terminology. The menu says only "shredded cheese" / "cheddar" and "rice";
it does not independently confirm the more specific "Shredded Cheddar Cheese"
or "Cooked Rice" labels. These retain the requested catalog names.
New ingredient photos use product filenames under `/assets/ingredients/`.
The supplied plain white tofu photo is `Tofu.png` (`ING_TOFU`), separate from
`ING_CRISPY_TERIYAKI_TOFU`. Crispy Chicken Tenders and Sour Cream use the supplied
`CrispyChickenTenders.png` and `SourCream.png` photos. Crispy Teriyaki Chicken,
Crispy Teriyaki Tofu and Brioche Bun have no supplied photos and
use the neutral `IngredientPlaceholder.svg` until matching photos are available.
The existing Rusty Rail training recipes and slide selection remain independent
of these catalog additions.

## Views

UI icons under `public/assets/icons` use lowercase kebab-case filenames with
the `icon-` prefix, including imported SVGs and the `icon-grouse-logo.svg` logo.
Horecan illustrations retain the `icon-horecan-` prefix. PWA icons retain their
size-based `horecan-pwa-{size}.png` filenames. References use root-relative URLs.

The `/org` organization picker delegates to `src/views/OrganizationsPage`.
Organizations appear as responsive rectangular link tiles with their name;
Grouse Mountain uses the supplied Grouse SVG logo under `public/assets/icons`.
Each tile opens `/org/{organizationSlug}`.

Shared `UiPhotoUpload` lives under `src/components/Ui/UiPhotoUpload`. It renders
a responsive square file picker with a dashed border, neutral background and
the existing `/assets/icons/icon-add-image.svg` icon. Consumers supply localized
labels and receive the selected File; validation and upload storage stay in
the feature. Recipe photo fields use it for their empty state and reuse the
existing English/French recipe labels, loading state and upload handlers.

Business page containers live in `src/views`.

Do not put business page containers in `src/pages`; Next.js treats `src/pages` as Pages Router.

## Verification

Common commands:

```bash
npm run dev
npm run build
npm run lint
npm test
```

Project rule:

- Do not run `npm run lint` or `npm run build` unless explicitly requested.
- Run `npm test` after utility, validation, or data logic changes.

## Location type catalog

`/owner/catalogs/location-types` follows the organization type table and shared
modal flow with create/edit/delete actions, EN/FR labels, name (150 characters),
description (2000 characters), and an optional uploaded SVG icon (256 KiB).
`features/location-types` owns the independent MongoDB `LocationType` catalog.
`/api/owner/location-types` (GET/POST), `/api/owner/location-types/[id]`
(PATCH/DELETE), and `/api/owner/location-types/[id]/icon` (GET) use the existing
super-admin authorization; writes retain the same-origin check. JSON writes
have a separate bounded reader to accommodate SVG content. SVG markup is stored
with the record and served as an authenticated image with a sandbox CSP; DTOs
expose a root-relative icon URL rendered through `UiIcon`. Validation rejects
scripts, event handlers, embedded/external resources and document declarations.
Omitting `iconSvg` on edit retains the icon; an empty string removes it.
Rows without an icon show `/assets/icons/icon-image.svg` in
`var(--color_neutral-500)`. This placeholder is distinct from the upload control's
`/assets/icons/icon-add-image.svg`.
This catalog does not change existing location enum fields, creation forms,
assignments, access rules or existing location records.


## Department catalog

`/owner/catalogs/departments` provides a global reference catalog independent of
organization-owned `Department` records and employee assignments. The
`features/department-catalog` feature stores `DepartmentCatalog` records in MongoDB
with a string `_id` exposed as `id`, optional `parentId` (empty for roots), `name`
(up to 150 characters) and `description` (up to 2000 characters). IDs use lowercase
letters, numbers and underscores, starting with a letter, such as
`food_and_beverage`. IDs remain stable during editing.

`/api/owner/departments` supports GET/POST and `/api/owner/departments/[id]`
supports PATCH/DELETE. These use the existing super-admin guard, same-origin
write checks and bounded JSON reader. Parent validation rejects missing parents,
self-parenting and ancestor cycles; deleting a parent with children is rejected
until the children are reassigned. Validation reads are not transactionally
serialized across simultaneous hierarchy writes. The table and shared modal
provide create/edit/delete, parent selection and EN/FR labels. No organization
structure, membership, access policy or existing department records are changed.
## Job title catalog

`/owner/catalogs/job-titles` provides the independent MongoDB `JobTitle` catalog
with required `jobTitle` (up to 150 characters) and optional `description` (up to
2000 characters). DTOs expose stable string `id` values. The table supports
create/edit/delete through the shared `JOB_TITLE` modal, with EN/FR labels,
button loading states and the existing catalog action styles.

`/api/owner/job-titles` supports GET/POST and `/api/owner/job-titles/[id]`
supports PATCH/DELETE, reusing existing super-admin authorization, same-origin
write checks and bounded JSON parsing. This catalog is independent of employee
`jobTitle` strings; employee forms, assignments and access rules are unchanged.

## Staff folders and scoped administration

`features/staff` implements the organization Staff directory at
`/org/[organizationSlug]/staff`, with employee pages at `/staff/[employeeId]`.
The organization Departments workspace and the location Staff module reuse the
same explorer. The organization location picker also links to Staff so delegated
administrators do not need a location assignment to reach their workspace.

Departments and subdepartments render as nested accordions, expanding in place
with independent open states. Each expanded department offers its own Add
Subdepartment and Add Employee actions. Header edit/delete controls are siblings
of the accordion toggle. Add Subdepartment fixes the parent to the department
where the action was opened; the form displays that parent as a disabled select
and preserves its ID in the submitted payload. Existing departments can still
be moved through Edit using the parent selector.
Department catalog ancestry is also honored when adding a catalog child from
the top-level action: the form selects its existing organization parent and the
server resolves and persists that parent if omitted from the request. A catalog
child cannot be saved under a parent belonging to a different catalog branch.
`departmentHierarchy` restores missing legacy catalog references only through
unique exact-name matches and restores missing parent references through unique
catalog-parent matches within the same organization. Staff reads, scoped rights,
delete guards and the accordion all use this resolved structure, so an existing
Kitchen with a missing parent appears inside Food and Beverage immediately.
Explicit valid parent references are retained; ambiguous matches are not guessed.
Group ownership is inherited through resolved ancestors. The Department model
recompiles a cached pre-hierarchy schema during hot reload when required fields
are absent, preventing strict writes from silently dropping parent references.
Departments support creation, editing, nesting and deletion through `STAFF_EDITOR`
in the shared modal flow. Employees support creation, profile editing, invitation
and soft deletion. Folder parent selection rejects ancestor cycles. Employee
reporting relationships remain separate from department nesting and retain the
existing same-department manager validation.

`StaffHierarchy` replaces the owner organization Users table and renders employees
inside department accordions. It displays managers above their direct reports,
connected by neutral border lines, in a horizontally scrollable region. Each
square employee card links to the employee page and contains a circular initials
avatar, catalog position and full name. Employee photos are not currently stored;
the redesign does not add photo storage or upload. Owner Users retains its existing
editor, status, invitation and delete actions alongside the chart. The pure
`staffHierarchy` helper keeps employees with unavailable managers and malformed
legacy cycles visible as roots without recursive cycles. Styling reuses existing
spacing, radius and palette tokens.

`Department.catalogId` references `DepartmentCatalog`; `parentId` references an
organization Department, and optional `groupId` associates the folder with an
organization EmployeeGroup. Children inherit their parent's group. New department
names are resolved server-side from the catalog; clients submit IDs. Duplicate
catalog entries under the same parent are rejected. Empty folders can change
group; occupied folders must first have their employees and children reassigned.
`User.jobTitleId` references JobTitle. Reads resolve current catalog names, while
stored name snapshots keep legacy or deleted catalog references readable. Existing
records are not migrated automatically. A legacy employee must select a catalog
position when saving through Staff.

`User.staffAdminRole` contains a stable authorization identity: empty (ordinary
employee), `organization_admin`, `department_admin` or `group_admin`.
`staffAdminScopeId` references the corresponding organization, department or group.
These identities do not depend on editable names in the independent Role catalog.
Existing super administrators manage Staff in every organization. Organization
administrators manage its Staff; department administrators manage their department
and descendants; group administrators manage their group's folders and members.
Shared group members remain manageable, but a group administrator cannot change
memberships in other groups. Delegated administrators cannot grant a broader role
or edit an administrator whose grant is outside their scope. Own administration
grants cannot be changed through one's own profile. Initial delegated grants are
assigned by a super administrator in the employee editor.

`GET/POST /api/org/[organizationSlug]/staff` revalidate authentication and tenant
scope. Writes use the existing same-origin check and bounded JSON reader.
Employee lists expose only the actor's manageable employees plus their own record;
ordinary employees can view their own profile. The full department folder structure
remains visible. Credentials and invitation hashes are never included in DTOs.
Writes serialize through an organization transaction and lock affected department
records to coordinate with existing owner employee writes. Invitations retain the
existing token lifetime, password setup flow, resend cooldown and SMTP handling.
Employee deletion revokes sessions and preserves operational references. Nonempty
folders and folders referenced by delegated administrators cannot be deleted.

This adds Staff administration without changing authorization for other modules
or the existing owner Groups and Locations workspaces. The owner Users display
uses the shared reporting chart while retaining its existing mutation behavior. It supersedes the
earlier owner-only department workspace and absence of delegated Staff
administration described in the legacy hierarchy section above. EN/FR labels and
all styling use the existing dictionaries and palette tokens.

## Role catalog

`/owner/catalogs/roles` provides the independent MongoDB `Role` catalog
with required `title` (up to 150 characters) and optional `description` (up to
2000 characters). DTOs expose stable string `id` values. The table supports
create/edit/delete through the shared `ROLE_CATALOG` modal with EN/FR labels
and existing catalog action styles and loading states.

`/api/owner/roles` supports GET/POST and `/api/owner/roles/[id]` supports
PATCH/DELETE, using the existing super-admin guard, same-origin write checks
and bounded JSON reader. Catalog entries are independent of account roles,
employee assignments and authorization.
