import { Link, Navigate, useNavigate, useSearchParams } from "react-router";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "sonner";
import { Check, Code2, HeartHandshake, Mail, Store } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/field";
import { PasswordInput, PasswordStrength } from "@/components/ui/password-input";
import { ApiError, api, errorMessage } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { ROLE_DESCRIPTION } from "@/lib/constants";
import { cn } from "@/lib/utils";
import { AuthShell } from "./auth-shell";
import { useTitle } from "@/lib/use-title";

const ROLES = [
  { value: "dev", label: "Sou dev", icon: Code2 },
  { value: "mei", label: "Tenho um negócio", icon: Store },
  { value: "ong", label: "Sou de uma ONG", icon: HeartHandshake },
] as const;

const schema = z
  .object({
    role: z.enum(["dev", "mei", "ong"]),
    firstName: z.string().trim().min(2, "Informe seu nome."),
    lastName: z.string().trim().min(2, "Informe seu sobrenome."),
    orgName: z.string().trim().optional(),
    username: z
      .string()
      .trim()
      .toLowerCase()
      .min(3, "Use pelo menos 3 caracteres.")
      .max(24, "Use no máximo 24 caracteres.")
      .regex(/^[a-z0-9._-]+$/, "Use apenas letras, números, ponto, hífen ou sublinhado."),
    email: z.string().trim().toLowerCase().email("Informe um e-mail válido."),
    password: z
      .string()
      .min(8, "A senha precisa ter pelo menos 8 caracteres.")
      .max(72, "A senha pode ter no máximo 72 caracteres.")
      .regex(/[A-Za-z]/, "Inclua pelo menos uma letra.")
      .regex(/[0-9]/, "Inclua pelo menos um número."),
    acceptTerms: z.boolean().refine((v) => v, "Aceite os termos para continuar."),
  })
  .refine((d) => d.role === "dev" || (d.orgName?.length ?? 0) >= 2, { path: ["orgName"], message: "Informe o nome do negócio ou da organização." });

type Values = z.infer<typeof schema>;

const slug = (value: string) =>
  value
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ".")
    .replace(/^\.+|\.+$/g, "")
    .slice(0, 24);

