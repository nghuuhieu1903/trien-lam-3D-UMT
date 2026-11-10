'use client';

import { Suspense, useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import { useSearchParams } from 'next/navigation';

// three.js chỉ chạy trên trình duyệt → tắt render phía server
const CampusWorld3D = dynamic(() => import('@/components/CampusWorld3D'), { ssr: false });
const VirtualTour = dynamic(() => import('@/components/VirtualTour'), { ssr: false });

function Tour() {
  const params = useSearchParams();
  const draft = params.get('draft') === '1'; // ?draft=1: xem thử bản nháp nếu đã đăng nhập
  const floorId = params.get('floor') || undefined; // ?floor=<id>: mở đúng tầng này
  // '3d' = mô hình hoạt hình đi lại được; '360' = xem ảnh 360° thật của một điểm
  const [view, setView] = useState({ mode: '3d', nodeId: null });
  const playerStateRef = useRef(null); // nhớ chỗ đứng trong mô hình 3D khi quay lại từ ảnh 360°

  return (
    <main className="w-screen h-screen overflow-hidden">
      {view.mode === '3d' ? (
        <CampusWorld3D playerStateRef={playerStateRef} floorId={floorId} draft={draft} onOpen360={(nodeId) => setView({ mode: '360', nodeId })} />
      ) : (
        <VirtualTour initialNodeId={view.nodeId} onBack={() => setView({ mode: '3d', nodeId: null })} />
      )}
    </main>
  );
}

export default function HomePage() {
  return (
    <Suspense fallback={null}>
      <Tour />
    </Suspense>
  );
}
