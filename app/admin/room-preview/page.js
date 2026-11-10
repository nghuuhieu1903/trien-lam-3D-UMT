'use client';

import { Suspense } from 'react';
import dynamic from 'next/dynamic';
import { useSearchParams } from 'next/navigation';
import RoomPreview from '@/components/admin/RoomPreview';
import AdminGate from '@/components/admin/AdminGate';

// three.js chỉ chạy trên trình duyệt → tắt render phía server
const CampusWorld3D = dynamic(() => import('@/components/CampusWorld3D'), { ssr: false });

const ID_RE = /^[A-Za-z0-9_-]+$/;

function PreviewBody() {
  const raw = useSearchParams().get('id');
  const id = raw && ID_RE.test(raw) ? raw : null;

  if (!id) {
    return (
      <main className="min-h-screen flex items-center justify-center bg-surface-muted p-6">
        <p className="bg-surface rounded-card shadow-xl px-6 py-4 text-sm font-semibold text-fg" role="status">
          Thiếu mã phòng. Mở trang này dạng /admin/room-preview?id=tên-phòng.
        </p>
      </main>
    );
  }

  return (
    <main className="h-screen flex flex-col md:flex-row bg-surface overflow-hidden">
      <div className="relative h-1/2 md:h-full md:w-1/2 shrink-0">
        <CampusWorld3D key={id} previewRoomId={id} />
      </div>
      <div className="flex-1 min-h-0 overflow-y-auto border-t md:border-t-0 md:border-l border-line">
        <RoomPreview id={id} />
      </div>
    </main>
  );
}

export default function RoomPreviewPage() {
  return (
    <AdminGate>
      <Suspense fallback={null}>
        <PreviewBody />
      </Suspense>
    </AdminGate>
  );
}
