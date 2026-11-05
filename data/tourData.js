/*
 * DỮ LIỆU TOUR 360° – đặt theo sơ đồ mặt bằng tầng trệt (public/panos/so-do.jpg)
 *
 * mapPos   : vị trí trạm trên sơ đồ, tính theo % chiều ngang (x) và chiều dọc (y) của ảnh sơ đồ.
 *            Phòng nằm ngoài sơ đồ (Tuyển sinh, UMT+ Shop, Lầu 8…) được đặt ở ngay cửa dẫn vào phòng đó.
 * heading  : hướng trên sơ đồ (độ, 0 = phía trên sơ đồ, 90 = bên phải, theo chiều kim đồng hồ)
 *            mà mặt ảnh pano_f.jpg đang nhìn tới. Có heading thì:
 *              - quạt "hướng nhìn" trên sơ đồ xoay đúng theo camera
 *              - hotspot không ghi yaw sẽ TỰ TÍNH hướng theo vị trí trạm đích trên sơ đồ
 *            null = chưa biết (phòng ở tầng khác) → không vẽ quạt hướng nhìn.
 * spot3D   : vị trí điểm tròn phát sáng trong mô hình 3D hoạt hình (toạ độ px giống index.html cũ, 1m ≈ 23px).
 *            Phòng nằm trong khối nhà kín thì điểm đặt ngay trước cửa phòng.
 * description: đoạn giới thiệu hiện trong bảng ảnh thật khi bấm vào điểm (BẢN NHÁP – nên viết lại).
 * hotspots : nút chuyển trạm. yaw/pitch tính bằng độ:
 *              yaw 0 = giữa ảnh pano_f, 90 = pano_r (bên phải), 180 = pano_b, -90 = pano_l
 *              pitch âm = nhìn xuống sàn.
 *            Bật nút ⌖ (chế độ đo) rồi click lên ảnh để lấy yaw/pitch chính xác.
 *
 * LƯU Ý: heading và yaw của các phòng hiện là ƯỚC LƯỢNG từ ảnh và sơ đồ – nên đi một vòng bằng
 * chế độ đo để chỉnh lại cho khớp thực tế.
 */

