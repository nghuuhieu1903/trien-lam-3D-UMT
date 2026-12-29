// Dữ liệu chuẩn hóa cho Không gian Văn hóa Hồ Chí Minh – Trường Đại học Quản lý và Công nghệ TP.HCM (UMT).
// Biên tập từ https://khonggianvanhoahochiminh.umt.edu.vn, đã hiệu đính trình tự thời gian, chính tả và nội dung lịch sử.

export const CULTURAL_ENGAGEMENT_ID = 'kgvh-hcm-cam-nghi';
export const CULTURAL_READ_STORAGE_KEY = 'umt-kgvh-read-items';
export const CULTURAL_LOCAL_COMMENTS_KEY = 'umt-kgvh-local-reflections';

const DIRECT_TOUR_PARAMS = ['floor', 'draft', 'debug', 'fps', 'tour'];

/**
 * Xác định có mở mặc định Bảng Kính Mờ Không gian Văn hóa khi truy cập `/` hay không.
 * Khi URL có bất kỳ tham số đi thẳng vào Tour 3D nào (floor, draft, debug, fps, tour) thì vào thẳng cảnh 3D.
 */
export function shouldOpenPortalByDefault(searchParamsLike) {
  if (!searchParamsLike) return true;
  if (typeof searchParamsLike === 'string') {
    const q = new URLSearchParams(searchParamsLike.startsWith('?') ? searchParamsLike.slice(1) : searchParamsLike);
    return !DIRECT_TOUR_PARAMS.some((k) => q.has(k));
  }
  if (typeof searchParamsLike.has === 'function') {
    return !DIRECT_TOUR_PARAMS.some((k) => searchParamsLike.has(k));
  }
  return true;
}

