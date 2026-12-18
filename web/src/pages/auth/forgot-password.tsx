import { useState } from "react";
import { Link, useNavigate } from "react-router";
import { toast } from "sonner";
import { KeyRound, Mail } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/field";
import { OtpInput } from "@/components/ui/otp-input";
import { PasswordInput, PasswordStrength } from "@/components/ui/password-input";
import { ApiError, api, errorMessage } from "@/lib/api";
import { AuthShell, DevCodeHint } from "./auth-shell";
import { useTitle } from "@/lib/use-title";

export default function ForgotPassword() {
  useTitle("Recuperar senha");
  const navigate = useNavigate();
  const [step, setStep] = useState<"request" | "reset">("request");
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [password, setPassword] = useState("");
  const [devCode, setDevCode] = useState<string>();
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const request = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.includes("@")) {
      setErrors({ email: "Informe um e-mail válido." });
      return;
    }
    setLoading(true);
    setErrors({});
    try {
      const data = await api.post<{ devCode?: string }>("/auth/forgot-password", { email: email.trim().toLowerCase() });
      setDevCode(data.devCode);
      setStep("reset");
    } catch (error) {
      setErrors(error instanceof ApiError && error.fields ? error.fields : { root: errorMessage(error) });
    } finally {
      setLoading(false);
    }
  };

  const reset = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setErrors({});
    try {
      await api.post("/auth/reset-password", { email: email.trim().toLowerCase(), code, password });
      toast.success("Senha alterada. Entre com a nova senha.");
      navigate("/entrar", { replace: true });
    } catch (error) {
      setErrors(error instanceof ApiError && error.fields ? error.fields : { root: errorMessage(error) });
    } finally {
      setLoading(false);
    }
  };

  const footer = (
    <>
      Lembrou?{" "}
      <Link to="/entrar" className="font-semibold text-primary hover:underline">
        Voltar para entrar
      </Link>
    </>
  );

  if (step === "request") {
    return (
      <AuthShell title="Recuperar senha" description="Informe o e-mail da conta. Se ele estiver cadastrado, enviamos um código para criar uma nova senha." footer={footer}>
        <form onSubmit={request} className="space-y-5" noValidate>
          <Field label="E-mail" error={errors.email}>
            {(p) => <Input {...p} type="email" icon={<Mail />} value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" autoFocus />}
          </Field>
          {errors.root && (
            <p className="rounded-lg bg-danger-soft px-3.5 py-2.5 text-[14px] font-medium text-danger" role="alert">
              {errors.root}
            </p>
          )}
          <Button type="submit" size="lg" className="w-full" loading={loading}>
            Enviar código
          </Button>
        </form>
      </AuthShell>
    );
  }

  return (
    <AuthShell
      title="Crie uma nova senha"
      description={
        <>
          Se <strong className="font-semibold text-ink">{email}</strong> tiver conta, o código já está na caixa de entrada.
        </>
      }
      footer={footer}
    >
      {devCode && <DevCodeHint code={devCode} onFill={() => setCode(devCode)} />}
      <form onSubmit={reset} className="space-y-5" noValidate>
        <div className="space-y-1.5">
          <p className="text-sm font-semibold">Código de 6 dígitos</p>
          <OtpInput value={code} onChange={setCode} invalid={Boolean(errors.code)} autoFocus />
          {errors.code && (
            <p className="text-[13px] font-medium text-danger" role="alert">
              {errors.code}
            </p>
          )}
        </div>
        <Field label="Nova senha" error={errors.password} hint="Mínimo de 8 caracteres, com letras e números.">
          {(p) => (
            <div className="space-y-2">
              <PasswordInput {...p} value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="new-password" />
              <PasswordStrength value={password} />
            </div>
          )}
        </Field>
        {errors.root && (
          <p className="rounded-lg bg-danger-soft px-3.5 py-2.5 text-[14px] font-medium text-danger" role="alert">
            {errors.root}
          </p>
        )}
        <Button type="submit" size="lg" className="w-full" loading={loading} disabled={code.length !== 6 || password.length < 8}>
          <KeyRound /> Salvar nova senha
        </Button>
        <button type="button" onClick={() => setStep("request")} className="w-full text-center text-sm font-medium text-ink-3 hover:text-ink">
          Usar outro e-mail
        </button>
      </form>
    </AuthShell>
  );
}
