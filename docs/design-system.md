# Design system

Live gallery in development: `http://localhost:3000/design-system` (returns 404 in production).

## Tokens
Defined in `frontend/app/globals.css` and exposed as Tailwind utilities (`bg-primary`, `text-muted-foreground`, `border-input`, `ring-ring`).

| Group | Tokens |
|---|---|
| Surfaces | `background`, `card`, `popover`, `muted`, `accent`, `secondary` |
| Text | `foreground`, `*-foreground`, `muted-foreground` |
| Intent | `primary`, `destructive`, `success` |
| Lines | `border` (decorative), `input` (control boundary), `ring` (focus) |
| Radius | `--radius` (0.75rem) → `rounded-sm/md/lg/xl` |
| Elevation | `shadow-card` (resting), `shadow-raised` (hover, menus), `shadow-overlay` (dialogs, toasts) |
| Type | `font-sans` (Geist), `font-mono` (Geist Mono) for code, input and output |
| Spacing | Tailwind's default 4px scale. Page gutter `px-4 sm:px-6`, max width `max-w-6xl`. |

Contrast is enforced by `tests/design-tokens.test.ts`: 4.5:1 for text pairs and 3:1 for the focus ring and input borders, in both themes. Add any new token pair there.

## Themes
- `<html data-theme="light|dark">` is the source of truth. Use `dark:` variants in Tailwind.
- An inline script in `app/layout.tsx` applies the saved or system theme before first paint.
- Only the theme preference is stored (`localStorage["devtoolkit-theme"]`). Never persist tool input.

## Components (`frontend/components/ui`)
Button, Card, Input, Textarea, Label, Field, Tabs, Dialog, Toast (sonner), Skeleton, Alert.

Rules:
- `Button` defaults to `type="button"`. Use `loading` only for real async work.
- Icon-only buttons need `aria-label`. Decorative icons get `aria-hidden="true"`.
- Wrap every form control in `Field` so the label, description and error are wired up. Errors are announced with `role="alert"`.
- Use `Alert` for empty, success and error states inside a tool. Use toasts only for transient confirmations such as "Copied".
- Use a confirming `Dialog` before destructive resets when substantial content may be lost.
- Mark a loading region `aria-busy="true"` while it shows `Skeleton`.

## Known limitations
- The inline theme script will need a CSP nonce or hash when CSP is added (Task 13).
- axe checks in unit tests skip color contrast because jsdom has no layout. Tokens are checked separately, and Playwright checks rendered pages later.
