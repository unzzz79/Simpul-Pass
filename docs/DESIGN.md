# DESIGN.md: SIMPUL design rules

The single reference for colour, type, spacing, radii, and shadows. For a new screen, follow this file; do not write raw numbers directly in the CSS.

> Source of truth for the interface. If the code and this file differ, **this file is right**: the code is wrong, not the document.
>
> Every decision in this file is settled. To change one, change it **here first**: the code follows the document, not the other way round.

---

## 1. Principles

Three sentences that decide everything below:

1. **Calm, not busy.** A security application should feel like a tidy room, not a control room. Nothing blinks, bounces, or shouts for attention.
2. **Hierarchy through type, not boxes.** Text size and weight separate what matters, not shadows, gradients, or frames.
3. **Colour only for meaning.** One accent (blue) for actions. Red, yellow, and green are for risk status only. No decorative colour.

---

## 2. Tokens

Colour is only ever used through tokens. Raw colours (`#fff`, `rgba(...)`) are forbidden in `app.css`, except in `tokens.css` and the cases recorded under Deliberate exceptions (2.7).

### 2.1 Colour

**Surfaces**

| token | light | dark |
|---|---|---|
| `--latar` | `#f8fafc` | `#0f1219` |
| `--surface` | `#ffffff` | `#161a23` |
| `--sidebar` | `#f8f9fb` | `#12161e` |
| `--surface-2` | `#f1f5f9` | `#1e2430` |
| `--surface-3` | `#e2e8f0` | `#2a3140` |
| `--garis` | `#e5e7eb` | `#262d3a` |
| `--garis-halus` | `#f1f5f9` | `#1e2430` |

**Text**

The order of strength is mandatory: `--teks` > `--teks-2` > `--teks-3`.

| token | light | contrast | dark | contrast |
|---|---|---|---|---|
| `--teks` | `#111827` | 17.74:1 | `#f1f3f7` | 16.86:1 |
| `--teks-2` | `#6b7280` | 4.83:1 | `#b8c1cf` | 10.32:1 |
| `--teks-3` | `#5d6673` | 5.81:1 | `#9aa4b5` | 7.45:1 |

The order has been fixed: `--teks-2` `#565f6b` (6.47:1) is stronger than `--teks-3` `#6b7280` (4.83:1). It is checked automatically by `npm run periksa-desain`.

**Accent and status**

| token | light | dark |
|---|---|---|
| `--aksen-latar` | `#1f4fd8` | `#1f4fd8` |
| `--aksen-teks` | `#1f4fd8` | `#5b82e8` |
| `--aksen-tekan` | `#173fb0` | `#4c7be8` |
| `--aksen-muda` | `#eef2fe` | `#182142` |
| `--aksen-garis` | `#c3d0f7` | `#2e4585` |
| `--aman` | `#059669` | `#34d399` |
| `--bahaya` | `#dc2626` | `#f87171` |
| `--waspada` | `#d97706` | `#fbbf24` (not yet used) |

A single blue, as specified: `#1F4FD8` (6.63:1 on white).

The accent is split into two roles, because one value cannot serve both:

| role | dark theme | reason |
|---|---|---|
| `--aksen-latar` (button background, active item) | `#1F4FD8` | white text on it is 6.63:1 |
| `--aksen-teks` (links, icons, 2FA code) | `#5B82E8` | 4.81:1 on `#161A23`; `#1F4FD8` is only 2.63:1 |

`#5B82E8` is the same hue (224° against 223°) raised in lightness.

**Graph canvas**

```css
--grid-titik:    #E2E7F0;
--node-akun:     #1F4FD8;
--node-domain:   #8A94A6;
--node-tag:      #FFFFFF;
--node-bahaya:   #A33A34;

/* dark theme */
--grid-titik:    #232A36;
--node-domain:   #6E7789;
--node-tag:      #0F1219;
```

**Contrast minimums**

Primary text on its background ≥ 7:1, secondary text ≥ 4.5:1, text on the accent ≥ 4.5:1.

### 2.2 Typography

UI stack:

```
-apple-system, BlinkMacSystemFont, 'SF Pro Display', 'SF Pro Text', 'Inter',
'Segoe UI Variable Text', 'Segoe UI', 'Yu Gothic UI', 'Meiryo',
'Microsoft YaHei', 'PingFang SC', Roboto, sans-serif
```

Mono stack: `ui-monospace, SFMono-Regular, 'SF Mono', Menlo, Consolas, 'Cascadia Mono', monospace`.