export const TOUR_DATA = {
  logos: {
    primary: '/panos/logo-primary.png',
    secondary: '/panos/logo-secondary.png',
  },
  floorplan: {
    image: '/panos/so-do.jpg',
    aspect: 1600 / 1590, // rộng / cao của ảnh sơ đồ
    labels: [], // chữ thêm lên sơ đồ lớn (ảnh sơ đồ đã có sẵn LỐI VÀO, SÂN KHẤU CHÍNH, BOOK STORE)
  },
  startNodeId: 'sanh2',
  // Linh vật trong mô hình 3D. Chép file vào public/models/mascot.glb là tự dùng (không có file → nhân vật áo đỏ mặc định).
  mascot: {
    url: '/models/mascot.glb',
    height: 1.8, // chiều cao hiển thị (m) – model to nhỏ cỡ nào cũng tự co giãn về đúng số này
    rotationDeg: 0, // nếu linh vật đi giật lùi / đi ngang thì đổi thành 180 hoặc 90 / -90
  },
  nodes: [
    /* ---------------- TẦNG TRỆT (đứng trong sảnh, có trên sơ đồ) ---------------- */
    {
      id: 'sanh2',
      label3D: 'bottom', // vị trí nhãn so với chấm trên bản đồ của mô hình 3D
      spot3D: [380, 1300], // vị trí điểm tham quan trong mô hình 3D (toạ độ px của sơ đồ trong index.html cũ)
      description: 'Sảnh chính tầng trệt với khán đài UMT Library – nơi sinh viên ngồi học, gặp gỡ và tổ chức sự kiện. Bên cạnh là UMT Bookstore và dãy lightbox giới thiệu các ngành đào tạo.',
      name: 'Sảnh chính – Cầu thang UMT Library',
      category: 'Tầng trệt',
      folder: '/panos/sanh2',
      mapPos: { x: 23.6, y: 81.5 },
      heading: 45, // pano_f nhìn thẳng vào khán đài (hướng Đông Bắc trên sơ đồ)
      initialYaw: 0,
      hotspots: [
        { targetId: 'coffee', label: 'Khu Coffee' },
        { targetId: 'sanh1', label: 'Hành lang ONE UMT Hub' },
        { targetId: 'tuyensinh', label: 'Phòng Tuyển sinh' },
        { targetId: 'sanh3', label: 'Sảnh UMT+ Shop' },
      ],
    },
    {
      id: 'coffee',
      label3D: 'top', // vị trí nhãn so với chấm trên bản đồ của mô hình 3D
      spot3D: [760, 430], // vị trí điểm tham quan trong mô hình 3D (toạ độ px của sơ đồ trong index.html cũ)
      description: 'Khu Coffee cạnh vách kính phía Bắc: quầy pha chế, bàn ghế nhiều màu và sofa để sinh viên nghỉ ngơi, làm việc nhóm giữa các giờ học.',
      name: 'Khu Coffee',
      category: 'Tầng trệt',
      folder: '/panos/coffee',
      mapPos: { x: 41, y: 22 },
      heading: 30,
      initialYaw: 0,
      hotspots: [
        { targetId: 'sanh2', label: 'Về sảnh chính' },
        { targetId: 'sanh1', label: 'Hành lang ONE UMT Hub' },
        { targetId: 'thuvien', label: 'Thư viện – Phòng sách' },
        { targetId: 'phonghoc', label: 'Thang máy ↑ Lầu 8' },
      ],
    },

    /* ---------------- PHÒNG (vào từ tầng trệt) ---------------- */
    {
      id: 'sanh1',
      label3D: 'left', // vị trí nhãn so với chấm trên bản đồ của mô hình 3D
      spot3D: [850, 780], // vị trí điểm tham quan trong mô hình 3D (toạ độ px của sơ đồ trong index.html cũ)
      description: 'Hành lang dẫn vào ONE UMT Hub, có các phòng kính tiếp đón phụ huynh, học sinh và tư vấn riêng.',
      name: 'Hành lang ONE UMT Hub',
      category: 'Khối ONE UMT Hub',
      folder: '/panos/sanh1',
      mapPos: { x: 55, y: 42 },
      heading: 280,
      initialYaw: 0,
      hotspots: [
        { targetId: 'hub', label: 'Vào Phòng ONE UMT Hub', yaw: 180, pitch: -6 },
        { targetId: 'sanh2', label: 'Ra sảnh chính', yaw: 90, pitch: -6 },
        { targetId: 'coffee', label: 'Đi tới Khu Coffee', yaw: -90, pitch: -6 },
      ],
    },
    {
      id: 'hub',
      label3D: 'right', // vị trí nhãn so với chấm trên bản đồ của mô hình 3D
      spot3D: [1160, 780], // vị trí điểm tham quan trong mô hình 3D (toạ độ px của sơ đồ trong index.html cũ)
      description: 'ONE UMT Hub – trung tâm hỗ trợ sinh viên một cửa: thủ tục học vụ, tư vấn và giải đáp thắc mắc.',
      name: 'Phòng ONE UMT Hub',
      category: 'Khối ONE UMT Hub',
      folder: '/panos/hub',
      mapPos: { x: 75, y: 38 },
      heading: 182,
      initialYaw: 0,
      hotspots: [{ targetId: 'sanh1', label: 'Ra hành lang', yaw: 83, pitch: -8 }],
    },
    {
      id: 'thuvien',
      label3D: 'left', // vị trí nhãn so với chấm trên bản đồ của mô hình 3D
      spot3D: [700, 818], // vị trí điểm tham quan trong mô hình 3D (toạ độ px của sơ đồ trong index.html cũ)
      description: 'Phòng sách của thư viện với kệ sách bao quanh, bàn đọc và góc sofa yên tĩnh.',
      name: 'Thư viện – Phòng sách',
      category: 'Khối Thư viện',
      folder: '/panos/thuvien',
      mapPos: { x: 40, y: 57 },
      mapLabel: 'top', // nhãn trên sơ đồ lớn đặt phía trên chấm (tránh đè nhãn Thư viện UMT)
      heading: 210,
      initialYaw: 0,
      hotspots: [
        { targetId: 'coffee', label: 'Ra Khu Coffee', yaw: 150, pitch: -8 },
        { targetId: 'thuvien2', label: 'Sang Thư viện UMT', yaw: -150, pitch: -8 },
      ],
    },
    {
      id: 'thuvien2',
      label3D: 'right', // vị trí nhãn so với chấm trên bản đồ của mô hình 3D
      spot3D: [880, 818], // vị trí điểm tham quan trong mô hình 3D (toạ độ px của sơ đồ trong index.html cũ)
      description: 'Không gian Thư viện UMT với trần lam gỗ, thảm xanh và khu bàn học rộng cho sinh viên tự học.',
      name: 'Thư viện UMT',
      category: 'Khối Thư viện',
      folder: '/panos/thuvien2',
      mapPos: { x: 57, y: 61 },
      heading: null,
      initialYaw: 0,
      hotspots: [
        { targetId: 'thuvien', label: 'Về Phòng sách', yaw: 0, pitch: -8 },
        { targetId: 'coffee', label: 'Ra Khu Coffee', yaw: 180, pitch: -8 },
      ],
    },
    {
      id: 'tuyensinh',
      label3D: 'right', // vị trí nhãn so với chấm trên bản đồ của mô hình 3D
      spot3D: [1035, 1545], // vị trí điểm tham quan trong mô hình 3D (toạ độ px của sơ đồ trong index.html cũ)
      description: 'Phòng Tuyển sinh – nơi tư vấn ngành học, hồ sơ xét tuyển và học bổng cho thí sinh và phụ huynh.',
      name: 'Phòng Tuyển sinh',
      category: 'Cửa tường Nam',
      folder: '/panos/tuyensinh',
      mapPos: { x: 64.5, y: 96 },
      heading: 64,
      initialYaw: 0,
      hotspots: [{ targetId: 'sanh2', label: 'Ra sảnh chính', yaw: -64, pitch: -6 }],
    },
    {
      id: 'sanh3',
      label3D: 'left', // vị trí nhãn so với chấm trên bản đồ của mô hình 3D
      spot3D: [740, 1545], // vị trí điểm tham quan trong mô hình 3D (toạ độ px của sơ đồ trong index.html cũ)
      description: 'Sảnh thang máy và cửa hàng UMT+ Shop bán đồ lưu niệm, đồng phục của trường.',
      name: 'Sảnh UMT+ Shop',
      category: 'Cửa tường Nam',
      folder: '/panos/sanh3',
      mapPos: { x: 46, y: 96 },
      heading: 188,
      initialYaw: 0,
      hotspots: [
        { targetId: 'sanh2', label: 'Về sảnh chính', yaw: 172, pitch: -6 },
        { targetId: 'tuyensinh', label: 'Phòng Tuyển sinh', yaw: 90, pitch: -6 },
      ],
    },
    {
      id: 'phonghoc',
      label3D: 'top', // vị trí nhãn so với chấm trên bản đồ của mô hình 3D
      spot3D: [200, 695], // vị trí điểm tham quan trong mô hình 3D (toạ độ px của sơ đồ trong index.html cũ)
      description: 'Đi thang máy ở tường Tây Bắc lên lầu 8: phòng học lớn với máy chiếu, bảng trắng và bàn ghế cho lớp đông sinh viên.',
      name: 'Phòng học lớn – Lầu 8',
      category: 'Lầu 8 (thang máy tường Tây Bắc)',
      folder: '/panos/phonghoc',
      mapPos: { x: 12, y: 41 },
      heading: null,
      initialYaw: 0,
      hotspots: [{ targetId: 'coffee', label: 'Thang máy ↓ Tầng trệt', yaw: 95, pitch: -5 }],
    },
  ],
};

