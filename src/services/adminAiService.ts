import { AnnouncementCategory } from '@/src/types/models';
import { formatVND } from '@/src/utils/formatters';

export interface OverviewReportMetrics {
  totalHouseholds: number;
  hhPermanent: number;
  hhTemporary: number;
  totalMembers: number;
  memPermanent: number;
  memTemporary: number;
  memAbsent: number;
  vneidLv2: number;
  vneidLv1: number;
  vneidRate: number;
  totalCollectedVnd: number;
  totalPaidTx: number;
  totalExpectedTx: number;
  unpaidHouseholdsCount: number;
  pendingTxCount: number;
  campaignSummaries: Array<{
    title: string;
    collectedVnd: number;
    paidCount: number;
    totalHouseholds: number;
  }>;
  pendingFeedbackCount: number;
  processingFeedbackCount: number;
  resolvedFeedbackCount: number;
  pendingServiceCount: number;
  activeEmergencyCount: number;
  coordinatingEmergencyCount: number;
  resolvedEmergencyCount: number;
  pendingUsersCount: number;
}

export interface AiReportResult {
  report: string;
  source: 'gemini' | 'template';
}

export interface AiDraftAnnouncementResult {
  title: string;
  category: AnnouncementCategory;
  content: string;
  source: 'gemini' | 'template';
}

export interface AiReplySuggestionResult {
  reply: string;
  source: 'gemini' | 'template';
}

const VALID_ANNOUNCEMENT_CATEGORIES: AnnouncementCategory[] = [
  'Khẩn cấp',
  'Lịch họp',
  'Thu phí',
  'Thông tin chung',
];

function normalizeCategory(raw?: string): AnnouncementCategory {
  if (!raw) return 'Thông tin chung';
  const found = VALID_ANNOUNCEMENT_CATEGORIES.find(
    (c) => c.toLowerCase() === raw.trim().toLowerCase()
  );
  return found ?? 'Thông tin chung';
}

