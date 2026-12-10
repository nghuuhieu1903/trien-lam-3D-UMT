'use client';

import { Suspense, useEffect, useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import { useSearchParams } from 'next/navigation';

// three.js chỉ chạy trên trình duyệt → tắt render phía server
// Khung chờ khi đang tải mã tour (thay vì màn trắng)
const TourLoading = () => (
  <div className="flex h-dvh w-screen items-center justify-center bg-sky">
    <p className="rounded-card bg-surface px-6 py-4 text-sm font-semibold text-fg shadow-xl" role="status">Đang tải tour 3D…</p>
  </div>
);
const CampusWorld3D = dynamic(() => import('@/components/CampusWorld3D'), { ssr: false, loading: TourLoading });
const VirtualTour = dynamic(() => import('@/components/VirtualTour'), { ssr: false, loading: TourLoading });

function Tour() {
  const params = useSearchParams();
  const draft = params.get('draft') === '1'; // ?draft=1: xem thử bản nháp nếu đã đăng nhập
  const urlFloor = params.get('floor') || undefined; // ?floor=<id>: mở đúng tầng này
  // '3d' = mô hình hoạt hình đi lại được; '360' = xem ảnh 360° thật của một điểm
  const [view, setView] = useState({ mode: '3d', nodeId: null });
  const playerStateRef = useRef(null); // nhớ tầng + chỗ đứng trong mô hình 3D khi quay lại từ ảnh 360°
  // Tầng đang đứng lúc rời sang ảnh 360° (có thể đã đi thang máy khác ?floor=); đổi ?floor= thì bỏ.
  const [returnFloor, setReturnFloor] = useState(undefined);
  useEffect(() => { setReturnFloor(undefined); }, [urlFloor]);

  const open360 = (nodeId) => {
    setReturnFloor(playerStateRef.current?.floorId);
    setView({ mode: '360', nodeId });
  };

  return (
    <main className="w-screen h-dvh overflow-hidden">
      {view.mode === '3d' ? (
        <CampusWorld3D playerStateRef={playerStateRef} floorId={returnFloor ?? urlFloor} draft={draft} onOpen360={open360} />
      ) : (
        <VirtualTour initialNodeId={view.nodeId} draft={draft} onBack={() => setView({ mode: '3d', nodeId: null })} />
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