| token | size | used for |
|---|---|---|
| `--huruf-mikro` | 11px | captions, counts, shortcuts, badges |
| `--huruf-dasar` | 13px | UI text, labels, item names, button contents |
| `--huruf-sedang` | 16px | modal titles, important values, 2FA codes |
| `--huruf-besar` | 21px | screen titles (13 × 1.618) |
| `--huruf-judul` | 34px | security score figure (21 × 1.618) |

Weights: 400, 500, 600. No 700, except in one legacy place.

Rule: small steps use ±1.2, large steps use 1.618. Do not use 1.618 for small text; the result jumps too far.

Mono is used for numbers and passwords because `l` and `1`, and `O` and `0`, must not be confused when read quickly.

### 2.3 Spacing

A Fibonacci series, an approximation of 1.618:

| token | value | example |
|---|---|---|
| `--jarak-1` | 4px | tight, inside a row |
| `--jarak-2` | 8px | between elements in one group |
| `--jarak-3` | 13px | between groups |
| `--jarak-4` | 21px | between sections |
| `--jarak-5` | 34px | between large blocks |

Card padding is not mapped yet (still 15/19/22/24). Next step.

### 2.4 Fixed heights and widths

| token | value |
|---|---|
| `--tinggi-rapat` | 28px |
| `--tinggi-kontrol` | 34px (input, button, footer nav) |
| `--tinggi-kartu` | 55px (vault card; 55 ÷ 34 = 1.618) |
| `--tinggi-header` | 56px |
| `--lebar-sidebar` | 272px |
| `--lebar-daftar` | 368px |

### 2.5 Radii

| token | value | used for |
|---|---|---|
| `--sudut-kontrol` | 8px | buttons, inputs, icon boxes, chips |
| `--sudut-panel` | 13px | list rows, inner panels, small cards |
| `--sudut-kartu` | 21px | cards, modals |
| `--sudut-pil` | 999px | pills, badges, round buttons |

`50%` is still used for things that really are circles (checkbox, avatar, 2FA ring). Radius is tiered: the larger the element, the larger the radius, 8 → 13 → 21.

### 2.6 Shadows

| token | light | dark |
|---|---|---|
| `--bayang-kartu` | `0 8px 24px -4px rgba(0,0,0,0.06)` | same, with alpha `0.45` |
| `--bayang-menu` | `0 12px 32px rgba(15,23,42,0.14), 0 2px 6px rgba(15,23,42,0.06)` | dark version |

Five ad-hoc shadows remain in the CSS; not mapped yet.

Shadows are only for elements that genuinely float (popup, menu), never for cards inside a page.

### 2.7 Deliberate exceptions

| item | value | reason |
|---|---|---|
| `2FA` badge | 9px | inside a small badge, 11px overflows it |
| 2FA ring | `50%` | it really is a circle |
| divider line | 1px | that is a line weight, not a radius |

### 2.8 Earlier token set

The earlier revision of this document defined colour, type, spacing, radii, and shadows as follows. The component definitions in section 3 refer to these names. Where a name also appears in the tables above, the tables above are the current value.

```css
:root {
  /* surfaces */
  --bg:            #FFFFFF;
  --surface:       #F7F9FC;
  --surface-2:     #EEF2F8;
  --border:        #E2E8F2;
  --border-kuat:   #C9D3E4;

  /* text */
  --teks:          #111622;
  --teks-2:        #4A5468;
  --teks-3:        #6B7385;
  --teks-di-aksen: #FFFFFF;

  /* accent: blue for honesty and safety */
  --aksen:         #1F4FD8;
  --aksen-hover:   #1A44B8;
  --aksen-tekan:   #16389A;
  --aksen-lembut:  #EAF0FE;

  /* status */
  --aman:          #2E7D5B;
  --lemah:         #B4762A;
  --bahaya:        #A33A34;
  --aman-lembut:   #E9F4EF;
  --lemah-lembut:  #FAF1E4;
  --bahaya-lembut: #F8EAE9;
}

[data-tema="gelap"] {
  --bg:            #0F1219;
  --surface:       #161A23;
  --surface-2:     #1D222D;
  --border:        #262D3B;
  --border-kuat:   #364052;

  --teks:          #EDEFF4;
  --teks-2:        #B4BCCB;
  --teks-3:        #8A94A6;

  --aksen:         #4F79F0;
  --aksen-hover:   #6A8FF5;
  --aksen-tekan:   #3E63CC;
  --aksen-lembut:  #1A2340;

  --aman:          #4CAF87;
  --lemah:         #D9A05B;
  --bahaya:        #D9695F;
  --aman-lembut:   #14251D;
  --lemah-lembut:  #2A2114;
  --bahaya-lembut: #2A1715;
}
```

