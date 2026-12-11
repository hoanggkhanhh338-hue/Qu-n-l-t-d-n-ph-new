import {
  AdminServiceType,
  EmergencyCategory,
  FeedbackCategory,
} from '@/src/types/models';

export interface AiDraftFeedbackParams {
  category: FeedbackCategory;
  topicHint?: string;
  keywords?: string;
  residentName: string;
  householdCode: string;
  address: string;
}

export interface AiDraftFeedbackResult {
  title: string;
  content: string;
  source: 'gemini' | 'template';
}

export interface AiDraftServiceParams {
  serviceType: AdminServiceType;
  notes?: string;
  residentName: string;
  cccd: string;
  householdCode: string;
  address: string;
}

export interface AiDraftServiceResult {
  reason: string;
  source: 'gemini' | 'template';
}

export interface AiDraftEmergencyParams {
  category: EmergencyCategory;
  notes?: string;
  residentName: string;
  phone: string;
  householdCode: string;
  address: string;
}

export interface AiDraftEmergencyResult {
  message: string;
  source: 'gemini' | 'template';
}

function buildFallbackFeedback(
  params: AiDraftFeedbackParams
): { title: string; content: string } {
  const kw = (params.keywords || '').trim();
  const topic = `${params.topicHint || ''} ${kw}`.toLowerCase();
  const hhInfo = [
    params.householdCode ? `Hộ ${params.householdCode}` : '',
    params.address || 'Tổ dân phố 5 - Phường Thiên Hương',
  ]
    .filter(Boolean)
    .join(' · ');

  const senderFooter = [
    `Thông tin hộ kiến nghị: ${params.residentName || 'Cư dân TDP 5'} (${hhInfo}).`,
    'Kính mong Ban điều hành sớm xem xét và có phương án xử lý. Xin trân trọng cảm ơn!',
  ].join('\n');

  if (
    topic.includes('pccc') ||
    topic.includes('cháy') ||
    topic.includes('bình chữa cháy')
  ) {
    return {
      title: kw
        ? `Kiến nghị kiểm tra an toàn PCCC: ${kw.slice(0, 65)}`
        : 'Kiến nghị kiểm tra an toàn PCCC và thiết bị chữa cháy khu dân cư',
      content: [
        'Kính gửi: Ban điều hành Tổ dân phố 5 - Phường Thiên Hương.',
        '',
        kw
          ? `Gia đình xin phản ánh tình trạng liên quan đến an toàn phòng cháy chữa cháy tại khu vực ${params.address || 'ngõ/khu dân cư'}: ${kw}.`
          : `Qua quan sát thực tế tại khu vực ${params.address || 'ngõ/khu dân cư Tổ dân phố 5'}, gia đình nhận thấy một số điểm có nguy cơ mất an toàn PCCC (dây dẫn chằng chịt, lối thoát nạn bị cản trở hoặc bình chữa cháy công cộng cần kiểm tra áp suất).`,
        'Kính đề nghị Ban điều hành phối hợp tổ liên gia an toàn PCCC kiểm tra hiện trường, nhắc nhở các hộ liên quan và bổ sung phương án đảm bảo an toàn chung.',
        '',
        senderFooter,
      ].join('\n'),
    };
  }

  if (params.category === 'Hạ tầng điện/nước') {
    return {
      title: kw
        ? `Phản ánh sự cố hạ tầng điện/nước: ${kw.slice(0, 65)}`
        : 'Kiến nghị kiểm tra, khắc phục sự cố hạ tầng điện chiếu sáng / cấp thoát nước',
      content: [
        'Kính gửi: Ban điều hành Tổ dân phố 5 - Phường Thiên Hương.',
        '',
        kw
          ? `Gia đình xin phản ánh sự cố hạ tầng kỹ thuật tại khu vực ${params.address || 'Tổ dân phố 5'}: ${kw}.`
          : `Hiện nay tại tuyến ngõ gần khu vực ${params.address || 'Tổ dân phố 5'} đang phát sinh sự cố hạ tầng (đèn chiếu sáng công cộng hỏng / đường ống cấp thoát nước rò rỉ hoặc mặt đường xuống cấp), gây bất tiện và mất an toàn cho việc đi lại, sinh hoạt của các hộ dân.`,
        'Kính đề nghị Ban điều hành cử cán bộ kiểm tra thực tế và liên hệ đơn vị điện lực/cấp nước kịp thời khắc phục.',
        '',
        senderFooter,
      ].join('\n'),
    };
  }

  if (params.category === 'Vệ sinh môi trường') {
    return {
      title: kw
        ? `Phản ánh vệ sinh môi trường: ${kw.slice(0, 65)}`
        : 'Kiến nghị xử lý điểm tồn đọng rác thải và đảm bảo vệ sinh môi trường',
      content: [
        'Kính gửi: Ban điều hành Tổ dân phố 5 - Phường Thiên Hương.',
        '',
        kw
          ? `Gia đình xin phản ánh vấn đề vệ sinh môi trường tại khu vực ${params.address || 'Tổ dân phố 5'}: ${kw}.`
          : `Thời gian gần đây tại khu vực gần ${params.address || 'tuyến ngõ Tổ dân phố 5'} xuất hiện tình trạng tồn đọng rác sinh hoạt / mùi hôi / cống rãnh bị ứ đọng, ảnh hưởng trực tiếp tới mỹ quan khu dân cư và sức khỏe cộng đồng.`,
        'Kính đề nghị Ban điều hành nhắc nhở thu gom đúng giờ quy định và phối hợp đơn vị vệ sinh môi trường tổng dọn khu vực này.',
        '',
        senderFooter,
      ].join('\n'),
    };
  }

  if (params.category === 'An ninh trật tự') {
    return {
      title: kw
        ? `Phản ánh an ninh trật tự: ${kw.slice(0, 65)}`
        : 'Kiến nghị tăng cường đảm bảo an ninh trật tự khu dân cư',
      content: [
        'Kính gửi: Ban điều hành Tổ dân phố 5 - Phường Thiên Hương.',
        '',
        kw
          ? `Gia đình xin báo cáo tình hình an ninh trật tự tại khu vực ${params.address || 'Tổ dân phố 5'}: ${kw}.`
          : `Hiện tại khu vực gần ${params.address || 'tuyến ngõ Tổ dân phố 5'} phát sinh tình trạng ảnh hưởng đến an ninh trật tự (tụ tập gây ồn vào giờ nghỉ, đỗ xe chắn lối đi chung hoặc có biểu hiện nghi vấn mất an toàn).`,
        'Kính đề nghị Ban điều hành phối hợp cùng lực lượng bảo vệ dân phố và Công an Phường Thiên Hương kiểm tra, nhắc nhở kịp thời để giữ bình yên cho khu dân cư.',
        '',
        senderFooter,
      ].join('\n'),
    };
  }

  return {
    title: kw
      ? `Kiến nghị tới Ban điều hành: ${kw.slice(0, 65)}`
      : 'Phản ánh, kiến nghị đóng góp ý kiến xây dựng Tổ dân phố 5',
    content: [
      'Kính gửi: Ban điều hành Tổ dân phố 5 - Phường Thiên Hương.',
      '',
      kw
        ? `Gia đình xin gửi nội dung phản ánh/kiến nghị cụ thể như sau: ${kw}.`
        : `Gia đình xin gửi ý kiến đóng góp tới Ban điều hành về tình hình sinh hoạt chung tại khu vực ${params.address || 'Tổ dân phố 5'}, kính mong Ban điều hành xem xét và hỗ trợ giải quyết phù hợp.`,
      '',
      senderFooter,
    ].join('\n'),
  };
}

