// Simulasi gaya sederhana: tolak-menolak antar node, tarik pegas pada garis.
// Hasilnya dipakai untuk menggambar pratinjau kanvas node SIMPUL.

export function simulasikan(node, garis, opsi = {}) {
  const {
    lebar = 1100,
    tinggi = 760,
    langkah = 420,
    tarik = 0.035,
    tolak = 2600,
    tengah = 0.006,
    panjang = 96,
  } = opsi

  const pos = new Map(node.map((n) => [n.id, { x: lebar / 2 + (Math.random() - 0.5) * 240, y: tinggi / 2 + (Math.random() - 0.5) * 240, vx: 0, vy: 0 }]))
  const daftar = node.map((n) => n.id)
  const derajat = new Map(daftar.map((id) => [id, 0]))
  for (const g of garis) {
    derajat.set(g.a, (derajat.get(g.a) ?? 0) + 1)
    derajat.set(g.b, (derajat.get(g.b) ?? 0) + 1)
  }

  for (let s = 0; s < langkah; s++) {
    // tolak-menolak
    for (let i = 0; i < daftar.length; i++) {
      const a = pos.get(daftar[i])
      for (let j = i + 1; j < daftar.length; j++) {
        const b = pos.get(daftar[j])
        let dx = b.x - a.x
        let dy = b.y - a.y
        let d2 = dx * dx + dy * dy
        if (d2 < 1) {
          dx = Math.random() - 0.5
          dy = Math.random() - 0.5
          d2 = 1
        }
        const d = Math.sqrt(d2)
        const gaya = Math.min(tolak / d2, 24)
        const ux = (dx / d) * gaya
        const uy = (dy / d) * gaya
        a.vx -= ux
        a.vy -= uy
        b.vx += ux
        b.vy += uy
      }
    }

    // pegas pada garis
    for (const g of garis) {
      const a = pos.get(g.a)
      const b = pos.get(g.b)
      const dx = b.x - a.x
      const dy = b.y - a.y
      const d = Math.hypot(dx, dy) || 1
      const selisih = (d - panjang) * tarik
      const ux = (dx / d) * selisih
      const uy = (dy / d) * selisih
      a.vx += ux
      a.vy += uy
      b.vx -= ux
      b.vy -= uy
    }

    // gravitasi + redaman
    for (const id of daftar) {
      const p = pos.get(id)
      p.vx += (lebar / 2 - p.x) * tengah
      p.vy += (tinggi / 2 - p.y) * tengah
      p.vx *= 0.82
      p.vy *= 0.82
      p.x += p.vx
      p.y += p.vy
      p.x = Math.max(40, Math.min(lebar - 40, p.x))
      p.y = Math.max(40, Math.min(tinggi - 40, p.y))
    }
  }

  return pos
}