function buildFallbackReport(m: OverviewReportMetrics): string {
  const today = new Date().toLocaleDateString('vi-VN');
  const feeRate =
    m.totalExpectedTx > 0
      ? Math.round((m.totalPaidTx / m.totalExpectedTx) * 100)
      : 0;

  const campaignLines =
    m.campaignSummaries.length > 0
      ? m.campaignSummaries
          .slice(0, 5)
          .map(
            (c) =>
              `  + ${c.title}: Đã thu ${formatVND(c.collectedVnd)} (${c.paidCount}/${c.totalHouseholds} hộ hoàn thành).`
          )
          .join('\n')
      : '  + Hiện chưa có đợt thu phí nào được phát hành trên hệ thống.';

  const priorities: string[] = [];
  if (m.activeEmergencyCount > 0 || m.coordinatingEmergencyCount > 0) {
    priorities.push(
      `- Ưu tiên điều phối xử lý dứt điểm ${m.activeEmergencyCount + m.coordinatingEmergencyCount} tín hiệu/sự cố khẩn cấp SOS đang mở.`
    );
  }
  if (m.pendingUsersCount > 0) {
    priorities.push(
      `- Đối chiếu sổ hộ khẩu và phê duyệt kịp thời ${m.pendingUsersCount} tài khoản cư dân mới đăng ký.`
    );
  }
  if (m.pendingServiceCount > 0 || m.pendingFeedbackCount > 0) {
    priorities.push(
      `- Giải quyết ${m.pendingServiceCount} hồ sơ dịch vụ hành chính và ${m.pendingFeedbackCount} phản ánh kiến nghị đang chờ tiếp nhận.`
    );
  }
  if (m.pendingTxCount > 0 || m.unpaidHouseholdsCount > 0) {
    priorities.push(
      `- Đối soát ${m.pendingTxCount} biên lai VietQR chờ xác nhận và đôn đốc ${m.unpaidHouseholdsCount} lượt hộ chưa hoàn thành nghĩa vụ thu phí.`
    );
  }
  if (m.totalMembers > m.vneidLv2) {
    priorities.push(
      `- Phối hợp tuyên truyền, hỗ trợ ${m.totalMembers - m.vneidLv2} nhân khẩu còn lại hoàn tất định danh điện tử VNeID mức 2.`
    );
  }
  if (priorities.length === 0) {
    priorities.push(
      '- Duy trì tốt nề nếp quản lý địa bàn, tiếp tục cập nhật biến động nhân khẩu và giữ vững an ninh trật tự, an toàn PCCC tại khu dân cư.'
    );
  }

  return [
    `BÁO CÁO TỔNG HỢP TÌNH HÌNH TỔ DÂN PHỐ 5 - PHƯỜNG THIÊN HƯƠNG`,
    `Ngày lập báo cáo: ${today}`,
    '',
    `1. TÌNH HÌNH BIẾN ĐỘNG DÂN CƯ & ĐỊNH DANH ĐIỆN TỬ`,
    `- Tổng số hộ gia đình đang quản lý: ${m.totalHouseholds} hộ (${m.hhPermanent} hộ thường trú, ${m.hhTemporary} hộ tạm trú).`,
    `- Tổng số nhân khẩu: ${m.totalMembers} nhân khẩu (Thường trú: ${m.memPermanent}, Tạm trú: ${m.memTemporary}, Tạm vắng: ${m.memAbsent}).`,
    `- Tỷ lệ định danh điện tử VNeID mức 2 đạt ${m.vneidRate}% (${m.vneidLv2}/${m.totalMembers} nhân khẩu; mức 1: ${m.vneidLv1} nhân khẩu).`,
    `- Hồ sơ tài khoản cư dân mới đang chờ xét duyệt: ${m.pendingUsersCount} tài khoản.`,
    '',
    `2. KẾT QUẢ THU PHÍ & CÁC QUỸ ĐÓNG GÓP`,
    `- Tổng số tiền thực thu đã xác nhận: ${formatVND(m.totalCollectedVnd)}.`,
    `- Tiến độ chung: Đã hoàn thành ${m.totalPaidTx}/${m.totalExpectedTx} lượt hộ (${feeRate}%); còn ${m.unpaidHouseholdsCount} lượt hộ chưa nộp/cần bổ sung và ${m.pendingTxCount} biên lai VietQR đang chờ đối soát.`,
    campaignLines,
    '',
    `3. TÌNH HÌNH AN NINH TRẬT TỰ, KHẨN CẤP & GIẢI QUYẾT KIẾN NGHỊ`,
    `- Tín hiệu khẩn cấp SOS: ${m.activeEmergencyCount} đang báo động, ${m.coordinatingEmergencyCount} đang điều phối xử lý, ${m.resolvedEmergencyCount} đã giải quyết xong.`,
    `- Phản ánh & kiến nghị của cư dân: ${m.pendingFeedbackCount} chờ tiếp nhận, ${m.processingFeedbackCount} đang xử lý, ${m.resolvedFeedbackCount} đã giải quyết dứt điểm.`,
    `- Dịch vụ hành chính công tại Tổ: ${m.pendingServiceCount} hồ sơ đang chờ xử lý / trả kết quả.`,
    '',
    `4. ĐỀ XUẤT TRỌNG TÂM CÔNG TÁC TUẦN / THÁNG TỚI`,
    ...priorities,
  ].join('\n');
}