The graph canvas tokens are listed under 2.1.

| role | font | size | weight | line-height |
|---|---|---|---|---|
| Screen title | Instrument Sans | 24 px | 600 | 1.25 |
| Section title | Instrument Sans | 18 px | 600 | 1.3 |
| Body | Instrument Sans | 14 px | 400 | 1.55 |
| Small label | Instrument Sans | 12 px | 500 | 1.4 |
| **Numbers and passwords** | JetBrains Mono | 14 px | 500 | 1.5 |
| 2FA code | JetBrains Mono | 28 px | 600 | 1.2 |

Size scale: `12 · 14 · 16 · 18 · 24 · 32`. No 13, 15, or 17.

```css
--sp-1: 4px;  --sp-2: 8px;   --sp-3: 12px;  --sp-4: 16px;
--sp-5: 24px; --sp-6: 32px;  --sp-7: 48px;  --sp-8: 64px;

--r-kecil: 6px;    /* input, small button */
--r-sedang: 10px;  /* card, panel */
--r-penuh: 999px;  /* pill, node */

--border-w: 1px;
--bayang-1: 0 1px 2px rgba(17, 22, 34, 0.06);
--bayang-2: 0 8px 24px rgba(17, 22, 34, 0.10);
```

---

## 3. Components

Fill in the "Decision" column once Kaka has decided. The "Aca default" column is a suggestion, and it may be overridden.

### 3.1 Buttons

| Variant | Background | Text | Border | Use |
|---|---|---|---|---|
| Primary | `--aksen` | `--teks-di-aksen` | none | one per screen, the most important action |
| Secondary | transparent | `--teks` | `--border-kuat` | supporting actions |
| Danger | `--bahaya` | white | none | delete vault, delete item permanently |
| Text | transparent | `--aksen` | none | light actions inside a row |

- Height 36 px (small 28 px), horizontal padding 16 px, radius `--r-kecil`
- States: normal · hover (8% darker) · active (16% darker) · focus (2 px `--aksen` ring plus a 2 px offset) · disabled (40% opacity) · loading (text replaced, width fixed)
- **Decision:** an icon-only button is for secondary actions only (copy, eye, menu). The primary action always has a label.

### 3.2 Inputs

- Height 36 px, radius `--r-kecil`, border `--border`, background `--bg`
- Focus: `--aksen` border plus a 2 px `--aksen-lembut` ring
- Error: `--bahaya` border, a 12 px message below
- Secret field: the text shows as `••••••••`, with an eye button on the right
- **Decision:** a secret field hides again after **30 seconds**, or immediately when focus moves.

### 3.3 Item row (account list)

```
[icon 20]  Account title                   ●
           email@domain.com
```

- Height 56 px (compact: 44 px)
- Status dot on the right: green safe, orange weak, red reused
- Hover: `--surface` background, no border
- **Decision:** the email is truncated in the middle with `…` when longer than 32 characters.

### 3.4 Detail panel

- Title and domain icon at the top, actions (copy, edit, delete) at the top right
- Fields are stacked vertically, a 12 px `--teks-3` label above each value
- Secret field: the value `••••••••` plus an eye button and a copy button
- **Decision:** the field order follows the template and stays fixed. Extra fields always go below.

### 3.5 Category picker (after pressing `+`)

- 3-column grid (desktop) / 2-column grid (mobile), 13 categories
- Each cell: a 24 px icon plus the name, 88 px high
- Search box above the grid
- **Decision:** **Lucide** icons, 1.5 px stroke, consistent and open source.

### 3.6 Graph node popup

- Width 260 px, `--bg` background, `--bayang-2`, `--r-sedang` radius
- Contents: domain icon, title, email, password (masked, with an eye), 2FA code when present, domain list
- Buttons: "Open details", "Copy password"
- **Decision:** the right panel stays fixed. The popup is only a summary, shown when the cursor rests on a node for 400 ms.

### 3.7 Password strength marker

A shield icon next to the eye icon on the Password row in the detail panel. It is not a button: it is a marker only and cannot be clicked.

| colour | status | condition |
|---|---|---|
| red `--bahaya` | Weak password | fewer than 12 characters |
| yellow `--waspada` | Needs attention | 12-15 characters, used on another item, or older than 180 days |
| blue `--aksen-teks` | Strong password | 16 characters or more, unique, and still fresh |

