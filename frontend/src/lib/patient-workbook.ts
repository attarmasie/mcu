import ExcelJS, { type Cell, type DataValidation } from "exceljs";
import {
  createPatientSchema,
  type CreatePatientFormData,
} from "../schemas/patient.ts";

export const limit = 1000;
const columns = [
  ["full_name", "Nama lengkap *", 32, 255],
  ["date_of_birth", "Tanggal lahir *", 20],
  ["gender", "Jenis kelamin *", 20],
  ["patient_type", "Tipe pasien *", 20],
  ["phone_number", "Telepon *", 22, 20],
  ["medical_record_number", "No. rekam medis", 24, 100],
  ["hostel", "Asrama", 24],
  ["email", "Email", 32, 255],
  ["address", "Alamat", 36],
  ["emergency_contact_name", "Nama kontak darurat", 28, 255],
  ["emergency_contact_phone", "Telepon darurat", 22, 20],
  ["blood_type", "Golongan darah", 20],
  ["allergies", "Alergi", 36],
] as const;
const lists: Record<string, Record<string, string>> = {
  gender: { "Laki-laki": "male", Perempuan: "female", Lainnya: "other" },
  patient_type: { Santri: "student", Guru: "teacher", Umum: "general" },
  blood_type: Object.fromEntries(
    createPatientSchema.shape.blood_type.unwrap().options.map((v) => [v, v]),
  ),
};
const today = () =>
  new Date(Date.now() + 7 * 3600000).toISOString().slice(0, 10);
const count = (row: number) =>
  "SUMPRODUCT(--(TRIM($F$2:$F$" + (limit + 1) + ")=TRIM(F" + row + ")))";
function validation(
  key: string,
  row: number,
  max?: number,
): DataValidation | undefined {
  const base = {
    showErrorMessage: true,
    errorStyle: "stop",
    errorTitle: "Data tidak valid",
    allowBlank: ![
      "full_name",
      "date_of_birth",
      "gender",
      "patient_type",
      "phone_number",
    ].includes(key),
  };
  if (lists[key])
    return {
      ...base,
      type: "list",
      formulae: ['"' + Object.keys(lists[key]).join(",") + '"'],
      error: "Pilih nilai dari daftar.",
    };
  if (key === "medical_record_number")
    return {
      ...base,
      type: "custom",
      formulae: [`OR(F${row}="",AND(LEN(F${row})<=100,${count(row)}=1))`],
      error: "Nomor rekam medis harus unik dan maksimal 100 karakter.",
    };
  if (key === "date_of_birth")
    return {
      ...base,
      type: "custom",
      formulae: [
        `AND(ISNUMBER(B${row}),B${row}>=1,B${row}<=TODAY(),INT(B${row})=B${row})`,
      ],
      error: "Gunakan tanggal lahir yang valid, tidak melebihi hari ini.",
    };
  if (max)
    return {
      ...base,
      type: "textLength",
      operator: "between",
      formulae: [key === "full_name" ? 2 : base.allowBlank ? 0 : 1, max],
      error: "Periksa panjang isian, maksimal " + max + " karakter.",
    };
}

export async function makeTemplate() {
  const book = new ExcelJS.Workbook();
  const sheet = book.addWorksheet("Pasien", {
    views: [{ state: "frozen", ySplit: 1, xSplit: 1 }],
  });
  sheet.columns = columns.map(([, header, width]) => ({ header, width }));
  sheet.getRow(1).height = 32;
  columns.forEach(([key, , , max], i) => {
    const col = sheet.getColumn(i + 1);
    col.numFmt = key === "date_of_birth" ? "yyyy-mm-dd" : "@";
    const header = sheet.getCell(1, i + 1);
    header.fill = {
      type: "pattern",
      pattern: "solid",
      fgColor: { argb: i < 5 ? "FF08675F" : "FF2B425C" },
    };
    header.font = { bold: true, color: { argb: "FFFFFFFF" } };
    header.alignment = { vertical: "middle", horizontal: "center" };
    for (let n = 2; n <= limit + 1; n++) {
      const rule = validation(key, n, max);
      if (rule) sheet.getCell(n, i + 1).dataValidation = rule;
    }
  });
  sheet.addConditionalFormatting({
    ref: "F2:F" + (limit + 1),
    rules: [
      {
        type: "expression",
        priority: 1,
        formulae: [`AND(F2<>"",${count(2)}>1)`],
        style: {
          fill: {
            type: "pattern",
            pattern: "solid",
            bgColor: { argb: "FFFFBBBB" },
          },
        },
      },
    ],
  });
  const guide = book.addWorksheet("Petunjuk");
  guide.getColumn(1).width = 110;
  for (const line of [
    "KLINIK ATTARMASI    /    Panduan impor pasien",
    "Isi lembar Pasien dari baris 2 sampai 1001. Jangan ubah judul atau urutan kolom.",
    "Kolom bertanda * wajib diisi. Satu baris untuk setiap pasien baru.",
    "Gunakan tanggal Excel atau teks YYYY-MM-DD. Contoh 2008-04-23.",
    "Pilih jenis kelamin, tipe pasien dan golongan darah dari daftar. Golongan darah boleh kosong.",
    "Gunakan format teks untuk nomor telepon dan rekam medis agar angka nol di depan tetap ada.",
    "Nomor rekam medis opsional. Isikan bila tersedia agar pasien tidak terimpor ulang.",
    "Nomor yang sama ditandai merah. Sistem juga memeriksa nomor yang sudah terdaftar saat unggah.",
    "Tempel hanya nilai, tanpa rumus. Simpan sebagai .xlsx dan unggah melalui menu Patients.",
    "Periksa pratinjau sebelum menyimpan. Jika ada kesalahan, perbaiki file dan unggah kembali.",
  ]) {
    const row = guide.addRow([line]);
    row.height = 25;
  }
  guide.getCell("A1").font = {
    bold: true,
    size: 15,
    color: { argb: "FF08675F" },
  };
  return book.xlsx.writeBuffer();
}

