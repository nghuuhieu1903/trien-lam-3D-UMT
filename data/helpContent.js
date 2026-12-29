// Nội dung trợ giúp hiện trên web: TOUR_HELP cho khách tham quan, ADMIN_HELP cho người quản trị.
// Tên nút, tên mục viết trong [[ ]] phải đúng chữ trên giao diện (tests/help/helpContent.test.js kiểm tra).
// steps: các bước theo thứ tự, img là tên ảnh trong public/help (chụp lại bằng scripts/help-shots.mjs khi đổi giao diện); keys: [phím hoặc thao tác, tác dụng]; faqs: điều hay bị hiểu lầm.

export const TOUR_HELP = [
  {
    id: 'move',
    label: 'Di chuyển',
    steps: [
      { img: 'move-1', text: 'Khi mới vào, chọn nhân vật rồi bấm [[Đi tham quan]].' },
      { img: 'move-2', text: 'Các nút ở góc trên, từ trái sang: hướng dẫn, âm thanh, góc nhìn và menu.' },
    ],
    keys: [
      ['Điện thoại', 'Kéo cần tròn ở góc trái để đi, vuốt màn hình để nhìn quanh'],
      ['W A S D hoặc phím mũi tên', 'Đi lại, giữ thêm Shift để chạy'],
      ['Bấm chuột lên sàn', 'Đi tới chỗ đó'],
      ['Kéo chuột', 'Nhìn xung quanh'],
      ['Cuộn chuột', 'Phóng to, thu nhỏ'],
      ['E hoặc Enter', 'Xem tranh, đọc điểm thông tin, ngồi xuống, đứng lên'],
      ['V', 'Đổi góc nhìn'],
      ['M', 'Mở bản đồ'],
      ['H', 'Mở bảng hướng dẫn này'],
      ['Esc', 'Đóng cửa sổ đang mở'],
    ],
    faqs: [
      { q: 'Tôi bấm phím mà nhân vật không đi?', a: 'Hãy đóng bảng đang mở trước, rồi bấm một lần vào khung cảnh 3D và thử lại. Nếu đang gõ tiếng Việt, hãy chuyển bộ gõ sang tiếng Anh.' },
      { q: 'Nhân vật bị kẹt hoặc đi lạc thì làm sao?', a: 'Bấm [[MAP VIEW]] ở giữa cạnh dưới, rồi bấm tên khu vực. Bạn sẽ được đưa thẳng tới đó.' },
      { q: 'Vì sao tôi không còn thấy nhân vật của mình?', a: 'Bạn đang ở góc nhìn từ mắt nhân vật. Nhấn V hoặc bấm nút góc nhìn ở góc trên bên phải để đổi lại.' },
    ],
  },
  {
    id: 'places',
    label: 'Đến nơi muốn xem',
    steps: [
      { img: 'places-1', text: 'Bấm [[MAP VIEW]] ở giữa cạnh dưới màn hình.' },
      { img: 'places-2', text: 'Bấm tên khu vực để đến ngay. Chấm đỏ là vị trí của bạn.' },
      { img: 'places-3', text: 'Muốn sang tầng khác, bấm tên tầng trên bản đồ hoặc trong menu ba gạch. Bạn cũng có thể đi vào cabin thang máy và chọn số tầng.' },
      { img: 'places-4', text: 'Nếu có nút [[Hành trình gợi ý]], bấm vào để nhân vật tự dẫn bạn đi qua từng trạm.' },
    ],
    faqs: [
      { q: 'Vì sao có tầng bấm không được?', a: 'Tầng ghi [[Sắp mở]] chưa đón khách. Đây không phải lỗi, bạn hãy chọn tầng khác.' },
      { q: 'Tôi không thấy nút Hành trình gợi ý?', a: 'Nút này chỉ hiện khi nhà trường đã tạo hành trình. Bạn vẫn có thể tự đi hoặc dùng bản đồ.' },
      { q: 'Hành trình đang chạy thì tự dừng?', a: 'Khi bạn tự di chuyển, hành trình sẽ tạm dừng để nhường quyền điều khiển. Bấm [[Tiếp tục]] để đi tiếp.' },
    ],
  },
  {
    id: 'exhibits',
    label: 'Xem tranh, bình luận',
    steps: [
      { img: 'visit-1', text: 'Đến gần khung ảnh rồi nhấn E, hoặc bấm thẳng vào ảnh.' },
      { img: 'visit-2', text: 'Bấm [[Thích]] để thả tim, bấm lần nữa để bỏ thích.' },
      { img: 'visit-3', text: 'Muốn bình luận, viết cảm nhận rồi bấm [[Gửi]]. Tên không bắt buộc.' },
    ],
    faqs: [
      { q: 'Ai đọc được bình luận của tôi?', a: 'Mọi người xem ảnh đó đều đọc được ngay. Vui lòng không ghi số điện thoại, email hay thông tin cá nhân.' },
      { q: 'Tôi muốn sửa hoặc xoá bình luận đã gửi?', a: 'Khách không tự sửa hay xoá được. Hãy liên hệ nhà trường để được ẩn hoặc xoá giúp.' },
      { q: 'Tôi có cần đăng ký tài khoản không?', a: 'Không. Bạn xem, thả tim và bình luận mà không cần tài khoản.' },
    ],
  },
  {
    id: 'pano',
    label: 'Ảnh thật và ảnh 360°',
    steps: [
      { img: 'pano-1', text: 'Chọn một điểm tham quan trên bản đồ hoặc trong menu để xem ảnh chụp thật.' },
      { img: 'pano-2', text: 'Bấm [[Xem ảnh 360°]], rồi kéo chuột hoặc vuốt để nhìn quanh.' },
      { img: 'pano-3', text: 'Bấm mũi tên trong ảnh để sang nơi khác.' },
      { img: 'pano-4', text: 'Bấm [[Về mô hình 3D]] để quay lại đi dạo.' },
    ],
    faqs: [
      { q: 'Vì sao trong ảnh 360° tôi không đi lại được?', a: 'Ảnh 360° là ảnh chụp tại một điểm cố định, bạn chỉ xoay để nhìn quanh. Muốn đi lại tự do, bấm [[Về mô hình 3D]].' },
      { q: 'Vì sao mô hình 3D khác với ảnh thật?', a: 'Mô hình 3D là bản dựng để tham quan nên có chi tiết được giản lược. Muốn xem không gian thật, hãy mở ảnh 360°.' },
      { q: 'Hình cứ tự xoay?', a: 'Chế độ tự động xoay đang bật. Bấm nút hình mũi tên tròn ở thanh dưới để tắt.' },
      { q: 'Thanh "Click lên ảnh 360° để lấy hướng gắn hotspot" là gì?', a: 'Đó là công cụ đo dành cho người quản trị, khách không cần dùng. Bấm lại nút hình tâm ngắm ở thanh dưới để tắt.' },
    ],
  },
  {
    id: 'trouble',
    label: 'Khi gặp trục trặc',
    faqs: [
      { q: 'Trang tải lâu hoặc báo lỗi?', a: 'Lần đầu vào cần tải mô hình nên có thể lâu hơn. Nếu báo lỗi, kiểm tra mạng rồi bấm [[Thử lại]] hoặc tải lại trang.' },
      { q: 'Hình bị giật?', a: 'Đóng bớt tab và ứng dụng khác. Trên máy tính, bật tăng tốc phần cứng trong cài đặt trình duyệt.' },
      { q: 'Tôi không nghe thấy nhạc?', a: 'Trình duyệt chỉ cho phát nhạc sau khi bạn bấm vào trang. Hãy bấm vào màn hình một lần, rồi kiểm tra nút loa ở góc trên và âm lượng máy.' },
      { q: 'Màn hình không có hình 3D?', a: 'Hãy cập nhật trình duyệt hoặc mở bằng Chrome, Edge bản mới.' },
    ],
  },
];