function buildFallbackServiceReason(params: AiDraftServiceParams): string {
  const name = params.residentName || '[Họ và tên công dân]';
  const cccd = params.cccd || '[Số CCCD]';
  const hhCode = params.householdCode || 'TDP5';
  const address = params.address || 'Tổ dân phố 5 - Phường Thiên Hương';
  const notes = (params.notes || '').trim();
  const noteSentence = notes ? `\n- Thông tin bổ sung: ${notes}.` : '';

  const header = [
    'Kính gửi: Ban điều hành Tổ dân phố 5 - Phường Thiên Hương.',
    `Tôi tên là: ${name} · Số CCCD: ${cccd}.`,
    `Thường trú / Cư trú tại: Hộ khẩu mã ${hhCode}, địa chỉ ${address}.`,
    '',
  ].join('\n');

  const pledge =
    '\n\nTôi xin cam đoan toàn bộ thông tin kê khai trên là hoàn toàn đúng sự thật và xin chịu trách nhiệm trước pháp luật. Rất mong Ban điều hành Tổ dân phố 5 xem xét, hỗ trợ giải quyết. Xin trân trọng cảm ơn!';

  switch (params.serviceType) {
    case 'Xác nhận thông tin cư trú':
      return (
        header +
        `Nay tôi làm đơn này kính đề nghị Ban điều hành Tổ dân phố 5 kiểm tra, đối chiếu sổ bộ dân cư và hỗ trợ xác nhận thông tin cư trú cho tôi / hộ gia đình để phục vụ giải quyết thủ tục hành chính cá nhân (bổ sung hồ sơ học tập, công tác hoặc giao dịch dân sự theo quy định).${noteSentence}` +
        pledge
      );
    case 'Khai báo tạm trú/tạm vắng':
      return (
        header +
        `Nay tôi thực hiện khai báo thông tin biến động cư trú (đăng ký tạm trú / khai báo tạm vắng) tại địa chỉ ${address} để Ban điều hành Tổ dân phố 5 cập nhật kịp thời vào danh sách quản lý nhân khẩu của Tổ dân phố và phối hợp hướng dẫn thủ tục với Công an Phường Thiên Hương.${noteSentence}` +
        pledge
      );
    case 'Giấy giới thiệu sinh hoạt':
      return (
        header +
        `Nay tôi kính đề nghị Ban điều hành Tổ dân phố 5 xem xét cấp / xác nhận Giấy giới thiệu sinh hoạt khu dân cư (sinh hoạt đoàn thể, học sinh/sinh viên hoặc chuyển sinh hoạt tại địa phương) theo đúng quy định hiện hành.${noteSentence}` +
        pledge
      );
    default:
      return (
        header +
        `Nay tôi viết đề nghị này kính trình Ban điều hành Tổ dân phố 5 xem xét xác nhận tình trạng thực tế / hoàn cảnh cư trú của hộ gia đình tại địa phương để hoàn thiện hồ sơ theo yêu cầu của cơ quan tiếp nhận.${noteSentence}` +
        pledge
      );
  }
}

