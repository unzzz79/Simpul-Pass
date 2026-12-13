# Attachments

Attachments are no longer stored inside the item. Each file is sealed on its
own next to the vault, and the item stores only metadata.

## Storage layout

```
<folder vault>/
  vault.simpul
  lampiran/
    <id>.enc        file content
    <id>.kecil.enc  320 px thumbnail (images only)
```

- File content: XChaCha20-Poly1305 with `vault_key`, AAD `simpul:lampiran:v1`.
- The thumbnail uses the same key; it is generated on the view side (320 px
  canvas, WebP quality 0.8) so Rust does not need to carry an image decoder.
- Per-attachment metadata: `id`, `nama`, `tipe`, `ukuran`, `kecil`. Stored in
  `item.fields["lampiran"]` as a JSON array, still encrypted together with the
  item.

There is no separate hash: the Poly1305 authentication tag already rejects
files changed from outside. The test `berkas_diubah_luar_gagal_dibuka` writes
one random byte to the file and makes sure reading fails, rather than showing
corrupted content.

## Why split out

Previously attachments were written as data URLs inside the item:

```
2 MB photo  →  2.7 MB base64 inside the item JSON
5 files     →  ~13.5 MB in a single item
```

The result: the whole vault had to be decrypted on unlock, every save rewrote
a file that large, and the item list decrypted attachments too even when they
were not shown. Now the item stays small (test: a 3,076-byte vault with a
3.5 KB attachment + a 1.9 KB thumbnail in separate files).

## Flow in the app

```
choose file (form)         FileReader → data URL in the form state
save item                  item created/changed, then for each data URL:
                             thumbnail generated (images only)
                             tambah_lampiran(item_id, nama, data_url, kecil)
                             metadata rewritten to the item
delete attachment in form  hapus_lampiran(item_id, id) → the file is removed too
item permanently discarded hapus_lampiran_item() cleans up all its files
```

Tauri commands: `tambah_lampiran`, `baca_lampiran`, `baca_lampiran_kecil`,
`hapus_lampiran`.

`baca_lampiran` returns **base64 without the `data:` prefix**. The type is
taken from the item metadata, not guessed from the content: a text file has no
signature so it was once mis-guessed as `application/octet-stream`, and the
preview showed the raw data URL instead of the file content.

## Preview

- Images (png/jpeg/webp/gif/bmp): opened inside the app as `<img>` from an
  in-memory data URL. No temporary file on disk.
- Text (txt/md/csv/json/log/ini/yml/yaml): the base64 is decoded to UTF-8 and
  shown as a `<pre>` capped at the first 200 KB.
- Other types (PDF, DOCX, XLSX): the download button only.
- Close with the X button, a click on the backdrop, or Escape.

## Master key

The preview does **not** ask for the master key: while the vault is open its
contents are already in memory, so asking again only adds friction without
adding security.

Downloading currently does not ask for the master key either. That is the next
step (stage 3): before a file leaves for disk, ask for the master key and
record the event in the item history. Until that is in place, treat the
download button as equivalent to "unlock the vault": it may only be used while
the vault is open and the device is not lent to someone else.

## Limits

- 5 files per item, 2 MB per file (old limit, unchanged).
- The total attachments for one item is not limited separately yet; with this
  separate storage it no longer slows down unlock, but it still consumes disk
  space.

## Tests

`vault-core/tests/lampiran_test.rs`: 5 tests.

1. attachments are stored separately, content does not leak to disk, the item
   has no `data:`
2. the thumbnail is stored and read
3. deleting an attachment deletes the file
4. a file changed from outside fails to open
5. old data URLs migrate → separate files, and the second migration does not
   repeat
