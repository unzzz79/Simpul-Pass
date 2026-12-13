# SIMPUL Sync: design

Goal: an item added on Android appears on the desktop (and vice versa)
without waiting, without a rented server, without data leaving the house.

Decisions Aca has already made (Kaka did not answer when asked, this is a
unilateral decision, feel free to object):

1. **LAN first.** The desktop acts as the host; Android finds it over the same
   Wi-Fi. Free, offline-friendly, no third party.
2. **Android is equal to the desktop**, not a lighter version.
3. **Biometrics + master password** to unlock the vault on Android.

## Data shape

The vault stays a single encrypted file (`vault.simpul`, Argon2id +
XChaCha20-Poly1305). Keys are never sent between devices: each device derives
its own key from the master password.

An item already has an `id` (UUID). For sync, two fields are added:

```
diubah_pada  : epoch milliseconds, set on every save
terhapus     : delete marker (tombstone), so deletions spread too
```

Without a tombstone, an item deleted on the desktop would reappear every time
Android sends its old copy.

## Flow

```
1. PAIRING (once only)
   The desktop shows a 6-digit code + key fingerprint.
   Android enters the code -> both sides derive a session key via
   X25519 (ECDH) + HKDF. The code is used to make sure the key fingerprints
   match, so an eavesdropper on the same Wi-Fi cannot join in.

2. CONNECT
   Android opens a WebSocket to the desktop (port 47821, LAN addresses only).
   Every message body is sealed with XChaCha20-Poly1305 using the session key.

3. EXCHANGE SUMMARIES
   Both sides send the list { id, diubah_pada, terhapus }.
   The newer side is asked for its content, the older side is sent.

4. LIVE (real-time)
   Every save/delete -> the sender broadcasts { id, diubah_pada }.
   The receiver pulls that item, opens it with its own key, saves it.

5. CONFLICT
   Same id, changed almost simultaneously -> the larger `diubah_pada` wins.
   The loser is NOT discarded: it is stored as a new item titled
   "<title> (conflict)" so that no data is lost silently.
```

## Why not the whole file

Sending the entire `vault.simpul` on every change would mean:
- 2 MB rewritten for a single item,
- two devices saving at almost the same time overwriting the whole vault for
  each other (the most expensive kind of data loss),
- no way to be real-time.

That is why sync works per item, not per file.

## If it should later run outside the home

Only the destination address changes: Android connects to a relay (a small
VPS) that forwards the sealed messages to the desktop. The message format, the
session key, and the conflict handling do not change with it. That is why the
LAN is built first without closing the road to a relay.

## Work order

1. Android can be opened, has its own vault, list/detail/copy/create. **(now)**
2. The `diubah_pada` + `terhapus` fields in vault-core, migrating old vaults.
3. The sync server on the desktop + pairing.
4. The sync client on Android.
5. Test: add an item on Android -> it appears on the desktop in < 2 seconds.
