# Plan: Node view (graph canvas)

Status: **plan only, no code written yet.**
Design reference: `docs/DESIGN.md` §4.0 (view mode), §4.3 (canvas), §3.6 (node popup).

---

## 1. What will be built

One vault of data, two ways of looking at it:

| | List Mode (already exists) | Node Mode (new) |
|---|---|---|
| Shape | three columns, item rows | graph canvas |
| Goal | find & copy passwords | see how accounts are spread |
| Selection | highlighted row | glowing node |

A mode selector in the header (segmented control), `Ctrl+1` / `Ctrl+2`, the
choice saved per device. The default stays **List**. Desktop only; Android
follows later.

---

## 2. The real data shape (not an estimate)

Computed from Kaka's Proton Pass export (237 rows, 225 logins):

```
unique emails (candidate hubs)  57
items that use an email         165
largest hub                     72 items  (contoh@example.com)
hubs with >= 10 satellites      1
```

That means the data is **star-shaped**: one email account at the center,
dozens of sites around it. There is only one giant hub; the rest are small
(1–7 satellites).

**Important consequence:** an "all at once" graph with 165 nodes would become
an unreadable blob, because one hub pulls 72 lines. This plan therefore does
**not** start from the full graph.

---

## 3. Decisions Aca proposes

### 3.1 Layout: radial per account, not force-directed

```
        ● site            view: the selected account in the center,
     ●      ╲             its satellites circle on rings
   ●    ◉────●   ◉ account grouped into groups (vault or
     ●      ╱             alphabetical), not piled up randomly
        ● site
```

Reasons:

- It matches the data shape (a star), instead of forcing the data into a blob.
- **No new library.** `package.json` currently has only React + lucide; adding
  d3-force would mean a new dependency for a single screen.
- **Deterministic** positions: the same account always appears in the same
  place. A force-directed graph wobbles every time it is opened, which is
  tiring to look at.
- Render cost is small, plain SVG is enough.

When no account is selected: show the **hub list** (email-account circles in a
row, sized by the number of satellites), not the full graph. Pressing one of
them opens its radial view.

> This deviates from DESIGN §4.0, which says "when nothing is selected, show
> the whole thing". Aca proposes deviating because Kaka's data has one 72-item
> hub that would swallow the whole screen. Needs Kaka's approval.

### 3.2 What becomes nodes and lines

| Type | Data source | Color |
|---|---|---|
| Email account | items with a non-empty `nodes` (computed in Rust) | `--node-akun` blue |
| Site/account | the title in `item.nodes` or `item.tautan` | `--node-domain` grey |
| Tag | `item.tags` | `--node-tag` white, outlined |
| Danger | items with a reused password (from Monitor) | `--node-bahaya` red |

These color tokens already exist in `DESIGN.md` §2 but are **not yet in
`tokens.css`**, so they must be added first.

### 3.3 Interaction

- Click a node → select the item → the right-hand detail panel opens (an
  existing component).
- Hover 400 ms → summary popup (DESIGN §3.6): title, email, masked password,
  2FA, Open detail / Copy buttons.
- Switching mode carries the selection: list → node highlights that account;
  node → list opens its row.
- Zoom and pan the canvas: mouse wheel + drag. Labels appear only on hover or
  when zoom > 1.2 (so they do not crowd).
- `prefers-reduced-motion` → node transitions 0 ms.

---

## 4. Stages

Each stage stops at a point that can be seen and judged, not half-finished.

| Stage | Content | Done when |
|---|---|---|
| **0. Prepare** | canvas color tokens in `tokens.css`; `modeTampilan` in `usePengaturan` | tokens are readable in both themes, the mode choice persists after the app is closed |
| **1. Mode selector** | segmented control in the header + `Ctrl+1/2` | switching mode without losing the item selection |
| **2. Hub list** | email-account circles, sized by the number of satellites | 57 hubs shown, the largest looks the largest |
| **3. Radial** | one account + its satellites on a ring | 72 Gmail satellites shown without overlap, labels appear on hover |
| **4. Connect the panel** | click a node → detail; hover → popup | the selection moves both ways between modes |
| **5. Polish** | zoom/pan, risk filter, reduced-motion, audit | the CSS audit is clean, tested at 4 window sizes |

---

## 5. What Aca will not do without permission

- Add a graph library (d3, cytoscape, vis). This plan does not use one.
- Change the `nodes` computation in Rust (`vault-core/src/node.rs`). The
  canvas only reads its result.
- Touch `PanelDetail` beyond adding one prop to highlight the node.

---

## 6. Risks already visible

1. **The 72-satellite hub**: a single ring would be too dense; two or three
   layered rings are needed (e.g. 24 per ring). It needs measuring, not
   guessing.
2. **Twin titles**: `bukaNode()` currently picks the first matching item. On
   this canvas that can open the wrong one; it needs an id, not a title.
3. **Tags as nodes** can make the graph spread out uncontrollably if an item
   has many tags. Proposal: tags do **not** become nodes at stage 3, only a
   marker in the popup. They can be added later if really needed.
4. **Performance**: 165 SVG nodes is still light; but if there are 1000 items
   later, a `<canvas>` is needed. This plan stays on SVG as long as the node
   count is < 500.

---

## 7. Questions for Kaka

1. Do you agree to deviate from DESIGN §4.0: **no selected account = hub
   list**, not the full graph?
2. Do tags need to be nodes on the canvas, or is a marker in the popup enough?
3. Should the danger node (reused password) be shown from stage 3, or follow
   later once the basic shape is approved?

---

## 8. Decisions Aca made alone (Kaka has not answered)

Written as-is so they are easy to undo. All of them can be changed without
dismantling the other stages.

| # | Question | Aca's decision | Reason |
|---|---|---|---|
| 1 | Full graph or hub list | **Hub list**, with a "See all" button as an escape hatch | A 165-node graph with one 72-line hub is unreadable; a "See all" button still satisfies DESIGN §4.0's wish without making it the initial view |
| 2 | Tags as nodes | **No**: markers in the popup only | One item can have many tags; as nodes the graph spreads out without limit |
| 3 | Danger node | **Later**, after the basic radial is approved | Adding red from the start makes it hard to judge the basic shape: the eye goes to the red, not the layout |

If Kaka disagrees, just name the number: Aca will change this document first
before touching code.
