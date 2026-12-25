import { PatientImportDialog } from "./patient-import-dialog";
import { useAuth } from "@/hooks/use-auth";
import { DataTable } from "@/components/common/data-table";
import { columns } from "@/components/pages/patient/columns";
import { PatientFormDialog } from "@/components/pages/patient/patient-form-dialog";
import type { ListPatientsParams } from "@/generated/models";
import {
  PatientGenderParamParameter,
  PatientTypeParamParameter,
} from "@/generated/models";
import { createFilterConfig, useDataTable } from "@/hooks/use-data-table";
import { usePatientList } from "@/hooks/use-patient";

const filterConfigs = [
  createFilterConfig("gender", "Semua jenis kelamin", PatientGenderParamParameter),
  createFilterConfig("patient_type", "Semua tipe", PatientTypeParamParameter),
];

type PatientFilters = {
  gender: string;
  patient_type: string;
};

export function PatientListPage() {
  const { getCurrentUser } = useAuth();
  const isAdmin = getCurrentUser().user?.role === "admin";
  const {
    pagination,
    setPagination,
    search,
    handleSearchChange,
    filters,
    handleFilterChange,
    params,
  } = useDataTable<PatientFilters>({
    initialFilters: { gender: "", patient_type: "" },
  });

  const {
    data: patients,
    meta,
    isLoading,
  } = usePatientList(params as ListPatientsParams);

  return (
    <div className="flex flex-1 flex-col gap-4 p-4 pt-0">
      <div className="flex flex-wrap gap-2 items-center justify-between">
        <h1 className="text-2xl font-bold">Data pasien</h1>
        <div className="flex flex-wrap gap-2">
          {isAdmin && <PatientImportDialog />}
          <PatientFormDialog />
        </div>
      </div>

      <DataTable
        columns={columns}
        data={patients}
        pagination={pagination}
        onPaginationChange={setPagination}
        meta={meta}
        isLoading={isLoading}
        searchValue={search}
        onSearchChange={handleSearchChange}
        searchPlaceholder="Cari nama, telepon, email, atau nomor RM"
        filters={filterConfigs}
        filterValues={filters}
        onFilterChange={handleFilterChange}
      />
    </div>
  );
}
