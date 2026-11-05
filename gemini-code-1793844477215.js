export const TOUR_DATA = {
  logos: {
    primary: '/panos/GUIDE LOGO 2022 [Recovered]-02.png',
    secondary: '/panos/GUIDE LOGO 2022 [Recovered]-27.png',
  },
  nodes: [
    {
      id: 'hub',
      name: 'Khu vực Hub Trung Tâm',
      category: 'Khu sinh hoạt chung',
      folder: '/panos/Hub',
      thumb: '/panos/Hub/thumb.jpg',
      // Tọa độ % hiển thị trên bản đồ Minimap tự vẽ
      mapPos: { x: 50, y: 55 },
      // Các mũi tên di chuyển sang trạm khác (vector 3D: x, y, z)
      hotspots: [
        { targetId: 'coffee', label: 'Đi tới Khu Coffee', position: [380, -35, -220] },
        { targetId: 'studio8', label: 'Vào Phòng thu 8', position: [-320, -25, -300] },
      ],
      // Danh sách ảnh chụp 2D thường (trừ ảnh 360) để hiển thị ở Gallery của trạm này
      photos2D: [
        { title: 'Góc nhìn tổng quan Hub', url: '/panos/Hub/preview.jpg' },
        { title: 'Không gian làm việc nhóm', url: '/panos/GUIDE LOGO 2022 [Recovered]-02.png' },
      ]
    },
    {
      id: 'coffee',
      name: 'Khu vực Coffee Lounge',
      category: 'Tiện ích & Giải trí',
      folder: '/panos/Coffee',
      thumb: '/panos/Coffee/thumb.jpg',
      mapPos: { x: 80, y: 30 },
      hotspots: [
        { targetId: 'hub', label: 'Quay lại Hub Trung Tâm', position: [-360, -40, 240] },
        { targetId: 'studio8', label: 'Đi tới Phòng thu 8', position: [200, -30, -390] },
      ],
      photos2D: [
        { title: 'Quầy pha chế Coffee', url: '/panos/Coffee/preview.jpg' },
      ]
    },
    {
      id: 'studio8',
      name: 'Phòng thu 8 (Studio 8)',
      category: 'Khu thực hành chuyên môn',
      // Lưu ý: Tên thư mục giữ nguyên theo file nén của bạn, hoặc bạn có thể đổi tên thư mục thành 'Phong-thu-8' cho gọn
      folder: '/panos/Ph ng h u 8',
      thumb: '/panos/Coffee/thumb.jpg', // Thay bằng '/panos/Ph ng h u 8/thumb.jpg' nếu có
      mapPos: { x: 22, y: 35 },
      hotspots: [
        { targetId: 'hub', label: 'Ra sảnh Hub Trung Tâm', position: [340, -30, 260] },
      ],
      photos2D: [
        { title: 'Thiết bị phòng thu', url: '/panos/GUIDE LOGO 2022 [Recovered]-27.png' },
      ]
    }
  ]
};