The reason is shown as a tooltip, for example "Weak password · 6 characters". The 12-character and 180-day thresholds follow SIMPUL Monitor, so there are not two different definitions.

---

## 4. Screens

ASCII is enough. If Kaka has a hand sketch, photograph it and put it in `docs/sketsa/`.

### 4.0 Display modes: List and Node

**Decision, 28 November 2026:** Node mode is **desktop only**. Android is fine with List mode; nodes follow in a later update if they prove useful.

One data set, two ways of looking at it. Not two applications.

```
┌──────────────────────────────────────────────┐
│  SIMPUL          [ List | Node ]        ⋯    │  ← shared header
└──────────────────────────────────────────────┘
```

- **The mode selector** sits in the header, a segmented control with two buttons. Not a menu inside a menu.
- **The choice is stored per device:** if Kaka last used Node mode, the application opens in Node mode.
- **Default: List.** The daily task is finding and copying a password, and the list is faster for that. Node is for seeing relationships, not for digging through accounts.
- **Shortcuts:** `Ctrl+1` List, `Ctrl+2` Node. On mobile, tapping the button is enough.

**Shared by both modes**

| Part | List mode | Node mode |
|---|---|---|
| Header + search | present | present |
| Detail panel | fixed right column | right panel that can be closed |
| `+` add button | present | present |
| Item selection | highlighted row | glowing node |
| Risk filter | in the category column | above the canvas |

**The two modes follow each other, they are not separate.** If an account is selected in the list and the mode is switched to Node, that account's node immediately **glows and is centred**. Conversely, a node that is clicked and then switched to List opens that account's row. Without this, the two modes feel like two different applications.

**Decision:** the camera follows the selected account. With nothing selected, the view is full.

### 4.1 Open vault

```
┌────────────────────────────────────────┐
│                                        │
│                  ◉                     │
│                SIMPUL                  │
│                                        │
│        ┌──────────────────────┐        │
│        │ Password             │        │
│        └──────────────────────┘        │
│              [ Open ]                  │
│                                        │
│        Use fingerprint  ·  Recovery    │
└────────────────────────────────────────┘
```

**Decision:** text only, plus one small knot icon. No illustration.

### 4.2 List mode: three columns

```
┌──────────┬─────────────────┬───────────────────────────┐
│ Category │ Search…   [+]   │  GitHub              ⋯    │
│          │                 │  github.com               │
│ All 41   │ ● GitHub        │                           │
│ Login 22 │ ● Gmail         │  Email                    │
│ Bank   4 │ ○ Jago          │  rizky@example.com        │
│ Card   2 │ ○ SeaBank       │                           │
│ Wi-Fi  3 │ ○ Home Wi-Fi    │  Password                 │
│ Crypto 2 │ ● Binance       │  ••••••••  👁  ⧉          │
│ …        │                 │                           │
│          │                 │  2FA   123 456            │
│ Settings │                 │                           │
└──────────┴─────────────────┴───────────────────────────┘
```

- Below the shared header (see 4.0). Column 1: 220 px, column 2: 360 px, column 3: the remainder
- **Decision:** categories in the left column; the three-column layout is kept.

### 4.3 Node mode: canvas

```
┌────────────────────────────────────────────────────────┐
│  ← Account    Graph                 [all] [risk]       │
│  ·  ·  ·  ·  ·  ·  ·  ·  ·  ·  ·  ·  ·  ·  ·  ·  ·  ·  │
│      ·  ·  ·  ·  ·●·  ·  ·  ·  ·  ·  ·  ·  ·  ·  ·  ·  │
│  ·  ·  ·  ·  ·╱   ╲·  ·  ·  ·  ·  ·  ·  ·  ·  ·  ·  ·  │
│  ·  ·  ·  · ●      ●─●  ·  ·  ·  ·  ·  ·  ·  ·  ·  ·  │
│  ·  ·  ·  ·  ╲    ╱  ·  ·  ·  ·  ·  ·  ·  ·  ·  ·  ·  │
│  ·  ·  ·  ·  ·●·  ·  ·  ·  ·  ·  ·  ·  ·  ·  ·  ·  ·  │
└────────────────────────────────────────────────────────┘
```

- Background: a 24 px dot grid, dot radius 1 px
- Account nodes blue, domains grey, tags white with an outline, danger red
- Labels only on hover or at zoom > 1.2
- **Decision:** tags appear as small outlined balls, smaller than account balls. Not rings: a ring would blur the password-reuse edge, which is the most important thing.

