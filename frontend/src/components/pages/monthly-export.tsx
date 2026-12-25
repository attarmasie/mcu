import { useState } from "react";
import { toast } from "sonner";
import { Download } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  exportCheckups,
  exportMedicines,
  localTime,
} from "@/lib/monthly-reports";
import { PatientPicker } from "./patient-checkup/patient-picker";

export function MonthlyExport({ checkups = false }: { checkups?: boolean }) {
  const [month, setMonth] = useState(localTime(new Date()).slice(0, 7));
  const [patient, setPatient] = useState("");
  const [busy, setBusy] = useState(false);
  async function download() {
    setBusy(true);
    try {
      const found = checkups
        ? await exportCheckups(month, patient || undefined)
        : await exportMedicines(month);
      if (!found) toast.info("Tidak ada data pada bulan tersebut.");
    } catch {
      toast.error("Ekspor gagal. Periksa koneksi dan hak akses Anda.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <section className="rounded-lg border p-3 space-y-2">
      <div className="flex flex-wrap gap-2 items-start">
        <Input
          className="w-auto"
          type="month"
          aria-label="Bulan laporan"
          value={month}
          onChange={(e) => setMonth(e.target.value)}
        />
        {checkups && (
          <>
            <PatientPicker
              key={patient}
              value={patient}
              onPick={(p) => setPatient(p.id)}
            />
            {patient && (
              <Button variant="ghost" onClick={() => setPatient("")}>
                Semua pasien
              </Button>
            )}
          </>
        )}
        <Button
          variant="outline"
          disabled={busy || !/^\d{4}-\d{2}$/.test(month)}
          onClick={download}
        >
          <Download />
          {busy ? "Menyiapkan…" : "Unduh Excel"}
        </Button>
      </div>
      <p className="text-sm text-muted-foreground">
        {checkups
          ? "Riwayat bulanan • " +
            (patient ? "Pasien terpilih" : "Semua pasien") +
            " • Semua status"
          : "Log stok dan peringkat obat keluar dari pemeriksaan setelah dikurangi pengembalian. Penyesuaian admin dihitung terpisah."}
      </p>
    </section>
  );
}