function asText(cell: Cell, key: string) {
  const v = cell.value;
  if (v == null) return "";
  if (v instanceof Date && key === "date_of_birth")
    return v.toISOString().slice(0, 10);
  if (typeof v === "string") return v.trim();
  if (
    typeof v === "number" &&
    Number.isSafeInteger(v) &&
    key !== "date_of_birth"
  )
    return String(v);
  if (typeof v === "object" && "richText" in v) return cell.text.trim();
  if (typeof v === "object" && "hyperlink" in v && key === "email")
    return v.text.trim();
  throw new Error("Gunakan nilai biasa tanpa rumus dan periksa format sel.");
}
export type ImportRow = { line: number; patient: CreatePatientFormData };
export async function readPatients(buffer: ArrayBuffer) {
  const book = new ExcelJS.Workbook();
  await book.xlsx.load(buffer);
  const sheet = book.getWorksheet("Pasien");
  if (
    !sheet ||
    columns.some(
      ([, label], i) => sheet.getCell(1, i + 1).text.trim() !== label,
    )
  )
    throw new Error(
      "Format tidak sesuai. Gunakan template Pasien tanpa mengubah judul kolom.",
    );
  const rows: ImportRow[] = [];
  const errors: string[] = [];
  const seen = new Map<string, number>();
  sheet.eachRow((row, line) => {
    if (line === 1) return;
    if (line > limit + 1)
      throw new Error(
        "Data melewati baris 1001. Pisahkan menjadi beberapa file.",
      );
    const data: Record<string, string> = {};
    let invalid = false;
    row.eachCell((cell, i) => {
      if (i > columns.length && cell.text.trim()) {
        errors.push("Baris " + line + ": kolom tambahan tidak dikenali.");
        invalid = true;
      }
    });
    columns.forEach(([key, label], i) => {
      try {
        const value = asText(row.getCell(i + 1), key);
        if (value) data[key] = lists[key]?.[value] ?? value;
      } catch {
        errors.push(
          `Baris ${line} • ${label}: format salah atau berisi rumus.`,
        );
        invalid = true;
      }
    });
    if (invalid || !Object.keys(data).length) return;
    const parsed = createPatientSchema.safeParse(data);
    if (!parsed.success) {
      for (const issue of parsed.error.issues) {
        const label = columns.find(([key]) => key === issue.path[0])?.[1];
        errors.push(
          `Baris ${line} • ${label}: ${data[String(issue.path[0])] ? "nilai tidak valid" : "wajib diisi"}.`,
        );
      }
      return;
    }
    const p = parsed.data;
    const dob = p.date_of_birth;
    if (
      !/^\d{4}-\d{2}-\d{2}$/.test(dob) ||
      dob > today() ||
      dob < "0001-01-01" ||
      !Number.isFinite(Date.parse(dob)) ||
      new Date(dob).toISOString().slice(0, 10) !== dob
    )
      errors.push(
        `Baris ${line} • Tanggal lahir tidak valid. Gunakan YYYY-MM-DD.`,
      );
    for (const [key, label, , max] of columns)
      if (max && [...(data[key] ?? "")].length > max)
        errors.push(`Baris ${line} • ${label}: maksimal ${max} karakter.`);
    const key = p.medical_record_number
      ? "mrn:" + p.medical_record_number.toUpperCase()
      : JSON.stringify(p);
    if (seen.has(key))
      errors.push(
        `Baris ${line} • ${p.medical_record_number ? "Nomor rekam medis" : "Data pasien"} sama dengan baris ${seen.get(key)}.`,
      );
    else seen.set(key, line);
    rows.push({ line, patient: p });
  });
  if (!rows.length && !errors.length) errors.push("Belum ada data pasien.");
  return { rows, errors };
}
