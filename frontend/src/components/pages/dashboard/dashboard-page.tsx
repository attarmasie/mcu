import { useGetDashboardStats } from "@/generated/dashboard/dashboard";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Users,
  Pill,
  Stethoscope,
  AlertTriangle,
  Clock,
} from "lucide-react";

import {useState} from "react";
import {Link} from "@tanstack/react-router";
import {ArrowUpRight, ArrowRight, CalendarClock,Activity} from "lucide-react";
import type {CheckupStatusSummary} from "@/generated/models";
import {Button} from "@/components/ui/button";

const statuses=[
 {key:"completed",label:"Selesai",color:"#008579"},
 {key:"scheduled",label:"Terjadwal",color:"#5384d0"},
 {key:"cancelled",label:"Dibatalkan",color:"#e57962"}
] as const;

function StatusBadge({status}:{status:string}){
 const item=statuses.find(s=>s.key===status);
 return <span className={"visit-state "+status}>{item?.label??status}</span>
}
function Visits({today,week,loading}:{today?:CheckupStatusSummary;week?:CheckupStatusSummary;loading:boolean}){
 const [weekly,setWeekly]=useState(false);
 const current=weekly?week:today;
 const items=statuses.map(s=>({...s,n:current?.[s.key]??0}));
 const total=items.reduce((sum,s)=>s.n+sum,0);
 const segments=items.map((s,i)=>{
 const start=items.slice(0,i).reduce((sum,item)=>sum+item.n,0);
 return s.color+" "+start/total*100+"% "+(start+s.n)/total*100+"%";
 });
 return <Card className="visit-summary">
 <CardHeader><CardTitle className="flex items-center gap-2"><Activity className="size-5 text-primary"/>Status pemeriksaan</CardTitle></CardHeader>
 <CardContent>
 <div className="period-switch">{["Hari ini","Minggu ini"].map((label,i)=><button key={label} aria-pressed={weekly===!!i} onClick={()=>setWeekly(!!i)}>{label}</button>)}</div>
 {loading?<Skeleton className="mt-4 h-40"/>:<div className="visit-chart">
 <div className="ring-chart" style={{background:total?"conic-gradient("+segments.join(",")+")":"var(--muted)"}}><div><strong>{total}</strong>Total</div></div>
 <div className="flex-1 space-y-3">{items.map(s=><div className="flex items-center gap-2 text-sm" key={s.key}><span className="size-2.5 rounded-full" style={{background:s.color}}/>{s.label}<b className="ml-auto">{s.n}</b></div>)}</div>
 </div>}
 </CardContent>
 </Card>
}
function formatDate(dateStr: string) {
  return new Date(dateStr).toLocaleDateString("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function daysUntil(dateStr: string) {
  const diff = Math.ceil(
    (new Date(dateStr).getTime() - Date.now()) / (1000 * 60 * 60 * 24)
  );
  return diff;
}

export function DashboardPage() {
  const {data,isLoading,isError,refetch}=useGetDashboardStats();
 const stats=data?.data;
 if(isError)return <Card className="p-6 items-start" role="alert">Data klinik belum dapat dimuat.<Button onClick={()=>refetch()}>Coba lagi</Button></Card>;
 const counts=[
 {title:"Total pasien",value:stats?.total_patients,icon:Users,to:"/patients"},
 {title:"Pemeriksaan hari ini",value:stats?.total_checkups_today,icon:Stethoscope,to:"/patient-checkups"},
 {title:"Obat aktif",value:stats?.total_medicines,icon:Pill,to:"/medicines"},
 ] as const;
 return (<div className="clinic-home">
 <section className="welcome">
 <div className="space-y-2"><span className="eyebrow">Klinik Attarmasi</span>
 <h1>Ringkasan klinik</h1>
 <p>Pantau kunjungan pasien dan ketersediaan obat.</p></div>
 <Link className="inline-flex items-center gap-2" to="/patient-checkups"><CalendarClock className="size-4"/>Lihat pemeriksaan<ArrowRight className="size-4"/></Link>
 </section>
 <div className="metric-grid">{counts.map(({title,value,icon:Icon,to})=>
 <Link className="clinic-metric" key={title} to={to}>
 <div className="metric-icon"><Icon/></div>
 <div><p>{title}</p>{isLoading?<Skeleton className="h-9 w-16"/>:<strong>{value?.toLocaleString("id-ID")??"—"}</strong>}</div><ArrowUpRight className="size-4 ml-auto self-start text-muted-foreground"/></Link>)}</div>
 <div className="dashboard-grid">
        {/* Recent Checkups */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Clock className="size-5 text-primary" />
              Pemeriksaan terakhir
            </CardTitle>
            <CardDescription>5 kunjungan terbaru</CardDescription>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="space-y-3">
                {Array.from({ length: 5 }).map((_, i) => (
                  <Skeleton key={i} className="h-10 w-full" />
                ))}
              </div>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Pasien</TableHead>
                    <TableHead>Keluhan</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Tanggal</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {stats?.recent_checkups?.length ? (
                    stats.recent_checkups.map((checkup) => (
                      <TableRow key={checkup.id}>
                        <TableCell className="font-medium">
                          {checkup.patient_name}
                        </TableCell>
                        <TableCell className="max-w-37.5 truncate">
                          {checkup.chief_complaint}
                        </TableCell>
                        <TableCell>
                          <StatusBadge status={checkup.status} />
                        </TableCell>
                        <TableCell>
                          {formatDate(checkup.visit_date)}
                        </TableCell>
                      </TableRow>
                    ))
                  ) : (
                    <TableRow>
                      <TableCell
                        colSpan={4}
                        className="text-center text-muted-foreground"
                      >
                        Belum ada data pemeriksaan
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>

        <Visits today={stats?.checkup_status_today} week={stats?.checkup_status_week} loading={isLoading}/>
      </div>
      <div className="grid min-w-0 gap-5 xl:grid-cols-3">
        {/* Patient Type Distribution */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Users className="size-4" />
              Komposisi pasien
            </CardTitle>
            <CardDescription>
              Jumlah pasien berdasarkan tipe
            </CardDescription>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="space-y-3">
                {Array.from({ length: 3 }).map((_, i) => (
                  <Skeleton key={i} className="h-10 w-full" />
                ))}
              </div>
            ) : (
              <div className="space-y-4">
                {stats?.patient_type_summary?.map((pt) => {
                  const total = stats.total_patients || 1;
                  const pct = Math.round((pt.count / total) * 100);
                  const label =
                    pt.patient_type === "teacher"
                      ? "Guru"
                      : pt.patient_type === "student"
                        ? "Santri"
                        : "Umum";
                  return (
                    <div key={pt.patient_type} className="space-y-1">
                      <div className="flex justify-between text-sm">
                        <span className="font-medium">{label}</span>
                        <span className="text-muted-foreground">
                          {pt.count} ({pct}%)
                        </span>
                      </div>
                      <div className="h-2 rounded-full bg-muted overflow-hidden">
                        <div
                          className="h-full rounded-full bg-primary transition-all"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
                {!stats?.patient_type_summary?.length && (
                  <p className="text-center text-sm text-muted-foreground">
                    Belum ada data pasien
                  </p>
                )}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Low Stock Medicines */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <AlertTriangle className="size-4 text-amber-500" />
              Stok menipis
            </CardTitle>
            <CardDescription>
              Obat dengan stok di bawah batas minimum
            </CardDescription>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="space-y-3">
                {Array.from({ length: 3 }).map((_, i) => (
                  <Skeleton key={i} className="h-10 w-full" />
                ))}
              </div>
            ) : stats?.low_stock_medicines?.length ? (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Kode</TableHead>
                    <TableHead>Nama Obat</TableHead>
                    <TableHead className="text-right">Stok</TableHead>
                    <TableHead className="text-right">Minimum</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {stats.low_stock_medicines.map((med) => (
                    <TableRow key={med.id}>
                      <TableCell className="font-mono text-xs">
                        {med.code}
                      </TableCell>
                      <TableCell className="font-medium">
                        {med.name}
                      </TableCell>
                      <TableCell className="text-right">
                        <Badge variant="destructive">
                          {med.current_stock}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right text-muted-foreground">
                        {med.minimum_stock}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            ) : (
              <p className="text-center text-sm text-muted-foreground py-4">
                Semua obat stoknya aman
              </p>
            )}
          </CardContent>
        </Card>

        {/* Expiring Batches */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <AlertTriangle className="size-4 text-red-500" />
              Mendekati kedaluwarsa
            </CardTitle>
            <CardDescription>
              Batch yang kedaluwarsa dalam 30 hari ke depan
            </CardDescription>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="space-y-3">
                {Array.from({ length: 3 }).map((_, i) => (
                  <Skeleton key={i} className="h-10 w-full" />
                ))}
              </div>
            ) : stats?.expiring_batches?.length ? (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Obat</TableHead>
                    <TableHead>Batch</TableHead>
                    <TableHead className="text-right">Qty</TableHead>
                    <TableHead className="text-right">Kedaluwarsa</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {stats.expiring_batches.map((batch) => {
                    const days = daysUntil(batch.expiration_date);
                    return (
                      <TableRow key={batch.id}>
                        <TableCell className="font-medium">
                          {batch.medicine_name}
                        </TableCell>
                        <TableCell className="font-mono text-xs">
                          {batch.batch_number}
                        </TableCell>
                        <TableCell className="text-right">
                          {batch.quantity}
                        </TableCell>
                        <TableCell className="text-right">
                          <Badge
                            variant={
                              days <= 7 ? "destructive" : "secondary"
                            }
                          >
                            {days <= 0 ? "Kedaluwarsa!" : `${days} hari lagi`}
                          </Badge>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            ) : (
              <p className="text-center text-sm text-muted-foreground py-4">
                Tidak ada batch yang akan kedaluwarsa
              </p>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