function buildFallbackAnnouncement(
  topic: string,
  preset?: string
): { title: string; category: AnnouncementCategory; content: string } {
  const key = `${preset || ''} ${topic}`.toLowerCase();
  const noteLine = topic.trim()
    ? `\nNội dung trọng tâm: ${topic.trim()}.`
    : '';

  if (key.includes('họp') || key.includes('sinh hoạt')) {
    return {
      title: 'Thông báo V/v Mời họp triển khai công tác Tổ dân phố 5',
      category: 'Lịch họp',
      content: [
        'Kính gửi: Toàn thể các hộ gia đình thuộc Tổ dân phố 5 - Phường Thiên Hương.',
        '',
        'Thực hiện kế hoạch công tác của UBND Phường Thiên Hương và Ban điều hành Tổ dân phố 5, Ban điều hành trân trọng kính mời đại diện các hộ gia đình tới dự buổi họp Tổ dân phố với các nội dung cụ thể như sau:',
        `- Thời gian: [Giờ] ngày [Ngày/Tháng/Năm].`,
        `- Địa điểm: Nhà văn hóa Tổ dân phố 5 - Phường Thiên Hương.`,
        `- Thành phần: Đại diện chủ hộ hoặc thành viên trưởng thành của từng hộ gia đình.${noteLine}`,
        '',
        'Đề nghị các hộ gia đình sắp xếp thời gian tham dự đầy đủ, đúng giờ để buổi họp đạt kết quả tốt nhất.',
        '',
        'Trân trọng thông báo!',
        'TM. BAN ĐIỀU HÀNH TỔ DÂN PHỐ 5',
      ].join('\n'),
    };
  }

  if (key.includes('thu phí') || key.includes('quỹ') || key.includes('vietqr')) {
    return {
      title: 'Thông báo V/v Triển khai đóng góp các khoản thu định kỳ',
      category: 'Thu phí',
      content: [
        'Kính gửi: Quý hộ gia đình thuộc Tổ dân phố 5 - Phường Thiên Hương.',
        '',
        'Ban điều hành Tổ dân phố 5 xin thông báo về việc thực hiện nghĩa vụ đóng góp các khoản thu, quỹ định kỳ của khu dân cư như sau:',
        `- Thời hạn hoàn thành: Trước ngày [Ngày/Tháng/Năm].`,
        `- Hình thức nộp: Quét mã VietQR trực tiếp tại mục "Thu phí & VietQR" trên Cổng Thông Tin Tổ Dân Phố 5 và tải ảnh biên lai xác nhận, hoặc nộp trực tiếp cho Tổ trưởng/Thủ quỹ.${noteLine}`,
        '',
        'Rất mong Quý hộ gia đình quan tâm phối hợp thực hiện đúng thời hạn để Tổ dân phố hoàn thành chỉ tiêu chung.',
        '',
        'Trân trọng cảm ơn!',
        'TM. BAN ĐIỀU HÀNH TỔ DÂN PHỐ 5',
      ].join('\n'),
    };
  }

  if (key.includes('vệ sinh') || key.includes('pccc') || key.includes('cháy')) {
    return {
      title: 'Thông báo V/v Tổng vệ sinh môi trường & Kiểm tra an toàn PCCC',
      category: key.includes('khẩn') ? 'Khẩn cấp' : 'Thông tin chung',
      content: [
        'Kính gửi: Toàn thể nhân dân Tổ dân phố 5 - Phường Thiên Hương.',
        '',
        'Nhằm giữ gìn cảnh quan ngõ phố xanh - sạch - đẹp và chủ động phòng ngừa sự cố cháy nổ tại khu dân cư, Ban điều hành Tổ dân phố 5 thông báo kế hoạch thực hiện như sau:',
        `- Thời gian thực hiện: [Giờ] Thứ Bảy/Chủ Nhật, ngày [Ngày/Tháng/Năm].`,
        `- Phạm vi: Các tuyến ngõ, khu vực công cộng và từng hộ gia đình thuộc Tổ dân phố 5.`,
        `- Yêu cầu: Mỗi hộ gia đình chủ động dọn dẹp trước cửa nhà, thu gom rác đúng nơi quy định, kiểm tra hệ thống điện và trang bị phương tiện PCCC tại chỗ (bình chữa cháy, lối thoát nạn thứ 2).${noteLine}`,
        '',
        'Đề nghị toàn thể các hộ gia đình tích cực hưởng ứng và nghiêm túc phối hợp thực hiện.',
        '',
        'Trân trọng thông báo!',
        'TM. BAN ĐIỀU HÀNH TỔ DÂN PHỐ 5',
      ].join('\n'),
    };
  }

  if (key.includes('cccd') || key.includes('vneid') || key.includes('định danh')) {
    return {
      title: 'Thông báo V/v Hướng dẫn cài đặt định danh điện tử VNeID mức 2 & rà soát CCCD',
      category: 'Thông tin chung',
      content: [
        'Kính gửi: Các hộ gia đình thuộc Tổ dân phố 5 - Phường Thiên Hương.',
        '',
        'Thực hiện chỉ đạo của Công an Phường Thiên Hương về Đề án 06 và chuẩn hóa dữ liệu dân cư, Ban điều hành Tổ dân phố 5 trân trọng thông báo lịch hướng dẫn kích hoạt định danh điện tử VNeID mức 2 và rà soát thông tin cư trú:',
        `- Thời gian: [Giờ] ngày [Ngày/Tháng/Năm].`,
        `- Địa điểm: [Nhà văn hóa TDP 5 / Trụ sở Công an Phường Thiên Hương].`,
        `- Hồ sơ cần mang theo: Căn cước công dân gắn chip bản gốc, điện thoại thông minh đã cài đặt ứng dụng VNeID và số điện thoại chính chủ.${noteLine}`,
        '',
        'Đề nghị các công dân chưa định danh mức 2 khẩn trương sắp xếp tham gia đúng thời gian quy định.',
        '',
        'Trân trọng thông báo!',
        'TM. BAN ĐIỀU HÀNH TỔ DÂN PHỐ 5',
      ].join('\n'),
    };
  }

  return {
    title: topic.trim()
      ? `Thông báo V/v ${topic.trim().slice(0, 90)}`
      : 'Thông báo của Ban điều hành Tổ dân phố 5 - Phường Thiên Hương',
    category: 'Thông tin chung',
    content: [
      'Kính gửi: Toàn thể các hộ gia đình thuộc Tổ dân phố 5 - Phường Thiên Hương.',
      '',
      'Ban điều hành Tổ dân phố 5 xin trân trọng thông báo tới Quý cư dân nội dung sau:',
      topic.trim()
        ? `- Nội dung: ${topic.trim()}.`
        : '- Nội dung: [Nhập nội dung chi tiết thông báo tại đây].',
      '- Thời gian áp dụng: Từ ngày [Ngày/Tháng/Năm].',
      '- Địa điểm / Đầu mối liên hệ: Nhà văn hóa Tổ dân phố 5 hoặc phản hồi trực tiếp qua Cổng Thông Tin Tổ Dân Phố 5.',
      '',
      'Kính mong Quý hộ gia đình phối hợp thực hiện nghiêm túc.',
      '',
      'Trân trọng thông báo!',
      'TM. BAN ĐIỀU HÀNH TỔ DÂN PHỐ 5',
    ].join('\n'),
  };
}

