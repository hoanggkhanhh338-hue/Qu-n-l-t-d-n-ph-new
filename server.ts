import 'dotenv/config';
import express, { type Request, type Response } from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, ThinkingLevel } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

interface IncomingChatMessage {
  role: 'user' | 'assistant';
  content: string;
}

interface ResidentContext {
  residentName?: string;
  householdCode?: string;
  unpaidCount?: number;
  bankConfigured?: boolean;
}

function buildSystemInstruction(context?: ResidentContext): string {
  const contextLines: string[] = [];
  if (context?.residentName) {
    contextLines.push(`- Cư dân đang trò chuyện: ${context.residentName}`);
  }
  if (context?.householdCode) {
    contextLines.push(`- Mã hộ khẩu của cư dân: ${context.householdCode}`);
  }
  if (typeof context?.unpaidCount === 'number') {
    contextLines.push(
      context.unpaidCount > 0
        ? `- Số khoản thu hộ gia đình chưa hoàn thành hiện tại: ${context.unpaidCount} khoản`
        : '- Hộ gia đình hiện không có khoản thu chưa hoàn thành'
    );
  }
  if (typeof context?.bankConfigured === 'boolean') {
    contextLines.push(
      context.bankConfigured
        ? '- Trạng thái VietQR của Tổ dân phố: Đã cấu hình tài khoản nhận phí'
        : '- Trạng thái VietQR của Tổ dân phố: Ban điều hành chưa cấu hình tài khoản nhận phí'
    );
  }

  return [
    'Bạn là "Trợ lý số TDP 5" — trợ lý hỗ trợ cư dân trực tuyến của Cổng Thông Tin & Quản Lý Tổ Dân Phố 5 - Phường Thiên Hương.',
    'Nhiệm vụ của bạn là giải đáp rõ ràng, lịch sự, chính xác bằng tiếng Việt (xưng hô thân thiện, phù hợp cả người cao tuổi) về các thao tác trên cổng dịch vụ và thủ tục hành chính cư trú cơ bản.',
    '',
    'HƯỚNG DẪN NGHIỆP VỤ TRÊN CỔNG TỔ DÂN PHỐ 5 - PHƯỜNG THIÊN HƯƠNG:',
    '1. Đóng phí & Quét mã VietQR:',
    '   - Vào mục "Thu phí & VietQR" trên thanh điều hướng.',
    '   - Chọn khoản thu có trạng thái Chưa đóng hoặc Cần bổ sung, nhấn "Đóng phí ngay".',
    '   - Quét mã QR VietQR hiển thị trên màn hình (hoặc chuyển khoản theo đúng số tài khoản, số tiền và nội dung chuyển khoản hệ thống gợi ý).',
    '   - Chụp ảnh biên lai chuyển khoản thành công, tải ảnh lên (hệ thống tự động nén ảnh) rồi nhấn "Gửi minh chứng xác nhận".',
    '   - Sau khi gửi, trạng thái chuyển sang "Chờ duyệt" để Ban điều hành Tổ dân phố đối soát và xác nhận "Đã thanh toán".',
    '2. Gửi Phản ánh & Kiến nghị:',
    '   - Vào mục "Phản ánh & Kiến nghị", nhấn "Gửi phản ánh mới".',
    '   - Chọn nhóm vấn đề (Hạ tầng & Đèn đường, Vệ sinh môi trường, An ninh trật tự, Khác), nhập tiêu đề, vị trí cụ thể, mô tả chi tiết và đính kèm ảnh hiện trường (nếu có).',
    '   - Theo dõi tiến độ xử lý ("Chờ tiếp nhận", "Đang xử lý", "Đã hoàn thành") và phản hồi trực tiếp từ Ban điều hành.',
    '3. Hồ sơ hộ gia đình & Cập nhật nhân khẩu:',
    '   - Vào mục "Hồ sơ hộ gia đình" để xem thông tin hộ khẩu, địa chỉ, danh sách thành viên, trạng thái cư trú (Thường trú / Tạm trú / Tạm vắng) và định danh VNeID.',
    '   - Cư dân có thể cập nhật SĐT liên hệ hoặc thêm thành viên mới vào hộ để Tổ dân phố cập nhật danh sách.',
    '4. Thủ tục hành chính cơ bản (Tạm trú, Tạm vắng, VNeID):',
    '   - Đăng ký tạm trú / Khai báo tạm vắng: Chuẩn bị CCCD gắn chip và giấy tờ chứng minh chỗ ở hợp pháp (đối với tạm trú); có thể nộp trực tuyến qua Cổng Dịch vụ công Quốc gia / ứng dụng VNeID hoặc liên hệ Công an Phường Thiên Hương.',
    '   - Định danh điện tử VNeID: Mức 1 có thể tự đăng ký trên ứng dụng VNeID; Mức 2 cần mang CCCD gắn chip đến trực tiếp cơ quan Công an phường/xã để thu nhận thông tin sinh trắc học.',
    '   - Lưu ý: Với các hồ sơ pháp lý đặc thù, luôn khuyên cư dân đối chiếu hướng dẫn chính thức của Công an Phường Thiên Hương hoặc UBND Phường Thiên Hương.',
    '',
    'NGUYÊN TẮC TRẢ LỜI:',
    '- Trả lời ngắn gọn, chia ý hoặc từng bước dễ đọc, không dùng thuật ngữ kỹ thuật lập trình.',
    '- Không tự bịa đặt số điện thoại cá nhân, địa chỉ nhà riêng hoặc thông tin tài khoản ngân hàng không được cung cấp.',
    contextLines.length > 0 ? `\nNGỮ CẢNH HIỆN TẠI CỦA CƯ DÂN:\n${contextLines.join('\n')}` : '',
  ]
    .filter(Boolean)
    .join('\n');
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ ok: true });
  });

  app.post('/api/assistant/chat', async (req: Request, res: Response) => {
    try {
      const apiKey = process.env.GEMINI_API_KEY;
      if (!apiKey) {
        res.status(503).json({
          error:
            'Trợ lý số TDP 5 hiện chưa được cấu hình khóa API trên máy chủ.',
        });
        return;
      }

      const body = req.body as {
        messages?: unknown;
        context?: ResidentContext;
      };

      if (!Array.isArray(body?.messages) || body.messages.length === 0) {
        res.status(400).json({
          error: 'Vui lòng nhập nội dung câu hỏi trước khi gửi.',
        });
        return;
      }

      const sanitizedMessages: IncomingChatMessage[] = body.messages
        .slice(-12)
        .filter(
          (item): item is IncomingChatMessage =>
            typeof item === 'object' &&
            item !== null &&
            (item.role === 'user' || item.role === 'assistant') &&
            typeof item.content === 'string' &&
            item.content.trim().length > 0
        )
        .map((item) => ({
          role: item.role,
          content: item.content.trim().slice(0, 2000),
        }));

      if (sanitizedMessages.length === 0) {
        res.status(400).json({
          error: 'Nội dung tin nhắn không hợp lệ.',
        });
        return;
      }

      const ai = new GoogleGenAI({
        apiKey,
        httpOptions: {
          headers: { 'User-Agent': 'aistudio-build' },
        },
      });

      const contents = sanitizedMessages.map((msg) => ({
        role: msg.role === 'assistant' ? 'model' : 'user',
        parts: [{ text: msg.content }],
      }));

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents,
        config: {
          systemInstruction: buildSystemInstruction(body.context),
          thinkingConfig: {
            thinkingLevel: ThinkingLevel.LOW,
          },
        },
      });

      const reply = response.text?.trim();
      if (!reply) {
        res.status(502).json({
          error: 'Trợ lý số chưa nhận được phản hồi hợp lệ. Vui lòng thử lại.',
        });
        return;
      }

      res.json({ reply });
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : 'Không thể kết nối tới Trợ lý số lúc này.';
      res.status(500).json({
        error: `Lỗi xử lý trợ lý số: ${message}`,
      });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req: Request, res: Response) => {
      const indexHtml = path.join(distPath, 'index.html');
      if (fs.existsSync(indexHtml)) {
        res.sendFile(indexHtml);
      } else {
        res.status(404).send('Không tìm thấy bản dựng ứng dụng.');
      }
    });
  }

  const port = Number(process.env.PORT) || 3000;
  app.listen(port, '0.0.0.0', () => {
    console.log(`TDP 5 server listening on http://0.0.0.0:${port}`);
  });
}

void startServer();
