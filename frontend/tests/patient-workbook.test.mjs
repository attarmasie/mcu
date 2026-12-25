import test from "node:test";
import assert from "node:assert/strict";
import ExcelJS from "exceljs";
import { makeTemplate, readPatients } from "../src/lib/patient-workbook.ts";

test("template retains validation, identifiers and real Excel dates after saving", async () => {
  const book = new ExcelJS.Workbook();
  await book.xlsx.load(await makeTemplate());
  const s = book.getWorksheet("Pasien");
  for (const cell of ["C2", "D1001", "L300"])
    assert.equal(s.getCell(cell).dataValidation.type, "list");
  assert.match(s.getCell("B1001").dataValidation.formulae[0], /B1001<=TODAY/);
  assert.match(s.getCell("F1001").dataValidation.formulae[0], /TRIM\(F1001\)/);
  assert.equal(s.getCell("F2").dataValidation.errorStyle, "stop");
  s.getRow(3).values = [
    "Pasien Contoh",
    new Date("2000-02-29T00:00:00Z"),
    "Perempuan",
    "Santri",
    "08123",
    "00001",
    "Asrama A",
    null,
    null,
    null,
    null,
    "AB+",
  ];
  const { rows, errors } = await readPatients(await book.xlsx.writeBuffer());
  assert.deepEqual(errors, []);
  assert.equal(rows[0].line, 3);
  assert.deepEqual(rows[0].patient, {
    full_name: "Pasien Contoh",
    date_of_birth: "2000-02-29",
    gender: "female",
    patient_type: "student",
    phone_number: "08123",
    medical_record_number: "00001",
    hostel: "Asrama A",
    blood_type: "AB+",
  });
  s.getRow(4).values = [
    "Pasien Lain",
    "2001-02-01",
    "Laki-laki",
    "Umum",
    "08123",
    " 00001 ",
  ];
  s.getRow(5).values = [
    "Pasien Lain",
    "2026-02-31",
    "Perempuan",
    "Guru",
    "08123",
  ];
  s.getRow(6).values = [{ formula: "1+1", result: 2 }];
  const invalid = await readPatients(await book.xlsx.writeBuffer());
  assert.match(
    invalid.errors.join(" "),
    /Baris 4.*baris 3.*Baris 5.*Tanggal.*Baris 6.*rumus/,
  );
});
