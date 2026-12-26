/** Tipe minimum API ekstensi yang dipakai jendela ekstensi SIMPUL. */
declare namespace chrome {
  namespace runtime {
    const lastError: { message?: string } | undefined
    function sendMessage(pesan: unknown, balas?: (jawab: any) => void): void
    function sendNativeMessage(host: string, pesan: unknown, balas: (jawab: any) => void): void
    const onMessage: { addListener(fn: (...a: any[]) => void): void }
  }
  namespace tabs {
    function query(q: Record<string, unknown>, cb: (t: any[]) => void): void
    function sendMessage(tabId: number, pesan: unknown, cb?: (jawab: any) => void): void
  }
  namespace storage {
    namespace local {
      function get(kunci: string | string[] | null): Promise<Record<string, unknown>>
      function set(nilai: Record<string, unknown>): Promise<void>
    }
  }
}
