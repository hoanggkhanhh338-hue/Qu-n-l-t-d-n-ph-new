import { FeeCampaign, VietQRSettings } from '@/src/types/models';

export const MAX_FIRESTORE_ATTACHMENT_BYTES = 290 * 1024; // Strictly under 300KB

export function formatVND(amount: number): string {
  return new Intl.NumberFormat('vi-VN', {
    style: 'currency',
    currency: 'VND',
    maximumFractionDigits: 0,
  }).format(amount);
}

export function formatDateVN(isoDate: string): string {
  if (!isoDate) return '—';
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return isoDate;
  return new Intl.DateTimeFormat('vi-VN', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  }).format(date);
}

export function formatDateTimeVN(isoDate: string): string {
  if (!isoDate) return '—';
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return isoDate;
  return new Intl.DateTimeFormat('vi-VN', {
    hour: '2-digit',
    minute: '2-digit',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  }).format(date);
}

export function buildVietQRUrl(
  campaign: FeeCampaign,
  amount: number,
  householdCode: string,
  settings?: VietQRSettings | null
): string {
  const bankId = (settings?.bankId || campaign.bankId || '').trim();
  const accountNo = (settings?.accountNo || campaign.accountNo || '').trim();
  const accountName = (settings?.accountName || campaign.accountName || '').trim();
  if (!bankId || !accountNo) return '';
  const transferContent = `${householdCode} - ${campaign.title}`;
  const params = new URLSearchParams({
    amount: String(amount),
    addInfo: transferContent,
    accountName,
  });
  return `https://img.vietqr.io/image/${encodeURIComponent(bankId)}-${encodeURIComponent(accountNo)}-compact2.png?${params.toString()}`;
}

export function buildTransferContent(householdCode: string, campaignTitle: string): string {
  return `${householdCode} - ${campaignTitle}`;
}

export function getBase64ByteLength(dataUrl: string): number {
  return new Blob([dataUrl]).size;
}

/**
 * Compress an image File to a JPEG Base64 Data URL strictly under 300KB
 * so it can be stored directly inside Cloud Firestore documents.
 */
export function compressImageToBase64(
  file: File,
  maxBytes: number = MAX_FIRESTORE_ATTACHMENT_BYTES
): Promise<string> {
  return new Promise((resolve, reject) => {
    if (!file.type.startsWith('image/')) {
      reject(new Error('Tệp được chọn không phải định dạng hình ảnh.'));
      return;
    }

    const objectUrl = URL.createObjectURL(file);
    const img = new Image();

    img.onload = () => {
      try {
        const dimensionSteps = [1280, 960, 720, 540, 400];
        const qualitySteps = [0.82, 0.7, 0.56, 0.42, 0.3, 0.22];

        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          URL.revokeObjectURL(objectUrl);
          reject(new Error('Trình duyệt không hỗ trợ xử lý nén ảnh.'));
          return;
        }

        let bestResult = '';

        for (const maxDim of dimensionSteps) {
          let width = img.naturalWidth || img.width;
          let height = img.naturalHeight || img.height;

          if (width > maxDim || height > maxDim) {
            if (width >= height) {
              height = Math.round((height * maxDim) / width);
              width = maxDim;
            } else {
              width = Math.round((width * maxDim) / height);
              height = maxDim;
            }
          }

          canvas.width = Math.max(1, width);
          canvas.height = Math.max(1, height);
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(0, 0, canvas.width, canvas.height);
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

          for (const quality of qualitySteps) {
            const candidate = canvas.toDataURL('image/jpeg', quality);
            bestResult = candidate;
            if (getBase64ByteLength(candidate) <= maxBytes) {
              URL.revokeObjectURL(objectUrl);
              resolve(candidate);
              return;
            }
          }
        }

        URL.revokeObjectURL(objectUrl);
        if (bestResult && getBase64ByteLength(bestResult) <= 300 * 1024) {
          resolve(bestResult);
        } else {
          reject(
            new Error('Ảnh có kích thước quá lớn, không thể nén xuống dưới 300KB.')
          );
        }
      } catch (err) {
        URL.revokeObjectURL(objectUrl);
        reject(err instanceof Error ? err : new Error('Lỗi khi nén hình ảnh.'));
      }
    };

    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error('Không thể đọc hình ảnh từ thiết bị.'));
    };

    img.src = objectUrl;
  });
}

/**
 * Prepare an attachment file (image or document) as a Base64 Data URL under 300KB
 * for direct storage in Cloud Firestore without Firebase Storage.
 */
export async function prepareAttachmentForFirestore(
  file: File,
  maxBytes: number = MAX_FIRESTORE_ATTACHMENT_BYTES
): Promise<{ dataUrl: string; byteSize: number }> {
  if (file.type.startsWith('image/')) {
    const dataUrl = await compressImageToBase64(file, maxBytes);
    return { dataUrl, byteSize: getBase64ByteLength(dataUrl) };
  }

  const rawDataUrl = await readFileAsDataUrl(file);
  const byteSize = getBase64ByteLength(rawDataUrl);
  if (byteSize > maxBytes) {
    throw new Error(
      'Tệp đính kèm không phải ảnh cần có dung lượng Base64 dưới 300KB để lưu trực tiếp vào Firestore.'
    );
  }
  return { dataUrl: rawDataUrl, byteSize };
}

export function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Không thể đọc tệp đính kèm'));
    reader.readAsDataURL(file);
  });
}

export function downloadAttachment(url: string | undefined, fileName: string): void {
  if (!url) return;
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

export function generateId(prefix: string): string {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
}
