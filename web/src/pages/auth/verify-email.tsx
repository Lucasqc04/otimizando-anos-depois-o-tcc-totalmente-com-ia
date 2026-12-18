import { useCallback, useEffect, useRef, useState } from "react";
import { Link, Navigate, useLocation, useNavigate, useSearchParams } from "react-router";
import { toast } from "sonner";
import { Mail, MailCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/field";
import { OtpInput } from "@/components/ui/otp-input";
import { ApiError, api, errorMessage } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import type { Rewards, SelfUser } from "@/lib/types";
import { AuthShell, DevCodeHint } from "./auth-shell";
import { useTitle } from "@/lib/use-title";

const COOLDOWN = 45;

export default function VerifyEmail() {
  useTitle("Confirmar e-mail");
  const { completeSession, status } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [params] = useSearchParams();
  const [email, setEmail] = useState(params.get("email") ?? "");
  const [emailDraft, setEmailDraft] = useState("");
  const [code, setCode] = useState("");
  const [devCode, setDevCode] = useState<string | undefined>((location.state as { devCode?: string } | null)?.devCode);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [resending, setResending] = useState(false);
  const [cooldown, setCooldown] = useState(devCode || params.get("email") ? COOLDOWN : 0);
  const autoResent = useRef(false);

  useEffect(() => {
    if (cooldown <= 0) return;
    const t = setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => clearTimeout(t);
  }, [cooldown]);

  const submit = useCallback(
    async (value: string) => {
      if (value.length !== 6 || !email) return;
      setSubmitting(true);
      setError(null);
      try {
        const data = await api.post<{ user: SelfUser; rewards: Rewards }>("/auth/verify-email", { email, code: value });
        completeSession(data);
        toast.success(`Conta confirmada. Boas-vindas, ${data.user.firstName}!`);
        navigate("/inicio", { replace: true });
      } catch (err) {
        setError(err instanceof ApiError && err.fields?.code ? err.fields.code : errorMessage(err));
        setCode("");
      } finally {
        setSubmitting(false);
      }
    },
    [email, completeSession, navigate],
  );

  const resend = useCallback(async () => {
    if (!email) return;
    setResending(true);
    setError(null);
    try {
      const data = await api.post<{ devCode?: string }>("/auth/resend-verification", { email });
      setDevCode(data.devCode);
      setCooldown(COOLDOWN);
      toast.success("Enviamos um novo código.");
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setResending(false);
    }
  }, [email]);

  // Quem chega pelo cadastro repetido pede um código novo automaticamente.
  useEffect(() => {
    if (params.get("reenviar") && email && !autoResent.current) {
      autoResent.current = true;
      void resend();
    }
  }, [params, email, resend]);

  if (status === "authenticated") return <Navigate to="/inicio" replace />;

  if (!email) {
    return (
      <AuthShell title="Confirmar e-mail" description="Informe o e-mail da sua conta para receber o código de confirmação.">
        <form
          className="space-y-5"
          onSubmit={(e) => {
            e.preventDefault();
            if (emailDraft.includes("@")) setEmail(emailDraft.trim().toLowerCase());
          }}
        >
          <Field label="E-mail">
            {(p) => <Input {...p} type="email" icon={<Mail />} value={emailDraft} onChange={(e) => setEmailDraft(e.target.value)} autoFocus required />}
          </Field>
          <Button type="submit" size="lg" className="w-full">
            Continuar
          </Button>
        </form>
      </AuthShell>
    );
  }

  return (
    <AuthShell
      title="Confirme seu e-mail"
      description={
        <>
          Digite o código de 6 dígitos que enviamos para <strong className="font-semibold text-ink">{email}</strong>. Ele vale por 15 minutos.
        </>
      }
      footer={
        <>
          E-mail errado?{" "}
          <Link to="/cadastro" className="font-semibold text-primary hover:underline">
            Voltar ao cadastro
          </Link>
        </>
      }
    >
      <div className="mb-6 grid size-14 place-items-center rounded-2xl bg-primary-soft text-primary">
        <MailCheck className="size-7" />
      </div>

      {devCode && (
        <DevCodeHint
          code={devCode}
          onFill={() => {
            setCode(devCode);
            void submit(devCode);
          }}
        />
      )}

      <form
        onSubmit={(e) => {
          e.preventDefault();
          void submit(code);
        }}
        className="space-y-5"
      >
        <OtpInput
          value={code}
          onChange={(v) => {
            setCode(v);
            setError(null);
            if (v.length === 6) void submit(v);
          }}
          invalid={Boolean(error)}
          autoFocus
        />
        {error && (
          <p className="text-[14px] font-medium text-danger" role="alert">
            {error}
          </p>
        )}
        <Button type="submit" size="lg" className="w-full" loading={submitting} disabled={code.length !== 6}>
          Confirmar e-mail
        </Button>
      </form>

      <p className="mt-6 text-center text-[14.5px] text-ink-3">
        Não chegou? Confira o spam ou{" "}
        {cooldown > 0 ? (
          <span>peça outro em {cooldown}s</span>
        ) : (
          <button type="button" onClick={resend} disabled={resending} className="font-semibold text-primary hover:underline disabled:opacity-60">
            {resending ? "enviando…" : "envie um novo código"}
          </button>
        )}
        .
      </p>
    </AuthShell>
  );
}
