import { DataTable } from "@/components/common/data-table";
import type { ListUsersParams } from "@/generated/models";
import { useDataTable } from "@/hooks/use-data-table";
import { useUsersList } from "@/hooks/use-users";
import { columns } from "./columns";
import { UserFormDialog } from "./user-form-dialog";

export function UsersListPage() {
  const { pagination, setPagination, params } = useDataTable();

  const {
    data: users,
    meta,
    isLoading,
  } = useUsersList(params as ListUsersParams);

  return (
    <div className="flex flex-1 flex-col gap-4 p-4 pt-0">
      <div className="flex flex-wrap gap-3 items-center justify-between">
        <h1 className="text-2xl font-bold">Pengguna</h1>
        <UserFormDialog />
      </div>

      <DataTable
        columns={columns}
        data={users}
        pagination={pagination}
        onPaginationChange={setPagination}
        meta={meta}
        isLoading={isLoading}
      />
    </div>
  );
}
