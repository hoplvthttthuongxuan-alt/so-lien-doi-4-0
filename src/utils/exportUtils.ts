import { readSheet } from 'read-excel-file/browser';
import writeXlsxFile, { type Row } from 'write-excel-file/browser';

export async function exportToExcel(
  rows: Record<string, string | number | boolean>[],
  sheetName: string,
  fileName: string
) {
  const keys = rows.length > 0 ? Object.keys(rows[0]) : ['ThongTin'];
  const headerRow: Row = keys.map((key) => ({
    value: key,
    fontWeight: 'bold' as const,
  }));

  const dataRows: Row[] = rows.map((row) =>
    keys.map((key) => {
      const val = row[key];
      if (typeof val === 'number') {
        return { type: Number, value: val };
      }
      if (typeof val === 'boolean') {
        return { type: Boolean, value: val };
      }
      return { type: String, value: String(val ?? '') };
    })
  );

  const targetName = fileName.endsWith('.xlsx') ? fileName : `${fileName}.xlsx`;
  await writeXlsxFile([headerRow, ...dataRows], {
    sheet: sheetName.slice(0, 31),
  }).toFile(targetName);
}

export function downloadExcelTemplate(kind: 'students' | 'classes' | 'scores') {
  if (kind === 'classes') {
    void exportToExcel(
      [
        {
          MaLop: '3C',
          TenLop: '3C',
          Khoi: 3,
          GVCN: 'Họ tên giáo viên chủ nhiệm',
          DiemTruong: 'Điểm trường chính',
          TenChiDoi: 'Chi đội 3C',
        },
      ],
      'MauDanhSachLop',
      'Mau_Nhap_Danh_Sach_Lop_TH_Thuong_Xuan.xlsx'
    );
  } else if (kind === 'students') {
    void exportToExcel(
      [
        {
          MaHS: 'TX26-001',
          HoTen: 'Nguyễn Văn Mẫu',
          NgaySinh: '2018-05-15',
          GioiTinh: 'Nam',
          Lop: '3A',
          DanToc: 'Kinh',
          TrangThai: 'doi_vien',
          ChucVu: 'Đội viên',
          TenSao: '',
        },
      ],
      'MauDanhSachHocSinh',
      'Mau_Nhap_Danh_Sach_Hoc_Sinh_TH_Thuong_Xuan.xlsx'
    );
  } else {
    void exportToExcel(
      [
        {
          Lop: '4A',
          Tuan: 1,
          Thang: 9,
          HocKy: 1,
          Ngay: '2026-09-12',
          DiemChuan: 100,
          DiemCong: 10,
          DiemTru: 0,
          GhiChu: 'Thực hiện tốt nề nếp, vệ sinh sạch sẽ',
        },
      ],
      'MauDiemThiDua',
      'Mau_Nhap_Diem_Thi_Dua_TH_Thuong_Xuan.xlsx'
    );
  }
}

function parseCsvText(text: string): Record<string, string>[] {
  const lines = text
    .replace(/^\uFEFF/, '')
    .split(/\r?\n/)
    .filter((l) => l.trim().length > 0);
  if (lines.length < 2) return [];

  const splitCsvLine = (line: string): string[] => {
    const result: string[] = [];
    let current = '';
    let inQuotes = false;
    for (let i = 0; i < line.length; i++) {
      const ch = line[i];
      if (ch === '"') {
        if (inQuotes && line[i + 1] === '"') {
          current += '"';
          i++;
        } else {
          inQuotes = !inQuotes;
        }
      } else if (ch === ',' && !inQuotes) {
        result.push(current.trim());
        current = '';
      } else {
        current += ch;
      }
    }
    result.push(current.trim());
    return result;
  };

  const headers = splitCsvLine(lines[0]);
  return lines.slice(1).map((line) => {
    const cols = splitCsvLine(line);
    const obj: Record<string, string> = {};
    headers.forEach((h, idx) => {
      if (h) obj[h] = (cols[idx] ?? '').trim();
    });
    return obj;
  });
}

export async function parseExcelOrCsvFile(file: File): Promise<Record<string, string>[]> {
  if (file.name.toLowerCase().endsWith('.csv')) {
    const text = await file.text();
    return parseCsvText(text);
  }

  const rows = await readSheet(file);
  if (!rows || rows.length < 2) return [];
  const headers = rows[0].map((cell) => String(cell ?? '').trim());
  return rows.slice(1).map((row) => {
    const clean: Record<string, string> = {};
    headers.forEach((header, idx) => {
      if (!header) return;
      const val = row[idx];
      if (val instanceof Date) {
        clean[header] = val.toISOString().slice(0, 10);
      } else {
        clean[header] = String(val ?? '').trim();
      }
    });
    return clean;
  });
}

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function exportToWordDocument(
  title: string,
  content: string,
  schoolHeader: { teamName: string; address: string; schoolYear: string },
  fileName: string
) {
  const paragraphs = content
    .split('\n')
    .map((line) => `<p style="margin:4pt 0;line-height:1.5;">${escapeHtml(line) || '&nbsp;'}</p>`)
    .join('');

  const html = `<!DOCTYPE html>
<html xmlns:o="urn:schemas-microsoft-com:office:office"
      xmlns:w="urn:schemas-microsoft-com:office:word"
      xmlns="http://www.w3.org/TR/REC-html40">
<head>
  <meta charset="utf-8" />
  <title>${escapeHtml(title)}</title>
  <style>
    body { font-family: "Times New Roman", serif; font-size: 13pt; color: #111827; margin: 2cm; }
    .header-table { width: 100%; border-collapse: collapse; margin-bottom: 16pt; }
    .header-table td { vertical-align: top; text-align: center; width: 50%; }
    h1 { text-align: center; font-size: 15pt; text-transform: uppercase; margin: 14pt 0 6pt; }
  </style>
</head>
<body>
  <table class="header-table">
    <tr>
      <td>
        <strong>ĐỘI TNTP HỒ CHÍ MINH</strong><br/>
        <strong>${escapeHtml(schoolHeader.teamName.toUpperCase())}</strong><br/>
        <span>${escapeHtml(schoolHeader.address)}</span>
      </td>
      <td>
        <strong>CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM</strong><br/>
        <span>Độc lập – Tự do – Hạnh phúc</span><br/>
        <em>Năm học ${escapeHtml(schoolHeader.schoolYear)}</em>
      </td>
    </tr>
  </table>
  <h1>${escapeHtml(title)}</h1>
  <div>${paragraphs}</div>
</body>
</html>`;

  const blob = new Blob(['\ufeff', html], { type: 'application/msword;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName.endsWith('.doc') ? fileName : `${fileName}.doc`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function exportJsonBackup(data: unknown, fileName: string) {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