function buildFallbackReply(params: {
  kind: 'feedback' | 'service';
  title: string;
  category: string;
  residentName: string;
  householdCode: string;
  status: string;
}): string {
  const honorific = params.residentName
    ? `Ông/Bà ${params.residentName} (Hộ ${params.householdCode})`
    : `Quý cư dân (Hộ ${params.householdCode})`;

  if (params.kind === 'service') {
    if (params.status === 'resolved') {
      return `Kính gửi ${honorific}, Ban điều hành Tổ dân phố 5 - Phường Thiên Hương đã hoàn tất xử lý hồ sơ "${params.category || params.title}". Kính mời Ông/Bà tải tệp kết quả điện tử đính kèm bên dưới hoặc liên hệ Ban điều hành tại Nhà văn hóa TDP 5 trong giờ hành chính để nhận bản xác nhận giấy (nếu cần). Trân trọng!`;
    }
    if (params.status === 'rejected') {
      return `Kính gửi ${honorific}, Ban điều hành Tổ dân phố 5 đã tiếp nhận hồ sơ "${params.category || params.title}" của hộ gia đình. Tuy nhiên hồ sơ hiện cần bổ sung/đối chiếu thêm thông tin CCCD hoặc giấy tờ cư trú hợp lệ. Kính đề nghị Ông/Bà kiểm tra lại và gửi bổ sung để Tổ dân phố kịp thời giải quyết. Trân trọng!`;
    }
    return `Kính gửi ${honorific}, Ban điều hành Tổ dân phố 5 - Phường Thiên Hương đã tiếp nhận hồ sơ "${params.category || params.title}" của hộ gia đình. Tổ dân phố đang tiến hành kiểm tra, đối chiếu sổ hộ khẩu điện tử và sẽ phản hồi kết quả tới Ông/Bà trong thời gian sớm nhất. Trân trọng!`;
  }

  if (params.status === 'resolved') {
    return `Kính gửi ${honorific}, cảm ơn Ông/Bà đã gửi phản ánh về "${params.title}" (${params.category}). Ban điều hành Tổ dân phố 5 đã phối hợp kiểm tra thực tế và hoàn tất xử lý nội dung nêu trên. Kính mong Ông/Bà tiếp tục đồng hành, đóng góp ý kiến để xây dựng khu dân cư ngày càng văn minh, an toàn. Trân trọng!`;
  }
  return `Kính gửi ${honorific}, Ban điều hành Tổ dân phố 5 - Phường Thiên Hương đã tiếp nhận phản ánh "${params.title}" thuộc nhóm ${params.category}. Tổ dân phố đang cử cán bộ phụ trách kiểm tra hiện trường và phối hợp đơn vị liên quan khắc phục, sau đó sẽ thông báo kết quả chính thức tới gia đình. Trân trọng!`;
}

