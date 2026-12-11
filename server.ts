import 'dotenv/config';
import express, { type Request, type Response } from 'express';
import fs from 'fs';
import http from 'http';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

function getServerGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY || process.env.VITE_GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') return null;
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: { 'User-Agent': 'aistudio-build' },
    },
  });
}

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
  const httpServer = http.createServer(app);
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ ok: true });
  });

  app.post('/api/assistant/chat', async (req: Request, res: Response) => {
    try {
      const ai = getServerGeminiClient();
      if (!ai) {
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

  // Admin AI Copilot 1: Executive Data Summary & Report Generation
  app.post('/api/admin-ai/report', async (req: Request, res: Response) => {
    try {
      const ai = getServerGeminiClient();
      if (!ai) {
        res.status(503).json({ error: 'API_KEY_NOT_CONFIGURED' });
        return;
      }

      const metrics = req.body as Record<string, unknown>;
      if (!metrics || typeof metrics !== 'object') {
        res.status(400).json({ error: 'Thiếu dữ liệu thống kê đầu vào.' });
        return;
      }

      const prompt = [
        'Hãy đóng vai Thư ký hành chính của Tổ dân phố 5 - Phường Thiên Hương.',
        'Dựa trên số liệu thống kê thực tế dưới đây, hãy viết một **Báo cáo tổng hợp tình hình Tổ dân phố 5 - Phường Thiên Hương** bằng tiếng Việt chuẩn văn phong hành chính công, súc tích, rõ ràng, tuyệt đối chỉ sử dụng đúng các con số được cung cấp (không tự bịa số liệu):',
        '',
        JSON.stringify(metrics, null, 2),
        '',
        'Báo cáo bắt buộc có đủ 4 phần đánh số rõ ràng:',
        '1. Tình hình biến động dân cư & định danh điện tử (VNeID).',
        '2. Kết quả thu phí & các quỹ đóng góp.',
        '3. Tình hình an ninh trật tự, khẩn cấp & giải quyết kiến nghị cư dân.',
        '4. Đề xuất trọng tâm công tác tuần/tháng tới (dựa sát vào các tồn đọng thực tế trong số liệu).',
        '',
        'Độ dài khoảng 250–380 từ, định dạng văn bản sạch sẽ (không dùng bảng markdown phức tạp, có thể dùng gạch đầu dòng rõ ràng).',
      ].join('\n');

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: prompt,
        config: {
          systemInstruction:
            'Bạn là Trợ lý AI Quản trị của Ban điều hành Tổ dân phố 5 - Phường Thiên Hương. Luôn viết tiếng Việt trang trọng, chính xác số liệu, không bịa đặt.',
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        },
      });

      const report = response.text?.trim();
      if (!report) {
        res.status(502).json({ error: 'Không nhận được nội dung báo cáo từ AI.' });
        return;
      }
      res.json({ report });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Lỗi máy chủ AI';
      res.status(500).json({ error: message });
    }
  });

  // Admin AI Copilot 2: Administrative Announcement Drafting (Structured JSON)
  app.post('/api/admin-ai/draft-announcement', async (req: Request, res: Response) => {
    try {
      const ai = getServerGeminiClient();
      if (!ai) {
        res.status(503).json({ error: 'API_KEY_NOT_CONFIGURED' });
        return;
      }

      const body = req.body as { topic?: string; preset?: string };
      const topic = typeof body?.topic === 'string' ? body.topic.trim().slice(0, 800) : '';
      const preset = typeof body?.preset === 'string' ? body.preset.trim().slice(0, 200) : '';

      if (!topic && !preset) {
        res.status(400).json({ error: 'Vui lòng nhập từ khóa hoặc chọn mẫu gợi ý.' });
        return;
      }

      const prompt = [
        'Hãy soạn thảo một Thông báo chính thức của Ban điều hành Tổ dân phố 5 - Phường Thiên Hương gửi tới các hộ gia đình.',
        preset ? `- Chủ đề mẫu: ${preset}` : '',
        topic ? `- Ý chính / từ khóa cần truyền đạt: ${topic}` : '',
        '- Yêu cầu: Văn phong hành chính chuẩn mực, lịch sự, rõ ràng (Kính gửi các hộ gia đình, thời gian/địa điểm/lưu ý thực hiện). Nếu người dùng chưa nêu ngày giờ cụ thể, dùng chỗ trống dễ điền như "[Thời gian]" hoặc "[Địa điểm]".',
        '- Chọn 1 danh mục phù hợp nhất trong 4 giá trị: "Khẩn cấp", "Lịch họp", "Thu phí", "Thông tin chung".',
      ]
        .filter(Boolean)
        .join('\n');

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: prompt,
        config: {
          systemInstruction:
            'Bạn là Trợ lý soạn thảo văn bản hành chính của Tổ dân phố 5 - Phường Thiên Hương.',
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              title: {
                type: Type.STRING,
                description: 'Tiêu đề thông báo ngắn gọn, trang trọng.',
              },
              category: {
                type: Type.STRING,
                description:
                  'Một trong các giá trị: Khẩn cấp, Lịch họp, Thu phí, Thông tin chung.',
              },
              content: {
                type: Type.STRING,
                description: 'Toàn bộ nội dung thông báo chuẩn hành chính.',
              },
            },
            required: ['title', 'category', 'content'],
          },
        },
      });

      const raw = (response.text ?? '{}').trim();
      const parsed = JSON.parse(raw) as {
        title?: string;
        category?: string;
        content?: string;
      };
      if (!parsed.title || !parsed.content) {
        res.status(502).json({ error: 'AI trả về định dạng không đầy đủ.' });
        return;
      }
      res.json({
        title: parsed.title,
        category: parsed.category || 'Thông tin chung',
        content: parsed.content,
      });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Lỗi máy chủ AI';
      res.status(500).json({ error: message });
    }
  });

  // Admin AI Copilot 3: Citizen Reply Suggestion (Feedbacks & Admin Services)
  app.post('/api/admin-ai/suggest-reply', async (req: Request, res: Response) => {
    try {
      const ai = getServerGeminiClient();
      if (!ai) {
        res.status(503).json({ error: 'API_KEY_NOT_CONFIGURED' });
        return;
      }

      const body = req.body as {
        kind?: 'feedback' | 'service';
        title?: string;
        category?: string;
        content?: string;
        residentName?: string;
        householdCode?: string;
        status?: string;
      };

      if (!body?.content && !body?.title) {
        res.status(400).json({ error: 'Thiếu nội dung kiến nghị hoặc hồ sơ cư dân.' });
        return;
      }

      const isService = body.kind === 'service';
      const prompt = [
        `Hãy soạn một câu trả lời ngắn gọn, lịch sự, chuẩn mực hành chính thay mặt Ban điều hành Tổ dân phố 5 - Phường Thiên Hương gửi tới cư dân ${body.residentName || ''} (Hộ ${body.householdCode || ''}).`,
        isService
          ? `- Loại hồ sơ dịch vụ hành chính: ${body.category || body.title || ''}`
          : `- Danh mục phản ánh: ${body.category || ''}\n- Tiêu đề: ${body.title || ''}`,
        `- Nội dung cư dân gửi: ${String(body.content || '').slice(0, 1200)}`,
        `- Trạng thái dự kiến cập nhật: ${body.status || 'processing'}`,
        '- Yêu cầu: Khoảng 3–5 câu, xưng hô "Ban điều hành Tổ dân phố 5" và "Ông/Bà" hoặc "Quý cư dân", thể hiện rõ đã tiếp nhận/hướng dẫn bước xử lý tiếp theo hoặc thông báo hoàn thành/bổ sung phù hợp với trạng thái.',
      ].join('\n');

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: prompt,
        config: {
          systemInstruction:
            'Bạn là cán bộ Ban điều hành Tổ dân phố 5 - Phường Thiên Hương. Viết phản hồi tiếng Việt chuẩn mực, tôn trọng và thiết thực.',
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        },
      });

      const reply = response.text?.trim();
      if (!reply) {
        res.status(502).json({ error: 'Không nhận được gợi ý phản hồi từ AI.' });
        return;
      }
      res.json({ reply });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Lỗi máy chủ AI';
      res.status(500).json({ error: message });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr:
          process.env.DISABLE_HMR === 'true'
            ? false
            : { server: httpServer },
      },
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
  httpServer.listen(port, '0.0.0.0', () => {
    console.log(`TDP 5 server listening on http://0.0.0.0:${port}`);
  });
}

void startServer();
