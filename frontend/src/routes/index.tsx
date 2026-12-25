import { createFileRoute } from "@tanstack/react-router";
import { useForm } from "@tanstack/react-form";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useState } from "react";
import { Label } from "@/components/ui/label";
import { loginSchema } from "@/schemas/auth.schema";
import { zodValidator } from "@/lib/zod-form-validator";
import { useAuth } from "@/hooks/use-auth";
import { AuthMiddleware } from "@/middleware/auth.middleware";
import { Eye, EyeOff, ArrowRight, LockKeyhole, Mail, ShieldCheck } from "lucide-react";

export const Route = createFileRoute("/")({
  beforeLoad: AuthMiddleware,
  component: RouteComponent,
});

function RouteComponent() {
  return <LoginPage />;
}

const LoginPage = () => {
  const [visible,setVisible] = useState(false);
  const { login } = useAuth();
  const form = useForm({
    defaultValues: {
      email: "",
      password: "",
    },

    validators: {
      onSubmit: zodValidator(loginSchema),
    },

    onSubmit: async ({ value }) => {
      await login.mutate(value);
    },
  });

  return (
    <main className="login-page">
      <section className="login-art" aria-label="Ilustrasi lingkungan klinik">
        <div><span>PONDOK PESANTREN</span>
        <h2>Klinik Attarmasi</h2></div>
      </section>
      <section className="login-side">
        <div className="login-panel">
          <div className="flex items-center gap-3 font-bold tracking-tight text-lg"><img src="/clinic.svg" alt="" width="46" height="46"/>Klinik Attarmasi</div>
          <h1>Selamat datang</h1>
          <p className="mt-2 mb-8 text-muted-foreground text-[15px]">Masuk ke sistem manajemen klinik.</p>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              e.stopPropagation();
              form.handleSubmit();
            }}
            className="space-y-6"
          >
            {/* EMAIL */}
            <form.Field
              name="email"
              children={(field) => (
                <div className="space-y-2">
                  <Label htmlFor="email">Alamat email</Label><div className="login-input"><Mail/>
                  <Input
                    type="email" id="email" autoComplete="username" placeholder="nama@contoh.id" required
                    value={field.state.value}
                    onChange={(e) => field.handleChange(e.target.value)}
                  />
                  </div>
                  {field.state.meta.errors?.[0] && (
                    <p className="text-sm text-red-500">
                      {field.state.meta.errors[0]}
                    </p>
                  )}
                </div>
              )}
            />

            {/* PASSWORD */}
            <form.Field
              name="password"
              children={(field) => (
                <div className="space-y-2">
                  <Label htmlFor="password">Kata sandi</Label><div className="login-input"><LockKeyhole/>
                  <Input
                    type={visible?"text":"password"} id="password" autoComplete="current-password" placeholder="Masukkan kata sandi" required
                    value={field.state.value}
                    onChange={(e) => field.handleChange(e.target.value)}
                  />
    <button type="button" aria-label={visible?"Sembunyikan kata sandi":"Tampilkan kata sandi"} onClick={()=>setVisible(!visible)}>{visible?<EyeOff/>:<Eye/>}</button></div>
                  {field.state.meta.errors?.[0] && (
                    <p className="text-sm text-red-500">
                  {field.state.meta.errors[0]}
                    </p>
                  )}
                </div>
              )}
            />

            <form.Subscribe selector={state=>state.isSubmitting}>
              {busy=><Button type="submit" className="w-full h-12 text-base" disabled={busy}>{busy?"Memproses…":"Masuk"}<ArrowRight/></Button>}
            </form.Subscribe>
          </form>
          <p className="flex gap-2 items-center justify-center text-xs text-muted-foreground mt-8"><ShieldCheck className="size-4"/>Akses khusus petugas klinik</p>
        </div>
      </section>
    </main>
  );
};