export const ADMIN_LOGIN_HELP = {
  id: 'login',
  label: 'Đăng nhập',
  faqs: [
    { q: 'Tôi quên mật khẩu?', a: 'Trang này không có chức năng tự lấy lại mật khẩu. Hãy liên hệ bộ phận CNTT để đặt lại.' },
    { q: 'Báo "Sai quá nhiều lần, hãy thử lại sau"?', a: 'Nhập sai 5 lần thì bị khoá 15 phút. Chờ đủ thời gian rồi đăng nhập lại, không cần bấm thử liên tục.' },
    { q: 'Vì sao không có ô nhập tên đăng nhập?', a: 'Hệ thống dùng một mật khẩu quản trị chung, không có tài khoản riêng cho từng người.' },
    { q: 'Đang làm việc thì bị hỏi mật khẩu lại?', a: 'Phiên đăng nhập kéo dài 8 giờ. Đăng nhập ngay trên ô đó, phần đang sửa vẫn được giữ. Đừng tải lại trang.' },
  ],
};

export const ADMIN_HELP = [
  {
    id: 'start',
    label: 'Lưu nháp và Xuất bản',
    steps: [
      { img: 'start-1', text: 'Sửa nội dung, rồi bấm [[Lưu nháp]]. Lúc này khách chưa thấy gì thay đổi.' },
      { img: 'start-2', text: 'Mở bản xem thử để kiểm tra. Tour xem thử có dải chữ [[Bản nháp]].' },
      { img: 'start-3', text: 'Đạt yêu cầu thì bấm [[Xuất bản]]. Khách sẽ thấy nội dung mới.' },
      { img: 'start-4', text: 'Riêng [[Ảnh trưng bày]] không có bản nháp: bấm [[Lưu]] là khách thấy.' },
    ],
    faqs: [
      { q: 'Tôi đã lưu nháp mà khách không thấy?', a: 'Lưu nháp chỉ cất lại để xem thử. Bấm [[Xuất bản]], rồi tải lại trang tour. Dữ liệu có thể chậm khoảng 1 phút.' },
      { q: 'Xuất bản ở một màn hình có ảnh hưởng màn hình khác không?', a: 'Có. Bố cục tầng, Sửa phòng, Tầng & thang máy, Tour 360° và Giao diện & 3D dùng chung MỘT bản nháp. Bấm Xuất bản ở đâu cũng đưa toàn bộ bản nháp lên tour, kể cả phần người khác đang làm dở. Hãy báo nhau trước.' },
      { q: 'Báo "Có người vừa sửa, tải lại để xem"?', a: 'Người khác, hoặc chính bạn ở tab khác, đã lưu trước. Ghi lại phần đang sửa, tải bản mới nhất rồi sửa tiếp. Hệ thống chặn để hai người không ghi đè nhau.' },
      { q: 'Nút Lưu hoặc Xuất bản bị mờ?', a: 'Chưa có thay đổi để lưu, hoặc còn lỗi cần sửa. Xem danh sách lỗi trên màn hình.' },
    ],
  },
  {
    id: 'dashboard',
    label: 'Dashboard',
    screen: true,
    steps: [
      { img: 'dashboard-1', text: 'Chọn [[7 ngày]], [[30 ngày]] hoặc [[90 ngày]] để đổi khoảng thời gian của biểu đồ.' },
      { img: 'dashboard-2', text: 'Kéo xuống [[Hoạt động gần đây]] để xem và duyệt bình luận.' },
      { img: 'dashboard-3', text: 'Bấm [[Làm mới]] để lấy số liệu mới nhất, [[Xuất báo cáo CSV]] để tải báo cáo.' },
    ],
    faqs: [
      { q: 'Bình luận có chờ tôi duyệt mới hiện không?', a: 'Không. Bình luận của khách hiện công khai ngay khi gửi, nên cần kiểm tra thường xuyên.' },
      { q: 'Ẩn và Xoá bình luận khác nhau thế nào?', a: 'Ẩn thì khách không thấy nữa nhưng bạn hiện lại được. Xoá là mất vĩnh viễn.' },
      { q: 'Lượt xem, phiên và khách khác nhau thế nào?', a: 'Một khách có thể vào nhiều phiên, mỗi phiên có thể có nhiều lượt xem. Khách được đếm theo trình duyệt, nên một người dùng hai thiết bị sẽ tính là hai khách.' },
      { q: 'Đồng hồ ở khung Ảnh đang trưng bày đo gì?', a: 'Đồng hồ so số khung đã treo với số ảnh trong kho. Mức 100% không có nghĩa là mọi khung trong tour đều đã có ảnh. Muốn tìm khung trống, vào thẻ Treo ảnh.' },
    ],
  },
  {
    id: 'studio3d',
    label: 'Dựng 3D từ ảnh',
    screen: true,
    steps: [
      { img: 'studio3d-1', text: 'Chọn ít nhất một ảnh: sa bàn, ảnh 360° hoặc ảnh nội thất.' },
      { img: 'studio3d-2', text: 'Nhập tên phòng, mã phòng không dấu, tầng, kích thước và vị trí.' },
      { img: 'studio3d-3', text: 'Bỏ dấu [[Xuất bản lên Page ngay]] nếu muốn xem thử trước khi khách thấy.' },
      { img: 'studio3d-4', text: 'Bấm nút dựng 3D, chờ báo hoàn tất rồi bấm [[Mở xem trên Page]].' },
    ],
    faqs: [
      { q: 'Phòng dựng ra có giống hệt ảnh chụp không?', a: 'Không. Hệ thống tạo một phòng cơ bản theo kích thước và chủ đề bạn chọn. Ảnh nội thất chỉ được lưu làm tư liệu. Sau đó bạn chỉnh tiếp ở Sửa phòng.' },
      { q: 'Tôi lỡ ghi đè phòng cũ, có lấy lại được không?', a: 'Không lấy lại được bằng màn Sao lưu. Chỉ đánh dấu cho phép ghi đè khi chắc chắn muốn thay phòng.' },
      { q: 'Khách thấy phòng mới khi nào?', a: 'Nếu có đánh dấu Xuất bản lên Page ngay, khách thấy sau khi tải lại trang, chậm nhất khoảng 1 phút. Nếu không, phòng nằm trong bản nháp chờ bạn xuất bản.' },
    ],
  },
  {
    id: 'exhibits',
    label: 'Ảnh trưng bày',
    screen: true,
    steps: [
      { img: 'exhibits-1', text: 'Ở thẻ [[Kho ảnh]], chọn thư mục phòng rồi tải ảnh lên. Mỗi ảnh tối đa 10 MB.' },
      { img: 'exhibits-2', text: 'Bấm vào ảnh để điền tên, tác giả và mô tả, rồi bấm [[Lưu]].' },
      { img: 'exhibits-3', text: 'Sang thẻ [[Treo ảnh]], chọn tầng, khu vực và khung.' },
      { img: 'exhibits-4', text: 'Bấm [[Gắn ảnh này vào khung]], rồi bấm [[Lưu]].' },
    ],
    faqs: [
      { q: 'Tôi đã tải ảnh lên mà tour không có?', a: 'Ảnh mới chỉ nằm trong kho. Bạn cần sang thẻ Treo ảnh, gắn ảnh vào khung rồi bấm Lưu.' },
      { q: 'Xếp ảnh vào thư mục phòng thì ảnh có tự treo lên không?', a: 'Không. Thư mục chỉ để sắp xếp kho, không làm thay đổi những gì khách thấy.' },
      { q: 'Gỡ ảnh và xoá ảnh khác nhau thế nào?', a: '[[Gỡ ảnh]] chỉ lấy ảnh khỏi khung, ảnh vẫn còn trong kho. [[Xoá ảnh]] là xoá hẳn tệp, màn Sao lưu không lấy lại được.' },
      { q: 'Cắt ảnh có làm mất ảnh gốc không?', a: 'Không. Ảnh đã cắt được lưu thành ảnh mới có thêm chữ "(đã cắt)", ảnh gốc giữ nguyên.' },
      { q: 'Bấm Lưu ở thẻ Treo ảnh có đụng tới bản nháp không?', a: 'Chỉ đổi ảnh thì không. Nếu có thêm, dời hoặc xoá khung, nút Lưu sẽ xuất bản luôn cả bản nháp chung.' },
    ],
  },
  {
    id: 'layout',
    label: 'Bố cục tầng',
    screen: true,
    steps: [
      { img: 'layout-1', text: 'Chọn tầng, kéo phòng để dời, kéo tay nắm tròn để xoay.' },
      { img: 'layout-2', text: 'Đọc mục [[Cảnh báo]] bên phải và chỉnh nếu lối đi quá hẹp.' },
      { img: 'layout-3', text: 'Bấm [[Lưu nháp]], [[Xem thử 3D]], rồi [[Xuất bản]].' },
    ],
    faqs: [
      { q: 'Tôi bấm Delete, phòng có bị xoá mất không?', a: 'Không. Phòng chỉ rời khỏi tầng và nằm ở mục [[Phòng chưa đặt]]. Bạn đặt lại lúc nào cũng được.' },
      { q: 'Có cảnh báo thì có xuất bản được không?', a: 'Được, nhưng nên xem thử trước. Lối đi hẹp có thể làm khách không qua được.' },
      { q: 'Lỡ kéo sai thì làm sao?', a: 'Bấm [[Hoàn tác]]. Nếu đã xuất bản, vào màn Sao lưu để khôi phục bố cục cũ.' },
    ],
  },
  {
    id: 'rooms',
    label: 'Sửa phòng',
    screen: true,
    steps: [
      { img: 'rooms-1', text: 'Lọc theo tầng, rồi chọn phòng hoặc sảnh tầng cần sửa.' },
      { img: 'rooms-2', text: 'Chọn thẻ theo việc cần làm: [[Trực quan 3D & Thay hình]], [[Tường, cửa & khung ảnh]], [[Điểm thông tin 3D]] hoặc [[Đạo cụ & Vật liệu]].' },
      { img: 'rooms-3', text: 'Kiểm tra số lỗi và cảnh báo ở cột phải.' },
      { img: 'rooms-4', text: 'Bấm [[Lưu nháp]], [[Xem trong tour]], rồi [[Xuất bản]].' },
    ],
    keys: [
      ['Phím mũi tên', 'Dời 0,05 m, giữ Shift dời 0,25 m'],
      ['R', 'Xoay 45 độ'],
      ['Delete', 'Xoá hoặc ẩn vật đang chọn'],
      ['Giữ Alt khi kéo', 'Đặt tự do, không bám lưới'],
    ],
    faqs: [
      { q: 'Lỗi và cảnh báo khác nhau thế nào?', a: 'Còn lỗi thì không lưu được. Cảnh báo thì vẫn lưu được nhưng nên xem lại.' },
      { q: 'Nút Khôi phục mặc định làm gì?', a: 'Nút này bỏ TOÀN BỘ chỉnh sửa của phòng đang chọn, không chỉ thao tác vừa rồi.' },
      { q: 'Thêm khung ảnh ở đây rồi, ảnh nằm ở đâu?', a: 'Khung mới còn trống. Lưu nháp xong, vào Ảnh trưng bày, thẻ Treo ảnh để gắn ảnh. Khách chỉ thấy khung mới sau khi xuất bản.' },
    ],
  },
  {
    id: 'floors',
    label: 'Tầng & thang máy',
    screen: true,
    steps: [
      { img: 'floors-1', text: 'Sửa [[Tên tầng]], [[Số trên nút]] và ảnh sa bàn.' },
      { img: 'floors-2', text: 'Chọn trạng thái [[Mở]] để đón khách, hoặc [[Sắp mở]] để khoá tạm.' },
      { img: 'floors-3', text: 'Bấm [[Lưu nháp]], rồi [[Xuất bản]].' },
    ],
    faqs: [
      { q: 'Tôi thêm tầng mới mà khách không vào được?', a: 'Tầng mới luôn ở trạng thái Sắp mở. Đổi sang Mở rồi xuất bản.' },
      { q: 'Đổi ảnh sa bàn có làm phòng dời chỗ không?', a: 'Không. Ảnh sa bàn chỉ là hình nền của bản đồ. Nhưng chấm vị trí trên bản đồ có thể lệch so với ảnh mới, khi đó vào Bố cục tầng và dùng [[Chỉnh tỉ lệ sa bàn]].' },
    ],
  },
  {
    id: 'tour360',
    label: 'Tour 360°',
    screen: true,
    steps: [
      { img: 'tour360-1', text: 'Chọn một trạm hoặc bấm [[Thêm trạm]], rồi điền tên và phòng gắn trong 3D.' },
      { img: 'tour360-2', text: 'Tải ảnh toàn cảnh 360°, tối đa 25 MB.' },
      { img: 'tour360-3', text: 'Xoay đến góc đẹp, bấm [[Lấy góc nhìn hiện tại làm góc mở đầu]].' },
      { img: 'tour360-4', text: 'Bấm [[Đặt hotspot trên ảnh 360°]], rồi bấm vào ảnh để tạo lối sang trạm khác.' },
      { img: 'tour360-5', text: 'Bấm [[Lưu nháp]], [[Xem trong tour]], rồi [[Xuất bản]].' },
    ],
    faqs: [
      { q: 'Vì sao ảnh tải lên bị méo?', a: 'Ảnh cần là toàn cảnh 360° trải phẳng (equirectangular), chiều ngang gấp đôi chiều cao. Ảnh chụp thường hoặc ảnh panorama một phần sẽ bị méo.' },
      { q: 'Hotspot có tự tạo đường quay về không?', a: 'Không. Mỗi hotspot chỉ dẫn một chiều. Hãy mở trạm đích và đặt thêm một hotspot quay về, nếu không khách sẽ thiếu lối trở lại.' },
    ],
  },
  {
    id: 'settings',
    label: 'Giao diện & 3D',
    screen: true,
    steps: [
      { img: 'settings-1', text: 'Chọn thẻ: thương hiệu và âm thanh, ánh sáng, nhân vật hoặc hành trình tự động.' },
      { img: 'settings-2', text: 'Chỉnh nội dung, rồi bấm [[Lưu nháp]] và [[Xem trong tour]].' },
      { img: 'settings-3', text: 'Bấm [[Xuất bản]] để áp dụng cho khách.' },
    ],
    faqs: [
      { q: 'Tôi đã bật tự phát nhạc mà vào tour không nghe?', a: 'Trình duyệt chặn âm thanh cho tới khi khách bấm vào trang lần đầu. Đây là quy định của trình duyệt, không phải lỗi.' },
      { q: 'Vì sao khách không thấy nút Hành trình gợi ý?', a: 'Cần có ít nhất một điểm dừng trong hành trình và đã xuất bản.' },
      { q: 'Nút đổi nền sáng, tối ở góc trên có đổi giao diện tour không?', a: 'Không. Nút đó chỉ đổi trang quản trị trên máy của bạn.' },
    ],
  },
  {
    id: 'backups',
    label: 'Sao lưu',
    screen: true,
    steps: [
      { img: 'backups-1', text: 'Tìm đúng loại dữ liệu và thời điểm cần quay lại.' },
      { img: 'backups-2', text: 'Bấm [[Khôi phục]] và xác nhận.' },
      { img: 'backups-3', text: 'Mở tour để kiểm tra kết quả.' },
    ],
    faqs: [
      { q: 'Sao lưu có lấy lại được ảnh đã xoá không?', a: 'Không. Sao lưu chỉ giữ thông tin và cách bố trí, không giữ tệp ảnh, nhạc hay mô hình.' },
      { q: 'Khôi phục xong có cần xuất bản không?', a: 'Không cần với các mục "đã xuất bản": khách thấy ngay, và phần tương ứng trong bản nháp cũng bị thay. Hãy cân nhắc trước khi bấm.' },
      { q: 'Vì sao không thấy bản từ tuần trước?', a: 'Mỗi loại chỉ giữ 10 bản gần nhất. Cần bản cũ hơn, hãy hỏi bộ phận CNTT.' },
    ],
  },
  {
    id: 'password',
    label: 'Đổi mật khẩu',
    screen: true,
    steps: [
      { img: 'password-1', text: 'Nhập mật khẩu hiện tại, rồi nhập mật khẩu mới hai lần. Mật khẩu mới có ít nhất 8 ký tự.' },
      { img: 'password-2', text: 'Bấm [[Đổi mật khẩu]].' },
    ],
    faqs: [
      { q: 'Đổi mật khẩu có ảnh hưởng người khác không?', a: 'Có. Mọi người dùng chung một mật khẩu, nên các máy khác sẽ phải đăng nhập lại bằng mật khẩu mới. Hãy báo trước cho mọi người.' },
    ],
  },
  ADMIN_LOGIN_HELP,
];