export default function Register() {
  useTitle("Criar conta");
  const { status } = useAuth();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const initialRole = (["dev", "mei", "ong"] as const).find((r) => r === params.get("perfil")) ?? "dev";

  const form = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: { role: initialRole, firstName: "", lastName: "", orgName: "", username: "", email: "", password: "", acceptTerms: false },
  });
  const { errors, isSubmitting, dirtyFields } = form.formState;
  const role = form.watch("role");
  const password = form.watch("password");
  const isOrg = role !== "dev";

  if (status === "authenticated") return <Navigate to="/inicio" replace />;

  // Sugere um nome de usuário a partir do nome, até a pessoa editar o campo.
  const suggestUsername = () => {
    if (dirtyFields.username) return;
    const { firstName, lastName, orgName } = form.getValues();
    const base = isOrg && orgName ? orgName : `${firstName} ${lastName}`;
    const value = slug(base);
    if (value.length >= 3) form.setValue("username", value);
  };

  const onSubmit = async (values: Values) => {
    try {
      const data = await api.post<{ email: string; devCode?: string }>("/auth/register", { ...values, orgName: isOrg ? values.orgName : undefined });
      toast.success("Conta criada! Agora confirme seu e-mail.");
      navigate(`/verificar-email?email=${encodeURIComponent(data.email)}`, { state: { devCode: data.devCode } });
    } catch (error) {
      if (error instanceof ApiError) {
        if (error.code === "EMAIL_NOT_VERIFIED") {
          toast("Esse e-mail já tem cadastro. Falta só confirmar.");
          navigate(`/verificar-email?email=${encodeURIComponent(values.email)}&reenviar=1`);
          return;
        }
        if (error.code === "EMAIL_TAKEN") {
          form.setError("email", { message: error.message });
          return;
        }
        if (error.fields) {
          for (const [key, message] of Object.entries(error.fields)) form.setError(key as keyof Values, { message });
          return;
        }
      }
      form.setError("root", { message: errorMessage(error) });
    }
  };

  return (
    <AuthShell
      title="Criar conta"
      description="Leva menos de um minuto. Escolha como você vai usar a HastyDEV."
      footer={
        <>
          Já tem conta?{" "}
          <Link to="/entrar" className="font-semibold text-primary hover:underline">
            Entrar
          </Link>
        </>
      }
    >
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-5" noValidate>
        <fieldset>
          <legend className="mb-2 text-sm font-semibold">Como você vai usar</legend>
          <div className="grid grid-cols-3 gap-2" role="radiogroup">
            {ROLES.map(({ value, label, icon: Icon }) => {
              const active = role === value;
              return (
                <label
                  key={value}
                  className={cn(
                    "relative flex cursor-pointer flex-col items-center gap-2 rounded-xl border px-2 py-3.5 text-center text-[13.5px] font-semibold transition-colors has-[:focus-visible]:ring-4 has-[:focus-visible]:ring-primary/20",
                    active ? "border-primary bg-primary-soft text-primary" : "border-line-strong bg-surface text-ink-2 hover:border-ink-3/60",
                  )}
                >
                  <input type="radio" value={value} className="sr-only" {...form.register("role")} />
                  <Icon className="size-5" />
                  {label}
                  {active && <Check className="absolute top-2 right-2 size-3.5" />}
                </label>
              );
            })}
          </div>
          <p className="mt-2 text-[13.5px] text-ink-3">{ROLE_DESCRIPTION[role]}</p>
        </fieldset>

        {isOrg && (
          <Field label={role === "ong" ? "Nome da ONG" : "Nome do negócio"} error={errors.orgName?.message}>
            {(p) => <Input {...p} {...form.register("orgName", { onBlur: suggestUsername })} placeholder={role === "ong" ? "Ex.: Instituto Mãos Dadas" : "Ex.: Doceria da Ana"} autoComplete="organization" />}
          </Field>
        )}

        <div className="grid gap-5 sm:grid-cols-2">
          <Field label={isOrg ? "Seu nome" : "Nome"} error={errors.firstName?.message}>
            {(p) => <Input {...p} {...form.register("firstName", { onBlur: suggestUsername })} autoComplete="given-name" />}
          </Field>
          <Field label="Sobrenome" error={errors.lastName?.message}>
            {(p) => <Input {...p} {...form.register("lastName", { onBlur: suggestUsername })} autoComplete="family-name" />}
          </Field>
        </div>

        <Field label="Nome de usuário" hint="Aparece no endereço do seu perfil." error={errors.username?.message}>
          {(p) => (
            <div className="relative">
              <span className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-[15px] text-ink-3">@</span>
              <Input {...p} {...form.register("username")} className="pl-8" autoComplete="username" autoCapitalize="none" spellCheck={false} />
            </div>
          )}
        </Field>

        <Field label="E-mail" error={errors.email?.message}>
          {(p) => <Input {...p} {...form.register("email")} type="email" icon={<Mail />} autoComplete="email" placeholder="voce@email.com" />}
        </Field>

        <Field label="Senha" error={errors.password?.message} hint="Mínimo de 8 caracteres, com letras e números.">
          {(p) => (
            <div className="space-y-2">
              <PasswordInput {...p} {...form.register("password")} autoComplete="new-password" />
              <PasswordStrength value={password} />
            </div>
          )}
        </Field>

        <div>
          <label className="flex cursor-pointer items-start gap-3 text-[14.5px] text-ink-2">
            <input type="checkbox" {...form.register("acceptTerms")} className="mt-0.5 size-[18px] shrink-0 accent-primary" aria-invalid={Boolean(errors.acceptTerms)} />
            <span>
              Li e aceito a{" "}
              <Link to="/privacidade" target="_blank" className="font-semibold text-primary hover:underline">
                política de privacidade
              </Link>
              .
            </span>
          </label>
          {errors.acceptTerms && (
            <p className="mt-1.5 text-[13px] font-medium text-danger" role="alert">
              {errors.acceptTerms.message}
            </p>
          )}
        </div>

        {errors.root && (
          <p className="rounded-lg bg-danger-soft px-3.5 py-2.5 text-[14px] font-medium text-danger" role="alert">
            {errors.root.message}
          </p>
        )}

        <Button type="submit" size="lg" className="w-full" loading={isSubmitting}>
          Criar conta
        </Button>
      </form>
    </AuthShell>
  );
}