export const adminAiService = {
  async generateOverviewReport(
    metrics: OverviewReportMetrics
  ): Promise<AiReportResult> {
    try {
      const res = await fetch('/api/admin-ai/report', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(metrics),
      });
      if (res.ok) {
        const data = (await res.json()) as { report?: string };
        if (data.report?.trim()) {
          return { report: data.report.trim(), source: 'gemini' };
        }
      }
    } catch {
      // Fall through cleanly to local administrative template generator
    }
    return {
      report: buildFallbackReport(metrics),
      source: 'template',
    };
  },

  async draftAnnouncement(params: {
    topic: string;
    preset?: string;
  }): Promise<AiDraftAnnouncementResult> {
    try {
      const res = await fetch('/api/admin-ai/draft-announcement', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(params),
      });
      if (res.ok) {
        const data = (await res.json()) as {
          title?: string;
          category?: string;
          content?: string;
        };
        if (data.title && data.content) {
          return {
            title: data.title.trim(),
            category: normalizeCategory(data.category),
            content: data.content.trim(),
            source: 'gemini',
          };
        }
      }
    } catch {
      // Fall through cleanly to administrative template generator
    }
    const fallback = buildFallbackAnnouncement(params.topic, params.preset);
    return { ...fallback, source: 'template' };
  },

  async suggestCitizenReply(params: {
    kind: 'feedback' | 'service';
    title: string;
    category: string;
    content: string;
    residentName: string;
    householdCode: string;
    status: string;
  }): Promise<AiReplySuggestionResult> {
    try {
      const res = await fetch('/api/admin-ai/suggest-reply', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(params),
      });
      if (res.ok) {
        const data = (await res.json()) as { reply?: string };
        if (data.reply?.trim()) {
          return { reply: data.reply.trim(), source: 'gemini' };
        }
      }
    } catch {
      // Fall through cleanly to polite administrative reply template
    }
    return {
      reply: buildFallbackReply(params),
      source: 'template',
    };
  },
};
