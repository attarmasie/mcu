import { useState } from "react";
import { FileSpreadsheet, Download } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogDescription,
  DialogTrigger,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { importPatients } from "@/generated/patients/patients";
import { usePatientCache } from "@/hooks/use-patient";
import type { ImportRow } from "@/lib/patient-workbook";

export function PatientImportDialog() {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState("");
  const [rows, setRows] = useState<ImportRow[]>([]);
  const [errors, setErrors] = useState<string[]>([]);
  const [filename, setFilename] = useState("");
  const { invalidatePatientList } = usePatientCache();
  function reset() {
    setErrors([]);
    setRows([]);
    setFilename("");
  }
  async function download() {
    setBusy("Menyiapkan template…");
    try {
      const { makeTemplate } = await import("@/lib/patient-workbook");
      const url = URL.createObjectURL(
        new Blob([await makeTemplate()], {
          type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        }),
      );
      const a = document.createElement("a");
      a.href = url;
      a.download = "Template-Pasien.xlsx";
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 30000);
    } catch {
      toast.error("Template gagal dibuat. Silakan coba lagi.");
    } finally {
      setBusy("");
    }
  }
  async function check(batch: ImportRow[], commit: boolean) {
    const payload = { commit, patients: batch.map((r) => r.patient) };
    if (new Blob([JSON.stringify(payload)]).size > 1000000) {
      setErrors(["Ukuran data terlalu besar. Pisahkan menjadi beberapa file."]);
      return;
    }
    try {
      const result = await importPatients(payload);
      if (result.issues.length) {
        setErrors(
          result.issues.map(
            (e) => "Baris " + batch[e.index].line + " • " + e.message,
          ),
        );
        return;
      }
      if (commit) {
        if (result.inserted !== batch.length) throw new Error();
        toast.success(result.inserted + " pasien berhasil ditambahkan.");
        void invalidatePatientList();
        reset();
        setOpen(false);
      } else setRows(batch);
    } catch {
      setErrors([
        commit
          ? "Status penyimpanan belum dapat dipastikan. Periksa daftar pasien sebelum mencoba lagi."
          : "Validasi server gagal. Periksa koneksi, hak akses, dan isi file.",
      ]);
    }
  }
  async function upload(file: File) {
    reset();
    setFilename(file.name);
    setBusy("Memeriksa data…");
    try {
      if (!/\.xlsx$/i.test(file.name) || file.size > 5 * 1024 * 1024) {
        setErrors(["Gunakan file .xlsx maksimal 5 MB."]);
        return;
      }
      const { readPatients } = await import("@/lib/patient-workbook");
      const result = await readPatients(await file.arrayBuffer());
      if (result.errors.length) {
        setErrors(result.errors);
        return;
      }
      await check(result.rows, false);
    } catch (e) {
      setErrors([
        e instanceof Error &&
        /^(Format tidak sesuai|Data melewati)/.test(e.message)
          ? e.message
          : "File tidak dapat dibaca. Gunakan template .xlsx tanpa kata sandi.",
      ]);
    } finally {
      setBusy("");
    }
  }
  const missing = rows.filter((r) => !r.patient.medical_record_number).length;
  return (
    <Dialog
      open={open}
      onOpenChange={(value) => {
        if (!busy) {
          reset();
          setOpen(value);
        }
      }}
    >
      <DialogTrigger asChild>
        <Button variant="outline">
          <FileSpreadsheet />
          Impor Excel
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-3xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Impor pasien dari Excel</DialogTitle>
          <DialogDescription>
            Tambahkan hingga 1.000 pasien baru sekaligus. Data pasien lama tidak
            akan ditimpa.
          </DialogDescription>
        </DialogHeader>
        <div className="flex flex-wrap gap-3 items-center">
          <Button variant="outline" disabled={!!busy} onClick={download}>
            <Download />
            Unduh template
          </Button>
          <Input
            type="file"
            className="sm:flex-1"
            aria-label="Pilih file Excel pasien"
            accept=".xlsx"
            disabled={!!busy}
            onChange={(e) => {
              const f = e.target.files?.[0];
              e.target.value = "";
              if (f) void upload(f);
            }}
          />
        </div>
        <p className="text-sm text-muted-foreground">
          Isi kolom bertanda * di lembar Pasien. Gunakan dropdown dan tanggal
          YYYY-MM-DD. File .xlsx maksimal 5 MB.
        </p>
        {filename && <p className="text-sm break-all">{filename}</p>}
        {busy && <p role="status">{busy}</p>}
        {!!errors.length ? (
          <div
            role="alert"
            className="rounded-lg border border-destructive/40 p-3 text-sm"
          >
            <p className="font-semibold text-destructive">
              {errors.length} masalah ditemukan
            </p>
            <ul className="max-h-52 overflow-y-auto space-y-1 mt-2">
              {errors.map((msg, i) => (
                <li key={i}>{msg}</li>
              ))}
            </ul>
            <p className="mt-2">Perbaiki file lalu unggah kembali.</p>
          </div>
        ) : (
          !!rows.length && (
            <>
              <p className="font-semibold">{rows.length} pasien siap diimpor</p>
              {!!missing && (
                <p className="text-sm text-amber-700">
                  {missing} pasien tanpa nomor rekam medis. Pastikan mereka
                  belum terdaftar karena nomor kosong tidak bisa dicocokkan.
                </p>
              )}
              <div className="overflow-auto max-h-60 rounded-lg border">
                <table className="w-full text-sm text-left whitespace-nowrap">
                  <thead className="sticky top-0 bg-muted">
                    <tr>
                      {[
                        "Baris",
                        "Nama",
                        "Tanggal lahir",
                        "No. rekam medis",
                        "Telepon",
                        "Asrama",
                      ].map((h) => (
                        <th key={h} className="p-2">
                          {h}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {rows.map(({ line, patient: p }) => (
                      <tr key={line} className="border-t">
                        {[
                          line,
                          p.full_name,
                          p.date_of_birth,
                          p.medical_record_number,
                          p.phone_number,
                          p.hostel,
                        ].map((v, i) => (
                          <td className="p-2" key={i}>
                            {v ?? "—"}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )
        )}
        <DialogFooter>
          <Button
            variant="outline"
            disabled={!!busy}
            onClick={() => {
              reset();
              setOpen(false);
            }}
          >
            Batal
          </Button>
          <Button
            disabled={!rows.length || !!busy || !!errors.length}
            onClick={async () => {
              setBusy("Menyimpan pasien…");
              try {
                await check(rows, true);
              } finally {
                setBusy("");
              }
            }}
          >
            Simpan {rows.length || ""} pasien
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
