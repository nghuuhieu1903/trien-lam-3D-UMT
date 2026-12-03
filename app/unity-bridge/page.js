'use client';

import { Suspense } from 'react';
import dynamic from 'next/dynamic';
import { useSearchParams } from 'next/navigation';

const UnityBridge = dynamic(() => import('@/components/UnityBridge'), { ssr: false });

function UnityBridgeBody() {
  const room = useSearchParams().get('room');
  return <UnityBridge initialRoomId={room} />;
}

export default function UnityBridgePage() {
  return (
    <Suspense fallback={null}>
      <UnityBridgeBody />
    </Suspense>
  );
}
