import type { Row } from "write-excel-file/browser";
import type {
  Medicine,
  MedicineStockActivity,
  PatientCheckup,
} from "@/generated/models";

type Page<T> = { data?: T[]; meta?: { total?: number } };

export async function allPages<T>(
  fetchPage: (page: number) => Promise<Page<T>>,
  stopAfter?: (last: T) => boolean,
) {
  const rows: T[] = [];
  for (let page = 1; ; page++) {
    const { data, meta } = await fetchPage(page);
    if (!data || meta?.total == null) throw new Error("Incomplete response");
    rows.push(...data);
    if (rows.length >= meta.total) return rows;
    if (!data.length) throw new Error("Incomplete page");
    if (stopAfter?.(data[data.length - 1])) return rows;
  }
}

function sheet(sheet: string, headers: string[], rows: Row[]) {
  return {
    sheet,
    columns: headers.map((h) => ({ width: Math.max(20, h.length + 6) })),
    data: [
      headers.map((value) => ({
        value,
        fontWeight: "bold" as const,
        backgroundColor: "#175C59",
        color: "#FFFFFF",
      })),
      ...rows,
    ],
  };
}

export function localTime(value: string | Date) {
  const d = new Date(value);
  const pad = (v: number) => String(v).padStart(2, "0");
  return (
    [d.getFullYear(), pad(d.getMonth() + 1), pad(d.getDate())].join("-") +
    " " +
    pad(d.getHours()) +
    ":" +
    pad(d.getMinutes())
  );
}

export async function exportCheckups(month: string, patientId?: string) {
  const { listPatientCheckups } =
    await import("@/generated/patient-checkups/patient-checkups");
  const start = new Date(month + "-01T00:00:00");
  const end = new Date(start.getFullYear(), start.getMonth() + 1, 1);
  // Include both boundary days in the database timezone, then filter in the browser's timezone.
  const day = (d: number) => new Date(d).toISOString().slice(0, 10);
  const visits = await allPages<PatientCheckup>((page) =>
    listPatientCheckups({
      page,
      per_page: 100,
      patient_id: patientId,
      visit_date_from: day(+start - 86400000),
      visit_date_to: day(+end + 86400000),
    }),
  );
  const rows = visits
    .filter((v) => localTime(v.visit_date).startsWith(month))
    .map((v) => [
      localTime(v.visit_date),
      v.patient_name,
      v.patient_id,
      v.status,
      v.doctor_name,
      v.chief_complaint,
      v.symptoms?.join(", "),
      v.diagnosis,
      v.temperature_c,
      v.blood_pressure,
      v.heart_rate,
      v.respiratory_rate,
      v.oxygen_saturation,
      v.height_cm,
      v.weight_kg,
      v.medicines
        ?.map(
          (m) =>
            m.medicine_name +
            " × " +
            m.quantity +
            " (" +
            [m.dosage, m.frequency, m.duration_days + " hari"].join(", ") +
            ")",
        )
        .join("; "),
      v.treatment_plan,
      v.follow_up_date,
      v.notes,
    ]);
  if (!rows.length) return false;
  const { default: write } = await import("write-excel-file/browser");
  await write([
    sheet(
      "Pemeriksaan",
      [
        "Waktu",
        "Pasien",
        "ID pasien",
        "Status",
        "Dokter",
        "Keluhan",
        "Gejala",
        "Diagnosis",
        "Suhu (°C)",
        "Tekanan darah",
        "Nadi",
        "Frekuensi napas",
        "SpO2 (%)",
        "Tinggi (cm)",
        "Berat (kg)",
        "Obat dan dosis",
        "Rencana perawatan",
        "Kontrol",
        "Catatan",
      ],
      rows,
    ),
  ]).toFile("pemeriksaan-" + month + ".xlsx");
  return true;
}

export function summarize(events: MedicineStockActivity[]) {
  let issued = 0,
    returned = 0,
    added = 0,
    removed = 0;
  for (const event of events) {
    const qty = event.quantity_delta;
    if (event.source === "patient_checkup") {
      if (qty < 0) issued -= qty;
      else returned += qty;
    } else if (qty < 0) removed -= qty;
    else added += qty;
  }
  return { issued, returned, net: issued - returned, added, removed };
}

export async function exportMedicines(month: string) {
  const { listMedicines, listMedicineStockActivities } =
    await import("@/generated/medicines/medicines");
  const medicines = await allPages<Medicine>((page) =>
    listMedicines({ page, per_page: 100 }),
  );
  const log: Row[] = [];
  const summary = [];
  for (const medicine of medicines) {
    const events = (
      await allPages<MedicineStockActivity>(
        (page) =>
          listMedicineStockActivities(medicine.id, { page, per_page: 100 }),
        // Stock activities are ordered newest first.
        (last) => localTime(last.created_at).slice(0, 7) < month,
      )
    ).filter((e) => localTime(e.created_at).startsWith(month));
    for (const e of events) {
      log.push([
        localTime(e.created_at),
        medicine.name,
        medicine.code,
        medicine.id,
        e.source,
        e.quantity_delta,
        e.stock_before,
        e.stock_after,
        e.medicine_batch_id,
        e.patient_checkup_id,
        e.created_by_user_id,
        e.notes,
      ]);
    }
    summary.push({ medicine, ...summarize(events) });
  }
  if (!log.length) return false;
  summary.sort(
    (a, b) => b.net - a.net || a.medicine.name.localeCompare(b.medicine.name),
  );
  const { default: write } = await import("write-excel-file/browser");
  await write([
    sheet(
      "Ringkasan",
      [
        "Nama obat",
        "Kode obat",
        "ID obat",
        "Keluar bersih",
        "Keluar pemeriksaan",
        "Dikembalikan",
        "Masuk admin",
        "Keluar admin",
      ],
      summary.map((s) => [
        s.medicine.name,
        s.medicine.code,
        s.medicine.id,
        s.net,
        s.issued,
        s.returned,
        s.added,
        s.removed,
      ]),
    ),
    sheet(
      "Aktivitas",
      [
        "Waktu",
        "Nama obat",
        "Kode obat",
        "ID obat",
        "Sumber",
        "Perubahan",
        "Stok awal",
        "Stok akhir",
        "ID batch",
        "ID pemeriksaan",
        "ID pengguna",
        "Catatan",
      ],
      log,
    ),
  ]).toFile("aktivitas-obat-" + month + ".xlsx");
  return true;
}