### 4.4 Mobile

List mode only. No List/Node toggle, no graph canvas.

```
┌──────────────────┐
│  Accounts    [+] │
│  Search…         │
│  ● GitHub        │
│  ● Gmail         │
│  ○ Jago          │
│                  │
│ ──────────────── │
│ Accounts Monitor ⚙│
└──────────────────┘
```

Bottom navigation has three tabs: **Accounts · Monitor · Settings**. The "Password" (generator) tab moves into the Accounts screen as a button, because the generator is used *while* adding or changing a password, not as a destination of its own.

**Decision:** the generator becomes a button in the Accounts header. Three tabs stay.

### 4.5 Splash screen

Appears **only when the application is opened from a stopped state** (cold start). If the application was merely moved to the background and opened again, the splash is skipped: an animation that repeats itself is a nuisance.

```
┌──────────────────┐
│                  │
│        ◉         │   knot icon 48 px, blue
│      SIMPUL      │   name, 18 px, 600
│                  │
└──────────────────┘
```

**Rules**

- Full `--bg` background, no gradient, no illustration, no slogan
- Only two things: the knot icon and the word `SIMPUL`
- **Duration 400-600 ms**, or until the vault is ready to read, whichever is longer, up to 1,200 ms
- No progress bar and no "loading…" text: if a progress bar feels necessary, something is slow and must be fixed, not covered up
- No buttons, nothing that can be pressed

**Motion**

- Enter: opacity 0 → 1 and scale 0.96 → 1 over **120 ms**, ease-out
- Exit: fade 160 ms, together with the vault-open screen appearing
- `prefers-reduced-motion` → no scale, only a 0 ms fade

**Android:** use a `windowBackground` with the same theme, so there is no white flash before the application is ready. Without it, the user sees a white screen for a moment, which is worse than no splash.

---

## 5. Motion

| Event | Duration | Curve | Note |
|---|---|---|---|
| Open/close panel | 160 ms | ease-out | transform + opacity |
| Copy succeeded | 120 ms | ease-out | icon changes, no large toast |
| Node hover | 140 ms | ease-out | radius and glow |
| Item entering the list | 180 ms | ease-out | 4 px slide + fade |
| Theme change | 200 ms | linear | colour only |

Forbidden: bounce, endless rotation, animations longer than 300 ms, motion that delays the user's action.

**Decision:** there is a short splash (see 4.5), only when the application is opened from a stopped state.

---

## 6. Accessibility

- Keyboard focus is always visible (a 2 px ring, never removing the outline)
- Every action is reachable without a mouse
- Minimum contrast AA, primary text AAA
- Minimum touch size 44×44 px on mobile
- `prefers-reduced-motion` → all animations become 0 ms

---

## 7. Prohibitions

- Gradients as a main background
- Glassmorphism, decorative blur
- Emoji icons as UI icons
- Mascot illustrations in empty states
- A large hero with a tagline
- Large cards holding 4 items per screen
- Decorative colour other than the accent and status

---

## 8. How to use this file

**Logo and application icon: NOT YET DECIDED** (28 Nov 2026). Until there is a final logo, Aca uses a placeholder: a blue `--aksen` circle with a white line-drawn knot icon.

The logo must exist **before phase 5** (the `.exe` build needs an `.ico`; phase 6 needs an `.apk` icon at 512×512 plus an adaptive icon). The placeholder may be used for internal builds; it must not be released.

- Every colour in the code **must** use a variable from section 2, not a raw hex value
- New component → add it to section 3 first, then write the code
- If something is not covered, ask; do not improvise and quietly drift

Status: **settled 28 Nov 2026**: tokens, components, and screens are final.

**Design system status**

Done:

1. ~~`--teks-2` / `--teks-3` order~~ fixed, guarded automatically.
2. ~~Single accent blue `#1F4FD8`~~ used in both themes.
3. ~~Focus ring~~ the `--cincin` token per theme, on every `:focus-visible`.
4. ~~Ad-hoc shadows~~ 6 values mapped to `--bayang-naik`.
5. ~~Card and modal padding~~ the `--pad-kartu` and `--pad-modal` tokens.
6. ~~Automatic guard~~ `npm run periksa-desain`.

Not yet:

7. Padding outside cards and modals is still raw numbers.
8. `--waspada` is not used yet (candidates: weak passwords and old passwords).
9. Icon buttons of 32-34px are below the 44px touch target for the Android version.
10. The 368px list column has not been tested against the 440px golden ratio.