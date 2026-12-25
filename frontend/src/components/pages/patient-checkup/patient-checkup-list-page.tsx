import { MonthlyExport } from "../monthly-export";
import { DataTable } from "@/components/common/data-table";
import { columns } from "@/components/pages/patient-checkup/columns";
import { PatientCheckupFormDialog } from "@/components/pages/patient-checkup/patient-checkup-form-dialog";
import type { ListPatientCheckupsParams } from "@/generated/models";
import { PatientCheckupStatusParamParameter } from "@/generated/models";
import { createFilterConfig, useDataTable } from "@/hooks/use-data-table";
import { usePatientCheckupList } from "@/hooks/use-patient-checkup";

const filterConfigs = [
  createFilterConfig(
    "status",
    "Semua status",
    PatientCheckupStatusParamParameter,
  ),
];

type PatientCheckupFilters = {
  status: string;
};

export function PatientCheckupListPage() {
  const {
    pagination,
    setPagination,
    search,
    handleSearchChange,
    filters,
    handleFilterChange,
    params,
  } = useDataTable<PatientCheckupFilters>({
    initialFilters: { status: "" },
  });

  const {
    data: checkups,
    meta,
    isLoading,
  } = usePatientCheckupList(params as ListPatientCheckupsParams);

  return (
    <div className="flex flex-1 flex-col gap-4 p-4 pt-0">
      <div className="flex flex-wrap gap-3 items-center justify-between">
        <h1 className="text-2xl font-bold">Pemeriksaan pasien</h1>
        <PatientCheckupFormDialog />
      </div>

      <MonthlyExport checkups />
      <DataTable
        columns={columns}
        data={checkups}
        pagination={pagination}
        onPaginationChange={setPagination}
        meta={meta}
        isLoading={isLoading}
        searchValue={search}
        onSearchChange={handleSearchChange}
        searchPlaceholder="Cari pasien, keluhan, diagnosis, atau catatan"
        filters={filterConfigs}
        filterValues={filters}
        onFilterChange={handleFilterChange}
      />
    </div>
  );
}