function buildFallbackEmergencyAlert(params: AiDraftEmergencyParams): string {
  const name = params.residentName || 'Cư dân TDP 5';
  const phone = params.phone || 'Chưa rõ SĐT';
  const hhCode = params.householdCode || 'TDP5';
  const address = params.address || 'Tổ dân phố 5 - Phường Thiên Hương';
  const notes = (params.notes || '').trim();

  const detailByCategory: Record<EmergencyCategory, string> = {
    'Cháy nổ / PCCC':
      'PHÁT HIỆN NGUY CƠ CHÁY NỔ / CÓ KHÓI LỬA! Cần lực lượng PCCC tại chỗ và hỗ trợ sơ tán khẩn cấp.',
    'An ninh trật tự':
      'SỰ CỐ AN NINH TRẬT TỰ KHẨN CẤP! Đề nghị Ban điều hành và Công an khu vực hỗ trợ can thiệp ngay.',
    'Sự cố điện / nước nghiêm trọng':
      'SỰ CỐ ĐIỆN / NƯỚC NGHIÊM TRỌNG (chập điện, đứt dây hoặc vỡ ống nước lớn)! Cần ngắt nguồn và xử lý gấp.',
    'Y tế khẩn cấp':
      'TRƯỜNG HỢP Y TẾ KHẨN CẤP! Cần hỗ trợ sơ cứu ban đầu và gọi xe cấp cứu kịp thời.',
  };

  return [
    `[KHẨN CẤP SOS - ${params.category.toUpperCase()}]`,
    notes ? `Tình huống: ${notes}` : detailByCategory[params.category],
    `Vị trí chính xác: ${address} (Mã hộ: ${hhCode})`,
    `Người báo: ${name} · Liên hệ ngay: ${phone}`,
  ].join('\n');
}

async function fetchJsonWithTimeout<T>(
  url: string,
  payload: unknown,
  timeoutMs = 10000
): Promise<T | null> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      signal: controller.signal,
    });
    if (!res.ok) return null;
    return (await res.json()) as T;
  } finally {
    clearTimeout(timer);
  }
}

export const residentAiService = {
  async draftFeedback(
    params: AiDraftFeedbackParams
  ): Promise<AiDraftFeedbackResult> {
    try {
      const data = await fetchJsonWithTimeout<{ title?: string; content?: string }>(
        '/api/resident-ai/draft-feedback',
        params
      );
      if (data?.title?.trim() && data?.content?.trim()) {
        return {
          title: data.title.trim(),
          content: data.content.trim(),
          source: 'gemini',
        };
      }
    } catch {
      // Fall through cleanly to local Vietnamese feedback template
    }
    const fallback = buildFallbackFeedback(params);
    return { ...fallback, source: 'template' };
  },

  async draftServiceReason(
    params: AiDraftServiceParams
  ): Promise<AiDraftServiceResult> {
    try {
      const data = await fetchJsonWithTimeout<{ reason?: string }>(
        '/api/resident-ai/draft-service',
        params
      );
      if (data?.reason?.trim()) {
        return {
          reason: data.reason.trim(),
          source: 'gemini',
        };
      }
    } catch {
      // Fall through cleanly to local formal Vietnamese petition template
    }
    return {
      reason: buildFallbackServiceReason(params),
      source: 'template',
    };
  },

  async draftEmergencyAlert(
    params: AiDraftEmergencyParams
  ): Promise<AiDraftEmergencyResult> {
    try {
      const data = await fetchJsonWithTimeout<{ message?: string }>(
        '/api/resident-ai/draft-emergency',
        params
      );
      if (data?.message?.trim()) {
        return {
          message: data.message.trim(),
          source: 'gemini',
        };
      }
    } catch {
      // Fall through cleanly to concise SOS template
    }
    return {
      message: buildFallbackEmergencyAlert(params),
      source: 'template',
    };
  },
};
