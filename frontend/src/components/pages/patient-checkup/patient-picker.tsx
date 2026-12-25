import { useState } from "react";
import { useDebounce } from "use-debounce";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useListPatients, useGetPatient } from "@/generated/patients/patients";
import type { Patient } from "@/generated/models";
import { PatientFormDialog } from "../patient/patient-form-dialog";

function label(p: Patient) {
  return [p.full_name, p.medical_record_number, p.date_of_birth, p.hostel]
    .filter(Boolean)
    .join(" · ");
}

export function PatientPicker({
  value,
  onPick,
  allowCreate = false,
}: {
  value: string;
  onPick: (patient: Patient) => void;
  allowCreate?: boolean;
}) {
  const [search, setSearch] = useState("");
  const [editing, setEditing] = useState(false);
  const [page, setPage] = useState(1);
  const [term] = useDebounce(search.trim(), 250);
  const selected = useGetPatient(value, { query: { enabled: !!value } });
  const results = useListPatients(
    { search: term || undefined, page, per_page: 10 },
    { query: { enabled: editing } },
  );
  function pick(patient: Patient) {
    onPick(patient);
    setEditing(false);
    setSearch("");
    setPage(1);
  }
  return (
    <div className="space-y-2">
      <div className="flex flex-wrap gap-2">
        <Button
          type="button"
          variant="outline"
          className="h-auto flex-1 whitespace-normal"
          onClick={() => setEditing(!editing)}
        >
          {selected.data?.data
            ? label(selected.data.data)
            : value || "Cari pasien"}
        </Button>
        {allowCreate && <PatientFormDialog onCreated={pick} />}
      </div>
      {editing && (
        <div className="space-y-2 rounded-md border p-2">
          <Input
            autoFocus
            aria-label="Search patient by name"
            placeholder="Cari nama atau nomor RM"
            value={search}
            onKeyDown={(e) => {
              if (e.key === "Enter") e.preventDefault();
            }}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
          />
          {term !== search.trim() || results.isLoading ? (
            "Searching…"
          ) : results.isError ? (
            "Could not load patients"
          ) : !results.data?.data?.length ? (
            "Pasien tidak ditemukan"
          ) : (
            <div className="max-h-44 overflow-y-auto">
              {results.data.data.map((p) => (
                <button
                  type="button"
                  key={p.id}
                  onClick={() => pick(p)}
                  className="block w-full rounded p-2 text-left text-sm hover:bg-muted focus:bg-muted"
                >
                  {label(p)}
                </button>
              ))}
            </div>
          )}
          {(page > 1 || (results.data?.meta?.total ?? 0) > 10) && (
            <div className="flex gap-2">
              <Button
                type="button"
                variant="outline"
                disabled={page === 1}
                onClick={() => setPage(page - 1)}
              >
                Sebelumnya
              </Button>
              <Button
                type="button"
                variant="outline"
                disabled={page * 10 >= (results.data?.meta?.total ?? 0)}
                onClick={() => setPage(page + 1)}
              >
                Berikutnya
              </Button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
