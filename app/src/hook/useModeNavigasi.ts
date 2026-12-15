import { useEffect } from 'react'

/**
 * Menandai mode navigasi Android (gesture atau 3 tombol) di `<html>`.
 *
 * Kenapa perlu: di mode gesture, area bawah layar hanya memuat batang gestur
 * yang tipis, sehingga bilah tab yang menempel 8px di atasnya terlihat terlalu
 * mepet ke tepi. Di mode 3 tombol, inset-nya lebih besar dan 8px sudah pas.
 *
 * CSS tidak punya cara membedakan keduanya, jadi diukur: inset aman bawah pada
 * mode gesture sekitar 24px, sedangkan 3 tombol sekitar 48px. Diukur sekali
 * saat dipasang dan setiap kali ukuran layar berubah (rotasi, lipat).
 *
 * PENTING: sebagian WebView Android melaporkan inset 0 walau `viewport-fit=cover`
 * sudah dipasang (terbukti di perangkat Kaka: bilah tab tetap menempel ke bawah).
 * Karena itu keadaan "tanpa" TIDAK dianggap desktop - ia diperlakukan sama
 * seperti gesture, dengan jarak yang cukup untuk batang gestur.
 */
export function useModeNavigasi() {
  useEffect(() => {
    const ukur = () => {
      const pengukur = document.createElement('div')
      pengukur.style.cssText =
        'position:fixed;left:0;bottom:0;width:0;height:0;visibility:hidden;' +
        'pointer-events:none;padding-bottom:env(safe-area-inset-bottom, 0px)'
      document.body.appendChild(pengukur)
      const inset = parseFloat(getComputedStyle(pengukur).paddingBottom) || 0
      pengukur.remove()

      const akar = document.documentElement
      if (inset >= 36) akar.dataset.nav = 'tombol'
      else if (inset > 0) akar.dataset.nav = 'gesture'
      else akar.dataset.nav = 'tanpa'

      /* Disimpan untuk memeriksa dari jauh kalau tampilan masih meleset. */
      akar.dataset.insetBawah = String(Math.round(inset))
    }

    ukur()
    window.addEventListener('resize', ukur)
    window.addEventListener('orientationchange', ukur)
    return () => {
      window.removeEventListener('resize', ukur)
      window.removeEventListener('orientationchange', ukur)
    }
  }, [])
}