export const CULTURAL_SPACE_DATA = {
  header: {
    brandLabel: 'UMT · Đoàn TNCS Hồ Chí Minh',
    title: 'Không gian Văn hóa Hồ Chí Minh',
    subtitle:
      'Nền tảng số giáo dục lý tưởng cách mạng, lan tỏa tư tưởng, đạo đức, phong cách Hồ Chí Minh và kết nối trực tiếp với không gian triển lãm 3D & 360° của Trường Đại học Quản lý và Công nghệ TP.HCM (UMT).',
    ctaPrimary: 'Bước vào Không gian 3D',
    ctaSecondary: 'Phòng Vinh Danh · Tầng 2',
  },

  heroPills: [
    {
      id: 'biography',
      label: 'Cuộc đời & Sự nghiệp',
      badge: '06 chặng',
      variant: 'dark',
      weight: 'flex-[1.55]',
    },
    {
      id: 'works',
      label: 'Tác phẩm & Di chúc',
      badge: '05 bảo vật',
      variant: 'gold',
      weight: 'flex-[1.45]',
    },
    {
      id: 'exhibition',
      label: 'Triển lãm Ảnh & 3D',
      badge: '70 khung · 360°',
      variant: 'hatch',
      weight: 'flex-[2.4]',
    },
    {
      id: 'youth',
      label: 'Bác Hồ với Thanh niên',
      badge: '09 tư liệu',
      variant: 'outline',
      weight: 'flex-[1.45]',
    },
  ],

  heroKpis: [
    { id: 'years', value: '79 năm', sub: 'Hành trình 1890 – 1969', tone: 'neutral' },
    { id: 'works', value: '17', sub: 'Bảo vật & Tác phẩm số', tone: 'gold' },
    { id: 'frames', value: '70+', sub: 'Khung trưng bày 3D', tone: 'neutral' },
  ],

  introAccordion: [
    {
      id: 'intro-umt',
      title: 'Giới thiệu Không gian Văn hóa',
      hot: true,
      summary:
        'Không gian văn hóa Hồ Chí Minh trên không gian mạng do Đoàn TNCS Hồ Chí Minh Trường Đại học Quản lý và Công nghệ TP.HCM (UMT) chỉ đạo thực hiện, nằm trong hệ thống các nền tảng số nhằm giáo dục lý tưởng cách mạng cho sinh viên.',
      detail:
        'Không gian bao gồm hệ thống các chuyên mục trực quan, hiện đại kết hợp tham quan triển lãm 3D đa tầng, tạo môi trường rèn luyện sinh động, thực tiễn cho việc học tập và làm theo tư tưởng, đạo đức, phong cách Hồ Chí Minh.',
      actionSection: 'exhibition',
      actionLabel: 'Khám phá không gian trưng bày',
    },
    {
      id: 'intro-study',
      title: 'Học tập & Làm theo lời Bác',
      hot: false,
      summary:
        'Hành trình rèn luyện ý thức trách nhiệm, lối sống giản dị và tinh thần cống hiến vì cộng đồng thông qua mỗi việc làm tốt hằng ngày của tuổi trẻ UMT.',
      detail:
        'Chuyên mục tổng hợp 07 bài học chuyên đề cốt lõi về bản sắc văn hóa dân tộc, tư duy đổi mới sáng tạo, sức mạnh đại đoàn kết và nghệ thuật ngoại giao “Dĩ bất biến, ứng vạn biến”.',
      actionSection: 'works',
      actionLabel: 'Đọc 07 chuyên đề Học Bác',
    },
    {
      id: 'intro-doan',
      title: 'Đoàn TNCS Hồ Chí Minh ĐH UMT',
      hot: false,
      summary:
        'Kết nối phong trào sinh viên, lan tỏa khát vọng lập nghiệp, xung kích sáng tạo và chia sẻ quyết tâm học tập làm theo lời Bác tại Trường Đại học UMT.',
      detail:
        'Đoàn viên, sinh viên có thể gửi cảm nhận trực tiếp vào Sổ vàng Không gian Văn hóa hoặc theo dõi các hoạt động mới nhất trên kênh thông tin chính thức của Đoàn trường.',
      externalUrl: 'https://www.facebook.com/doantruongumt/',
      externalLabel: 'Fanpage Đoàn trường UMT',
    },
  ],

  biographyStages: [
    {
      id: 'stage-1890-1911',
      startYear: 1890,
      endYear: 1911,
      shortLabel: '1890',
      period: '1890 – 1911',
      barPct: 48,
      title: 'Thời thơ ấu và tuổi thanh niên',
      summary:
        'Sinh tại làng Kim Liên (Nam Đàn, Nghệ An) trong gia đình nhà nho yêu nước; sớm nung nấu ý chí giành độc lập cho dân tộc.',
      paragraphs: [
        'Chủ tịch Hồ Chí Minh (lúc nhỏ tên là Nguyễn Sinh Cung, khi đi học là Nguyễn Tất Thành, trong nhiều năm hoạt động cách mạng lấy tên là Nguyễn Ái Quốc), sinh ngày 19/5/1890 ở làng Kim Liên, xã Nam Liên (nay là xã Kim Liên), huyện Nam Đàn, tỉnh Nghệ An.',
        'Người sinh ra trong một gia đình nhà nho yêu nước, lớn lên ở vùng đất giàu truyền thống anh dũng chống ngoại xâm. Tận mắt chứng kiến nỗi thống khổ của đồng bào dưới ách đô hộ thực dân và sự bế tắc của các phong trào yêu nước đương thời, Người sớm nuôi dưỡng khát vọng tìm con đường mới cứu nước, cứu dân.',
      ],
    },
    {
      id: 'stage-1911-1920',
      startYear: 1911,
      endYear: 1920,
      shortLabel: '1911',
      period: '1911 – 1920',
      barPct: 68,
      title: 'Hành trình vĩ đại đi tìm đường cứu nước',
      summary:
        'Rời Bến Nhà Rồng ngày 5/6/1911, bôn ba qua nhiều châu lục và tìm thấy con đường cách mạng giải phóng dân tộc năm 1920.',
      paragraphs: [
        'Ngày 5/6/1911, với tên gọi Văn Ba (Nguyễn Tất Thành), Người lên tàu thương mại Amiral Latouche-Tréville rời bến cảng Nhà Rồng (Sài Gòn), mở đầu cuộc hành trình tìm đường giải phóng dân tộc.',
        'Từ năm 1912 đến năm 1917, Người đi qua nhiều quốc gia ở châu Á, châu Âu, châu Mỹ, châu Phi, vừa lao động vừa hòa mình vào đời sống nhân dân lao động để thấu hiểu bản chất của chủ nghĩa thực dân, đế quốc.',
        'Tháng 7/1920, Nguyễn Ái Quốc đọc “Sơ thảo lần thứ nhất những luận cương về vấn đề dân tộc và vấn đề thuộc địa” của V.I. Lênin, tìm thấy con đường cứu nước đúng đắn cho dân tộc Việt Nam. Tháng 12/1920, tại Đại hội Tours, Người tham gia sáng lập Đảng Cộng sản Pháp.',
      ],
    },
    {
      id: 'stage-1921-1930',
      startYear: 1921,
      endYear: 1930,
      shortLabel: '1921',
      period: '1921 – 1930',
      barPct: 76,
      title: 'Chuẩn bị và thành lập Đảng Cộng sản Việt Nam',
      summary:
        'Truyền bá lý luận cách mạng, sáng lập Hội Việt Nam Cách mạng Thanh niên (1925) và chủ trì thành lập Đảng Cộng sản Việt Nam mùa Xuân 1930.',
      paragraphs: [
        'Từ năm 1921 đến năm 1930, Nguyễn Ái Quốc tích cực chuẩn bị về chính trị, tư tưởng và tổ chức cho sự ra đời của một chính đảng cách mạng ở Việt Nam; xuất bản báo Le Paria, tác phẩm Bản án chế độ thực dân Pháp (1925) và Đường cách mệnh (1927).',
        'Tháng 6/1925, Người sáng lập Hội Việt Nam Cách mạng Thanh niên tại Quảng Châu (Trung Quốc), trực tiếp mở các lớp huấn luyện cán bộ trẻ và ra báo Thanh Niên.',
        'Đầu mùa Xuân năm 1930, tại Cửu Long (Hồng Kông), Người chủ trì Hội nghị hợp nhất các tổ chức cộng sản, thành lập Đảng Cộng sản Việt Nam và thông qua Chánh cương vắn tắt, Sách lược vắn tắt do Người khởi thảo.',
      ],
    },
    {
      id: 'stage-1930-1945',
      startYear: 1930,
      endYear: 1945,
      shortLabel: '1930',
      period: '1930 – 1945',
      barPct: 92,
      title: 'Lãnh đạo đấu tranh và Cách mạng Tháng Tám',
      summary:
        'Trở về Tổ quốc tại Pác Bó (1/1941), thành lập Mặt trận Việt Minh, lãnh đạo Tổng khởi nghĩa và đọc Tuyên ngôn Độc lập ngày 2/9/1945.',
      paragraphs: [
        'Ngày 28/1/1941, sau 30 năm bôn ba ở nước ngoài, Người trở về Tổ quốc tại Pác Bó (Cao Bằng), triệu tập Hội nghị Trung ương 8 (5/1941), quyết định đặt nhiệm vụ giải phóng dân tộc lên hàng đầu và thành lập Mặt trận Việt Minh.',
        'Tháng 8/1945, nắm bắt thời cơ lịch sử, Người cùng Trung ương Đảng lãnh đạo toàn dân nổi dậy Tổng khởi nghĩa giành chính quyền thắng lợi trên cả nước.',
        'Ngày 2/9/1945, tại Quảng trường Ba Đình (Hà Nội), Chủ tịch Hồ Chí Minh trịnh trọng đọc bản Tuyên ngôn Độc lập, khai sinh nước Việt Nam Dân chủ Cộng hòa.',
      ],
    },
    {
      id: 'stage-1945-1954',
      startYear: 1945,
      endYear: 1954,
      shortLabel: '1945',
      period: '1945 – 1954',
      barPct: 86,
      title: 'Lãnh đạo cuộc kháng chiến kiến quốc',
      summary:
        'Chèo lái đất nước vượt qua thế hiểm nghèo sau độc lập, ra Lời kêu gọi toàn quốc kháng chiến (12/1946) đi tới thắng lợi năm 1954.',
      paragraphs: [
        'Ngay sau khi giành độc lập, trước muôn vàn thử thách “ngàn cân treo sợi tóc”, Chủ tịch Hồ Chí Minh cùng Chính phủ lãnh đạo nhân dân củng cố chính quyền dân chủ nhân dân, diệt giặc đói, giặc dốt và kiên quyết bảo vệ chủ quyền quốc gia.',
        'Tháng 12/1946, Người ra “Lời kêu gọi toàn quốc kháng chiến” với ý chí “Thà hy sinh tất cả, chứ nhất định không chịu mất nước, nhất định không chịu làm nô lệ”, lãnh đạo toàn dân kháng chiến toàn diện, trường kỳ đi tới thắng lợi lịch sử năm 1954 và Hiệp định Genève.',
      ],
    },
    {
      id: 'stage-1954-1969',
      startYear: 1954,
      endYear: 1969,
      shortLabel: '1954',
      period: '1954 – 1969',
      barPct: 100,
      title: 'Xây dựng Chủ nghĩa Xã hội và đấu tranh thống nhất đất nước',
      summary:
        'Lãnh đạo xây dựng miền Bắc xã hội chủ nghĩa, cổ vũ cuộc đấu tranh giải phóng miền Nam thống nhất Tổ quốc và để lại bản Di chúc lịch sử năm 1969.',
      paragraphs: [
        'Sau năm 1954, Chủ tịch Hồ Chí Minh cùng Trung ương Đảng lãnh đạo nhân dân thực hiện đồng thời hai nhiệm vụ chiến lược: khôi phục kinh tế, xây dựng Chủ nghĩa Xã hội ở miền Bắc làm hậu phương lớn và đấu tranh giải phóng miền Nam, tiến tới hòa bình thống nhất nước nhà.',
        'Tháng 9/1960, tại Đại hội đại biểu toàn quốc lần thứ III của Đảng, Người tiếp tục được bầu làm Chủ tịch Ban Chấp hành Trung ương Đảng. Ngày 17/7/1966, Người ra “Lời kêu gọi đồng bào và chiến sĩ cả nước” với chân lý bất hủ: “Không có gì quý hơn độc lập, tự do!”.',
        'Từ năm 1965 đến năm 1969, Người viết và hoàn chỉnh bản Di chúc lịch sử — kết tinh tư tưởng, đạo đức, tâm hồn cao đẹp và niềm tin tất thắng vào ngày Tổ quốc thống nhất, nhân dân ấm no, hạnh phúc. Người từ trần ngày 2/9/1969 tại Hà Nội, để lại di sản tinh thần vô giá cho dân tộc Việt Nam.',
      ],
    },
  ],

  nationalTreasures: [
    {
      id: 'treasure-duong-cach-menh',
      year: '1927',
      barPct: 62,
      title: 'Đường cách mệnh',
      subtitle: 'Tập hợp bài giảng huấn luyện cán bộ tại Quảng Châu (1925 – 1927)',
      summary:
        'Tác phẩm lý luận nền tảng vạch rõ con đường cách mạng giải phóng dân tộc, tư cách người cách mệnh và vai trò lãnh đạo của chính đảng cách mạng.',
      significance:
        'Đặt nền móng tư tưởng, lý luận trực tiếp cho sự ra đời của Đảng Cộng sản Việt Nam năm 1930; được công nhận là Bảo vật Quốc gia đợt 1 (2012).',
    },
    {
      id: 'treasure-nhat-ky-trong-tu',
      year: '1942',
      barPct: 74,
      title: 'Nhật ký trong tù',
      subtitle: 'Tập thơ chữ Hán sáng tác trong lao tù tại Quảng Tây (1942 – 1943)',
      summary:
        'Gồm 133 bài thơ chữ Hán ghi lại chân thực cuộc sống khắc nghiệt chốn lao tù nhưng ngời sáng tinh thần lạc quan cách mạng, nghị lực phi thường và lòng nhân ái sâu sắc.',
      significance:
        'Kiệt tác văn học và tư liệu lịch sử quý giá phản ánh tâm hồn nghệ sĩ lớn hòa quyện trong bản lĩnh người chiến sĩ cách mạng kiên cường.',
    },
    {
      id: 'treasure-toan-quoc-khang-chien',
      year: '1946',
      barPct: 86,
      title: 'Lời kêu gọi toàn quốc kháng chiến',
      subtitle: 'Bút tích viết đêm 19/12/1946 tại làng Vạn Phúc, Hà Đông',
      summary:
        'Hịch cứu nước thời đại mới khẳng định khát vọng hòa bình nhưng kiên quyết đứng lên bảo vệ độc lập dân tộc bằng mọi lực lượng của toàn dân.',
      significance:
        'Khơi dậy sức mạnh đại đoàn kết của cả dân tộc bước vào cuộc kháng chiến trường kỳ bảo vệ nền độc lập non trẻ.',
    },
    {
      id: 'treasure-loi-keu-goi-1966',
      year: '1966',
      barPct: 92,
      title: 'Lời kêu gọi đồng bào và chiến sĩ cả nước',
      subtitle: 'Truyền thanh sáng ngày 17/7/1966 qua Đài Tiếng nói Việt Nam',
      summary:
        'Tuyên ngôn đanh thép kết tinh ý chí Việt Nam qua chân lý thời đại: “Không có gì quý hơn độc lập, tự do!”.',
      significance:
        'Cổ vũ mạnh mẽ quân và dân hai miền Nam – Bắc vượt qua mọi hy sinh, gian khổ để đi tới ngày thống nhất hoàn toàn.',
    },
    {
      id: 'treasure-di-chuc',
      year: '1969',
      barPct: 100,
      title: 'Di chúc của Chủ tịch Hồ Chí Minh',
      subtitle: 'Văn kiện lịch sử viết và bổ sung trong giai đoạn 1965 – 1969',
      summary:
        'Những lời căn dặn tâm huyết cuối cùng của Người về chỉnh đốn Đảng, bồi dưỡng thế hệ cách mạng cho đời sau — đặc biệt là đoàn viên, thanh niên — và chăm lo đời sống nhân dân.',
      significance:
        'Cương lĩnh hành động giàu tính nhân văn soi đường cho sự nghiệp xây dựng, bảo vệ và phát triển đất nước Việt Nam phồn vinh, văn minh.',
    },
  ],

  bookCollection: [
    {
      id: 'book-1',
      title: 'Như mặt trời chói lọi chiếu sáng khắp năm châu',
      category: 'Tư liệu tổng hợp',
      summary: 'Tuyển tập tư liệu khắc họa tầm vóc tư tưởng và sức lan tỏa quốc tế của Chủ tịch Hồ Chí Minh đối với phong trào giải phóng dân tộc.',
    },
    {
      id: 'book-2',
      title: 'Chuyện kể về Bác Hồ qua các tài liệu và hiện vật',
      category: 'Hiện vật bảo tàng',
      summary: 'Những câu chuyện lịch sử chân thực gắn liền với từng kỷ vật giản dị trong cuộc đời hoạt động của Người.',
    },
    {
      id: 'book-3',
      title: 'Phong cách Bác Hồ đến cơ sở',
      category: 'Phong cách Hồ Chí Minh',
      summary: 'Bài học sâu sắc về tác phong sâu sát quần chúng, lắng nghe nhân dân, nói đi đôi với làm của Chủ tịch Hồ Chí Minh.',
    },
    {
      id: 'book-4',
      title: '130 câu nói của Chủ tịch Hồ Chí Minh về xây dựng Đảng Cộng sản Việt Nam',
      category: 'Tư tưởng cốt lõi',
      summary: 'Hệ thống những luận điểm ngắn gọn, súc tích về đạo đức cách mạng, đoàn kết nội bộ và trách nhiệm nêu gương của cán bộ, đảng viên.',
    },
    {
      id: 'book-5',
      title: 'Bác Hồ trong trái tim những người bạn quốc tế',
      category: 'Góc nhìn quốc tế',
      summary: 'Tình cảm trân trọng của các nhà hoạt động xã hội, học giả, văn nghệ sĩ thế giới dành cho vị lãnh tụ giàu lòng nhân ái của dân tộc Việt Nam.',
    },
    {
      id: 'book-6',
      title: 'Bác Hồ với những mùa xuân kháng chiến',
      category: 'Ký ức lịch sử',
      summary: 'Tái hiện những mùa xuân nơi chiến khu Việt Bắc cùng những vần thơ chúc Tết ấm áp niềm tin tất thắng của Bác.',
    },
    {
      id: 'book-7',
      title: 'Đảng và Bác Hồ từ Điện Biên đến Đại thắng Mùa Xuân 1975',
      category: 'Chuyên khảo lịch sử',
      summary: 'Dòng chảy tư tưởng chiến lược xuyên suốt đưa cách mạng Việt Nam đi từ thắng lợi này đến thắng lợi khác.',
    },
    {
      id: 'book-8',
      title: 'Sổ tay học tập và làm theo tư tưởng, đạo đức, phong cách Hồ Chí Minh',
      category: 'Cẩm nang đoàn viên',
      summary: 'Tài liệu thiết thực giúp cán bộ, giảng viên và sinh viên vận dụng chuẩn mực đạo đức Hồ Chí Minh vào học tập, công tác hằng ngày.',
    },
    {
      id: 'book-9',
      title: 'Đường Bác Hồ đi cứu nước',
      category: 'Hành trình 1911 – 1941',
      summary: 'Theo dấu chân 30 năm bôn ba tìm đường cứu nước của người thanh niên yêu nước Nguyễn Tất Thành – Nguyễn Ái Quốc.',
    },
    {
      id: 'book-10',
      title: 'Những mẩu chuyện về phong cách Hồ Chí Minh',
      category: 'Chuyện kể đạo đức',
      summary: 'Những câu chuyện ngắn giàu sức cảm hóa về nếp sống khiêm tốn, tiết kiệm, quý trọng thời gian và yêu thương con người.',
    },
    {
      id: 'book-11',
      title: 'Sống – Học tập – Làm việc theo tư tưởng Hồ Chí Minh',
      category: 'Rèn luyện tuổi trẻ',
      summary: 'Định hướng phương pháp tự học suốt đời, rèn luyện tri thức gắn liền với phụng sự xã hội dành cho thế hệ trẻ.',
    },
    {
      id: 'book-12',
      title: 'Tư tưởng Hồ Chí Minh và con đường cách mạng Việt Nam',
      category: 'Nghiên cứu lý luận',
      summary: 'Công trình nghiên cứu toàn diện về hệ thống quan điểm của Chủ tịch Hồ Chí Minh đối với sự nghiệp độc lập dân tộc và phát triển đất nước.',
    },
  ],

  dailyLessons: [
    {
      id: 'lesson-1',
      title: 'Học Bác mỗi ngày: Giữ gìn và phát huy bản sắc văn hóa dân tộc',
      theme: 'Văn hóa soi đường',
      summary:
        'Chủ tịch Hồ Chí Minh chỉ rõ văn hóa không chỉ là di sản cần được bảo tồn, mà còn là động lực nội sinh thúc đẩy sự phát triển của đất nước và hoàn thiện nhân cách con người.',
      externalUrl: 'https://hochiminh.vn',
    },
    {
      id: 'lesson-2',
      title: 'Học Bác mỗi ngày: Tư tưởng Hồ Chí Minh về đổi mới soi sáng con đường phát triển',
      theme: 'Đổi mới sáng tạo',
      summary:
        'Tư duy đổi mới sáng tạo của Người hình thành rất sớm từ sự lựa chọn hướng đi mới, phương pháp tiếp cận khoa học và phương thức hành động gắn chặt với thực tiễn.',
      externalUrl: 'https://hochiminh.vn',
    },
    {
      id: 'lesson-3',
      title: 'Học Bác mỗi ngày: Tinh thần yêu nước tạo nên sức mạnh đoàn kết phi thường',
      theme: 'Đại đoàn kết',
      summary:
        'Tinh thần yêu nước là nguồn lực to lớn nhất quy tụ sức mạnh dựng nước và giữ nước. Cả cuộc đời Người luôn chăm lo bồi đắp khối đại đoàn kết toàn dân tộc.',
      externalUrl: 'https://hochiminh.vn',
    },
    {
      id: 'lesson-4',
      title: 'Học Bác mỗi ngày: Tư tưởng ngoại giao “Dĩ bất biến, ứng vạn biến”',
      theme: 'Bản lĩnh & Hội nhập',
      summary:
        'Kiên định mục tiêu tối thượng là lợi ích quốc gia – dân tộc (“dĩ bất biến”), đồng thời linh hoạt, mềm dẻo, sáng tạo trong sách lược và ứng xử quốc tế (“ứng vạn biến”).',
      externalUrl: 'https://hochiminh.vn',
    },
    {
      id: 'lesson-5',
      title: 'Xây dựng đội ngũ cán bộ ngang tầm nhiệm vụ trong kỷ nguyên mới',
      theme: 'Đào tạo nhân tài',
      summary:
        'Cán bộ là gốc của mọi công việc. Trong kỷ nguyên vươn mình của dân tộc, việc rèn luyện cả “đức” lẫn “tài” cho đội ngũ trí thức trẻ giữ vai trò động lực then chốt.',
      externalUrl: 'https://hochiminh.vn',
    },
    {
      id: 'lesson-6',
      title: 'Học Bác mỗi ngày: Sự lãnh đạo của Đảng là nhân tố quyết định thắng lợi',
      theme: 'Xây dựng Đảng',
      summary:
        'Giữ vững bản chất cách mạng, đạo đức trong sáng và mối liên hệ máu thịt với nhân dân là nền tảng xuyên suốt trong tư tưởng Hồ Chí Minh.',
      externalUrl: 'https://hochiminh.vn',
    },
    {
      id: 'lesson-7',
      title: 'Thanh niên đóng góp tích cực trong xây dựng nền hành chính hiện đại, gần dân',
      theme: 'Xung kích tuổi trẻ',
      summary:
        'Phát huy tinh thần thanh niên thời đại số: chủ động ứng dụng công nghệ, hỗ trợ cộng đồng và chuyển đổi số phục vụ người dân thiết thực, hiệu quả.',
      externalUrl: 'https://hochiminh.vn',
    },
  ],

  youthMedia: [
    {
      id: 'youth-1',
      kind: 'article',
      badge: 'BÀI VIẾT',
      source: 'ĐH NGUYỄN TẤT THÀNH',
      title: 'Bác Hồ với Thanh niên Việt Nam: Niềm tin và Kỳ vọng',
      summary:
        '“Thanh niên là người chủ tương lai của nước nhà. Nước nhà thịnh hay suy, yếu hay mạnh một phần lớn là do các thanh niên.”',
      externalUrl: 'https://dtnhsv.ntt.edu.vn/bac-ho-voi-thanh-nien-viet-nam/',
    },
    {
      id: 'youth-2',
      kind: 'article',
      badge: 'NGHIÊN CỨU',
      source: 'TẠP CHÍ TỔ CHỨC NHÀ NƯỚC',
      title: 'Tư tưởng Hồ Chí Minh với khát vọng lập nghiệp của thanh niên',
      summary:
        'Lập nghiệp không chỉ là tìm kiếm một công việc mưu sinh, mà là phát huy tri thức và cống hiến sức trẻ cho sự nghiệp phát triển chung của đất nước.',
      externalUrl:
        'https://tcnnld.vn/news/detail/68459/Tu-tuong-Ho-Chi-Minh-voi-khat-vong-lap-nghiep-cua-thanh-nien.html',
    },
    {
      id: 'youth-3',
      kind: 'article',
      badge: 'BÀI BÁO',
      source: 'TRANG TIN HỒ CHÍ MINH',
      title: 'Chủ tịch Hồ Chí Minh với văn hóa và văn nghệ sĩ',
      summary:
        '“Văn hóa nghệ thuật cũng là một mặt trận. Anh chị em là chiến sĩ trên mặt trận ấy.” Bác luôn trân trọng sứ mệnh sáng tạo phụng sự Tổ quốc và nhân dân.',
      externalUrl:
        'https://hochiminh.vn/tu-tuong-dao-duc-ho-chi-minh/nghien-cuu-tu-tuong-dao-duc-ho-chi-minh/chu-tich-ho-chi-minh-voi-van-hoa-va-van-nghe-si-10157',
    },
    {
      id: 'youth-4',
      kind: 'article',
      badge: 'TƯ LIỆU 22/09/1962',
      source: 'BÁO QUÂN ĐỘI NHÂN DÂN',
      title: 'Bác Hồ căn dặn: “Thanh niên phải xung phong đến những nơi khó khăn gian khổ nhất”',
      summary:
        'Đâu cần thanh niên có, việc gì khó có thanh niên — điểm nhấn thiêng liêng từ lời căn dặn của Bác ngày 22/9/1962 đối với tuổi trẻ Việt Nam.',
      externalUrl:
        'https://www.qdnd.vn/tu-lieu-ho-so/ngay-nay-nam-xua/22-9-1962-bac-ho-can-dan-thanh-nien-phai-xung-phong-den-nhung-noi-kho-khan-gian-kho-nhat-671849',
    },
    {
      id: 'youth-5',
      kind: 'video',
      badge: 'VIDEO TƯ LIỆU',
      source: 'CỔNG ĐT HỒ CHÍ MINH',
      title: 'Học Bác mỗi ngày: Đoàn kết là sức mạnh vô địch của chúng ta',
      summary:
        'Thước phim tư liệu quý về tư tưởng đại đoàn kết toàn dân tộc — sợi chỉ đỏ xuyên suốt mọi thắng lợi của cách mạng Việt Nam.',
      externalUrl: 'https://hochiminh.vn',
    },
    {
      id: 'youth-6',
      kind: 'video',
      badge: 'PHIM TÀI LIỆU',
      source: 'ĐẢNG VỚI DÂN',
      title: 'Phim tài liệu: Bác Hồ với thiếu niên, nhi đồng',
      summary:
        'Những thước phim xúc động ghi lại tình thương yêu vô bờ bến và sự quan tâm ân cần của Bác dành cho thế hệ măng non của đất nước.',
    },
    {
      id: 'youth-7',
      kind: 'video',
      badge: 'VIDEO TƯ LIỆU',
      source: 'BẢO TÀNG HỒ CHÍ MINH',
      title: 'Tư liệu: Bác Hồ với Thanh niên Việt Nam',
      summary:
        'Đoạn phim tư liệu lưu giữ những lời dặn dò tâm huyết của Chủ tịch Hồ Chí Minh dành cho học sinh, sinh viên và thanh niên trí thức.',
    },
    {
      id: 'youth-8',
      kind: 'video',
      badge: 'THƯỚC PHIM LỊCH SỬ',
      source: 'BẢO TÀNG HỒ CHÍ MINH',
      title: 'Thước phim lịch sử: Bác Hồ với thế hệ trẻ',
      summary:
        'Hình ảnh sống động khẳng định tầm nhìn chiến lược của Người trong việc đào tạo thế hệ trẻ vừa “hồng” vừa “chuyên”.',
    },
    {
      id: 'youth-9',
      kind: 'video',
      badge: 'TRUYỀN THỐNG ĐOÀN',
      source: 'TRUYỀN HÌNH THANH NIÊN',
      title: 'Lịch sử vẻ vang: Truyền thống Đoàn TNCS Hồ Chí Minh',
      summary:
        'Ôn lại chặng đường rèn luyện và cống hiến tự hào của Đoàn Thanh niên Cộng sản Hồ Chí Minh do Bác Hồ và Đảng sáng lập, rèn luyện.',
    },
  ],

  defaultReflections: [
    {
      id: 'seed-ref-1',
      author: 'Đoàn viên Khoa Công nghệ – UMT',
      content:
        'Học tập lời Bác dạy về tinh thần tự học suốt đời, chúng mình quyết tâm làm chủ công nghệ mới để đóng góp các giải pháp số hữu ích cho cộng đồng.',
      createdAt: '2026-05-19T08:30:00.000Z',
    },
    {
      id: 'seed-ref-2',
      author: 'Chi đoàn Kinh doanh & Quản lý – UMT',
      content:
        'Không gian Văn hóa Hồ Chí Minh trực tuyến kết hợp triển lãm 3D giúp sinh viên chúng mình tiếp cận các tác phẩm Bảo vật Quốc gia và lịch sử dân tộc một cách gần gũi, truyền cảm hứng.',
      createdAt: '2026-05-19T10:15:00.000Z',
    },
  ],
};
