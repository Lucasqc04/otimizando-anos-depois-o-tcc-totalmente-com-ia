import { useState } from "react";
import { Link, Navigate, useNavigate, useSearchParams } from "react-router";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "sonner";
import { AtSign, MailWarning } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/field";
import { PasswordInput } from "@/components/ui/password-input";
import { ApiError, api, errorMessage } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { AuthShell, safeRedirect } from "./auth-shell";
import { useTitle } from "@/lib/use-title";

const schema = z.object({
  identifier: z.string().trim().min(1, "Informe seu e-mail ou usuário."),
  password: z.string().min(1, "Informe sua senha."),
});
type Values = z.infer<typeof schema>;

const DEMO = [
  { label: "Dev", identifier: "dev@hastydev.com" },
  { label: "MEI", identifier: "mei@hastydev.com" },
  { label: "ONG", identifier: "ong@hastydev.com" },
];

export default function Login() {
  useTitle("Entrar");
  const { login, status } = useAuth();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const redirect = safeRedirect(params.get("voltar"));
  const [unverified, setUnverified] = useState<string | null>(null);
  const [resending, setResending] = useState(false);

  const form = useForm<Values>({ resolver: zodResolver(schema), defaultValues: { identifier: "", password: "" } });
  const { errors, isSubmitting } = form.formState;

  if (status === "authenticated") return <Navigate to={redirect} replace />;

  const onSubmit = async (values: Values) => {
    setUnverified(null);
    try {
      const user = await login(values.identifier, values.password);
      toast.success(`Que bom te ver, ${user.firstName}!`);
      navigate(redirect, { replace: true });
    } catch (error) {
      if (error instanceof ApiError && error.code === "EMAIL_NOT_VERIFIED") {
        setUnverified((error.data?.email as string) ?? values.identifier);
        return;
      }
      if (error instanceof ApiError && error.fields) {
        for (const [key, message] of Object.entries(error.fields)) form.setError(key as keyof Values, { message });
        return;
      }
      form.setError("root", { message: errorMessage(error) });
    }
  };

  const resend = async () => {
    if (!unverified) return;
    setResending(true);
    try {
      const data = await api.post<{ devCode?: string }>("/auth/resend-verification", { email: unverified });
      navigate(`/verificar-email?email=${encodeURIComponent(unverified)}`, { state: { devCode: data.devCode } });
    } catch (error) {
      if (error instanceof ApiError && error.code === "CODE_COOLDOWN") {
        navigate(`/verificar-email?email=${encodeURIComponent(unverified)}`);
        return;
      }
      toast.error(errorMessage(error));
    } finally {
      setResending(false);
    }
  };

  const enterDemo = (identifier: string) => {
    form.setValue("identifier", identifier);
    form.setValue("password", "hasty123");
    void form.handleSubmit(onSubmit)();
  };

  return (
    <AuthShell
      title="Entrar"
      description="Continue de onde parou: seus desafios, soluções e XP estão te esperando."
      footer={
        <>
          Ainda não tem conta?{" "}
          <Link to={`/cadastro${params.get("voltar") ? `?voltar=${encodeURIComponent(redirect)}` : ""}`} className="font-semibold text-primary hover:underline">
            Criar conta grátis
          </Link>
        </>
      }
    >
      {unverified && (
        <div className="mb-6 flex gap-3 rounded-xl border border-ember/30 bg-ember-soft p-4" role="alert">
          <MailWarning className="mt-0.5 size-5 shrink-0 text-ember" />
          <div className="min-w-0 text-[14.5px]">
            <p className="font-semibold text-ink">Falta confirmar seu e-mail</p>
            <p className="mt-0.5 text-ink-2">Enviamos um código para {unverified}. Peça um novo se não encontrar.</p>
            <Button size="sm" variant="outline" className="mt-3" loading={resending} onClick={resend}>
              Enviar novo código
            </Button>
          </div>
        </div>
      )}

      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-5" noValidate>
        <Field label="E-mail ou usuário" error={errors.identifier?.message}>
          {(p) => <Input {...p} {...form.register("identifier")} icon={<AtSign />} autoComplete="username" autoFocus placeholder="voce@email.com" />}
        </Field>
        <Field label="Senha" error={errors.password?.message}>
          {(p) => <PasswordInput {...p} {...form.register("password")} autoComplete="current-password" placeholder="Sua senha" />}
        </Field>
        <div className="-mt-2 flex justify-end">
          <Link to="/esqueci-senha" className="text-sm font-medium text-primary hover:underline">
            Esqueci minha senha
          </Link>
        </div>

        {errors.root && (
          <p className="rounded-lg bg-danger-soft px-3.5 py-2.5 text-[14px] font-medium text-danger" role="alert">
            {errors.root.message}
          </p>
        )}

        <Button type="submit" size="lg" className="w-full" loading={isSubmitting}>
          Entrar
        </Button>
      </form>

      {import.meta.env.DEV && (
        <div className="mt-8 rounded-xl border border-dashed border-line-strong p-4">
          <p className="text-sm font-semibold">Contas de demonstração</p>
          <p className="mt-0.5 text-[13px] text-ink-3">Visíveis só em desenvolvimento. Senha: hasty123</p>
          <div className="mt-3 grid grid-cols-3 gap-2">
            {DEMO.map((d) => (
              <Button key={d.label} variant="secondary" size="sm" disabled={isSubmitting} onClick={() => enterDemo(d.identifier)}>
                Entrar como {d.label}
              </Button>
            ))}
          </div>
        </div>
      )}
    </AuthShell>
  );
}
