import { LICENSE_INFO, THIRD_PARTY_NOTICES, copyrightLine } from '@/lib/license';

export const metadata = {
  title: `Giấy phép – ${LICENSE_INFO.product}`,
  description: `Bản quyền và giấy phép sử dụng ${LICENSE_INFO.product}`,
};

// Trang công khai: giấy phép độc quyền UMT (theo file LICENSE) và ghi nguồn thành phần bên thứ ba.
export default function LicensePage() {
  return (
    <main className="min-h-dvh bg-surface-muted px-4 py-10 font-sans text-fg">
      <article className="mx-auto max-w-3xl space-y-8 rounded-card border border-line bg-surface p-6 shadow-lg md:p-10">
        <header className="space-y-4 border-b border-line pb-6">
          <img src="/panos/umt-logo.png" alt={`Logo ${LICENSE_INFO.short}`} className="h-12 w-auto md:h-14" />
          <h1 className="text-2xl font-extrabold text-primary-strong md:text-3xl">Bản quyền &amp; giấy phép</h1>
          <p className="text-sm text-fg-secondary">{LICENSE_INFO.product}</p>
        </header>

        <section className="space-y-3">
          <h2 className="text-lg font-bold text-fg">Chủ sở hữu</h2>
          <p className="font-semibold">{copyrightLine()}</p>
          <p className="text-sm text-fg-secondary">{LICENSE_INFO.ownerEn}</p>
          <p className="leading-relaxed text-fg-secondary">{LICENSE_INFO.summary}</p>
          <p className="text-sm text-fg-muted">
            Mã giấy phép (SPDX): <code className="rounded-control bg-surface-muted px-1.5 py-0.5">{LICENSE_INFO.spdx}</code>
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="text-lg font-bold text-fg">Thành phần bên thứ ba</h2>
          <p className="text-sm text-fg-secondary">Các thành phần dưới đây tuân theo giấy phép gốc của tác giả.</p>
          <ul className="divide-y divide-line rounded-control border border-line">
            {THIRD_PARTY_NOTICES.map((n) => (
              <li key={n.name} className="flex flex-col gap-1 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
                <span className="font-semibold">{n.name}</span>
                <a href={n.url} target="_blank" rel="noopener noreferrer" className="text-sm text-primary hover:underline">
                  {n.license}
                </a>
              </li>
            ))}
          </ul>
        </section>

        <footer className="border-t border-line pt-6">
          <a href="/" className="inline-flex min-h-touch items-center rounded-control bg-primary px-5 font-bold text-primary-foreground hover:bg-primary-hover">
            ← Về trang tham quan
          </a>
        </footer>
      </article>
    </main>
  );
}
