import type { Patient } from "@/generated/models"
import type { ColumnDef } from "@tanstack/react-table"
import { PatientActions } from "./patient-actions"
import {genderOptions,patientTypeOptions} from "@/schemas/patient"

export const columns: ColumnDef<Patient>[] = [
 {accessorKey:"full_name",header:"Pasien",cell:({row})=>{
 const p=row.original;
 return <div className="flex items-center gap-3"><span aria-hidden className="bg-secondary text-secondary-foreground size-9 grid shrink-0 place-items-center rounded-full text-xs font-bold">{p.full_name.trim().split(/\s+/).slice(0,2).map(n=>n[0]).join("").toUpperCase()}</span><div><p className="font-semibold">{p.full_name}</p><p className="text-xs text-muted-foreground mt-1">{p.medical_record_number ? "RM "+p.medical_record_number:"Tanpa nomor RM"}</p></div></div>}},
 {accessorKey:"patient_type",header:"Tipe pasien",cell:({row})=><span className="rounded-md bg-muted px-2.5 py-1 font-medium text-xs">{patientTypeOptions.find(o=>o.value===row.original.patient_type)?.label}</span>},
 {accessorKey:"hostel",header:"Asrama",cell:({row})=>row.original.hostel||"—"},
 {accessorKey:"date_of_birth",header:"Tanggal lahir",cell:({row})=>new Date(row.original.date_of_birth).toLocaleDateString("id-ID",{day:"numeric",month:"short",year:"numeric",timeZone:"UTC"})},
 {accessorKey:"gender",header:"Jenis kelamin",cell:({row})=>genderOptions.find(o=>o.value===row.original.gender)?.label},
 {accessorKey:"phone_number",header:"Telepon"},
 {id:"actions",header:"",cell:({row})=><PatientActions patient={row.original}/>},
]
