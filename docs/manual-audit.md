# SIMPUL manual audit

Things that cannot be confirmed through automation: they need real accounts,
a judgement of feel, or browser interaction. Ordered from the highest risk.

## A. Autofill in Brave (highest risk)

1. **The icon only appears when the field is used.** Click the email field, a
   single icon appears; click outside, the icon disappears. It does not stick
   around from the moment the page loads.
2. **No double icon** on the Apple page (`idmsa.apple.com`) even though two
   email inputs are stacked.
3. **The iCloud account is found.** On the Apple page the panel must show
   `Apple iCloud · www.icloud.com`, not "No account".
4. **Filling is correct.** Email, password, and 2FA code are filled in; no
   fields are swapped.
5. **Vault locked.** Lock SIMPUL, then click the icon, and the panel must say
   "SIMPUL vault locked", not stay silent.
6. **App closed.** Close SIMPUL, click the icon, and it must say "The SIMPUL
   app is not running".
7. **A page with an iframe** (e.g. corporate/SSO login): the icon appears
   inside the iframe and filling succeeds.
8. **The site's eye button is not covered.** On sites that have their own
   "show password" icon, the SIMPUL icon does not stack on top of it.
9. **Page scroll.** The icon moves along with the field, it does not lag
   behind.
10. **Two-step sites** (Google): the icon in the email field fills only the
    email; once the password field appears, the icon there fills the password.

## B. Vault & data

11. **Create a vault with a phrase**, then restore using that phrase on an
    empty instance, and the items must be intact.
12. **Change the master key** from Settings; after that the old key must be
    rejected.
13. **Auto-lock**: set 1 minute, leave it, make sure it locks itself; the
    clipboard is cleared.
14. **Trash**: discard an item, restore it, discard it again, delete
    permanently. A confirmation dialog must appear at every step.
15. **Vault with items**: delete a vault that still has items, and it must
    refuse and state the number of items.
16. **Proton Pass CSV import** (222 rows): everything lands in "All items",
    nothing is duplicated, the count matches.
17. **Back up then restore** to a clean instance; compare the item and trash
    counts.
18. **Delete the vault (all data)** then create a new one: it must return to
    the create-vault screen, and the initial "Personal" vault appears again.

## C. Language (4 languages)

19. Change the language in Settings, then check **every screen**: list, detail,
    item form, Monitor, Trash, Settings, confirmation dialogs, unlock screen,
    phrase screen.
20. Watch for **clipped text** in English (the longest) and Mandarin.
21. Dates must follow the language: `6 Des 2026` / `6 Dec 2026` / `2026年12月6日`.
22. Item count: `2 item · 1 brankas` / `2 items · 1 vault` / `2 件 · 1 保管庫`.
23. Delete confirmation words: `HAPUS` / `DELETE` / `削除` / `删除`: typing the
    wrong one must be rejected, the right one must enable the button.
24. Japanese/Chinese grammar: does it feel natural or like stiff machine
    translation.

## D. Appearance

25. **Dark & light theme** for every screen; look for text that is too faded.
26. **The disabled "Delete permanently" button** must be readable in both
    themes.
27. **Narrow window** (shrink to < 900px): the sidebar turns into a menu,
    nothing is clipped.
28. **Keyboard focus**: Tab order is natural, the focus ring is visible, Esc
    closes modals/menus.
29. **Enter** in the notes field creates a new line; Enter in a single-line
    field saves.
30. Corners and shadows: cards 21px, panels 13px, controls 8px, and nothing
    looks "square" next to something rounded.

## E. Attachments & 2FA

31. Upload a 2 MB attachment (the limit) and a 2.1 MB one (must be rejected
    with a clear message).
32. Upload 5 files, try a 6th, and it must be rejected.
33. **Photo**: click the file name, the preview opens inside the app at full
    original size; Escape/X closes it. Then check `<folder vault>/lampiran`:
    there is `<id>.enc` **and** `<id>.kecil.enc`.
34. **Text** (.txt/.md/.csv): the preview shows the actual content, not a run
    of `data:...base64`.
35. **PDF/DOCX**: the file name cannot be clicked (by design), the download
    button produces a file that opens in another app.
36. Delete one attachment in the form then save, and its paired `.enc` file
    must also disappear from the `lampiran` folder.
37. Discard an item with attachments to Trash then delete permanently, and
    there must be no orphan files in the `lampiran` folder.
38. **Old vault**: if the vault was created before this build, unlock once then
    check that the `lampiran` folder is populated and `vault.simpul` has shrunk
    (the migration runs automatically).
39. TOTP: the code changes every 30 seconds, the copy button works, an
    `otpauth://` seed is accepted, a broken seed raises an error message (not
    silence).

## F. Installation

35. Install the installer on another machine/account (without WebView2), and it
    must either run or explain why.
36. Install over an old version, and the old data must remain.
37. Uninstall, and the vault file in `%APPDATA%\SIMPUL` must remain (not
    deleted along with it).

## Notes

- Items 1–6 and 23 are the ones most often wrong; do those first.
- If something fails, record: the screen, the steps, the exact error text. A
  screenshot is faster than a description.