/* ---------------- Hàm tiện ích ---------------- */

export const getNode = (id) => TOUR_DATA.nodes.find((n) => n.id === id);

/** Chuẩn hoá góc về khoảng (-180, 180] */
export const normDeg = (d) => {
  let a = ((d % 360) + 360) % 360;
  return a > 180 ? a - 360 : a;
};

/** Hướng (độ, 0 = phía trên sơ đồ, theo chiều kim đồng hồ) từ điểm a tới điểm b trên sơ đồ */
export const bearingOnMap = (a, b) => {
  const k = TOUR_DATA.floorplan.aspect; // đổi % sang cùng một đơn vị
  const dx = (b.x - a.x) * k;
  const dy = b.y - a.y;
  return (Math.atan2(dx, -dy) * 180) / Math.PI;
};

/** Hotspot đã có đủ yaw/pitch/label (tự tính yaw theo sơ đồ nếu không ghi) */
export const resolveHotspots = (node) =>
  (node.hotspots || [])
    .map((h) => {
      const target = getNode(h.targetId);
      if (!target) return null;
      let yaw = h.yaw;
      if (yaw == null) {
        yaw = node.heading != null ? normDeg(bearingOnMap(node.mapPos, target.mapPos) - node.heading) : 0;
      }
      return { ...h, yaw, pitch: h.pitch ?? -8, label: h.label ?? target.name };
    })
    .filter(Boolean);

/** Ảnh chụp thường của trạm: mặc định dùng 4 mặt ngang của cubemap (mỗi mặt là ảnh góc 90°) */
export const getPhotos = (node) =>
  node.photos2D ?? [
    { title: `${node.name} – hướng chính`, url: `${node.folder}/pano_f.jpg` },
    { title: `${node.name} – bên phải`, url: `${node.folder}/pano_r.jpg` },
    { title: `${node.name} – phía sau`, url: `${node.folder}/pano_b.jpg` },
    { title: `${node.name} – bên trái`, url: `${node.folder}/pano_l.jpg` },
  ];
