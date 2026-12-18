import { useRef, useState } from "react";
import { useNavigate } from "react-router";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "sonner";
import { Camera, Globe, KeyRound, LogOut, MapPin, Save, Trash2 } from "lucide-react";
import { Avatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Field, Input, Textarea } from "@/components/ui/field";
import { Panel } from "@/components/ui/misc";
import { PasswordInput, PasswordStrength } from "@/components/ui/password-input";
import { Segmented } from "@/components/ui/segmented";
import { TagInput } from "@/components/ui/tag-input";
import { GithubIcon, InstagramIcon, LinkedinIcon, WhatsappIcon } from "@/components/domain/brand-icons";
import { PageHeader } from "@/layouts/app-layout";
import { ApiError, api, errorMessage } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { TECH_SUGGESTIONS } from "@/lib/constants";
import { useTheme } from "@/lib/theme";
import type { SelfUser } from "@/lib/types";
import { useTitle } from "@/lib/use-title";

const SECTIONS = [
  { id: "perfil", label: "Perfil" },
  { id: "links", label: "Links" },
  { id: "seguranca", label: "Senha e sessões" },
  { id: "aparencia", label: "Aparência" },
];

const profileSchema = z.object({
  firstName: z.string().trim().min(2, "Informe seu nome.").max(60),
  lastName: z.string().trim().min(2, "Informe seu sobrenome.").max(60),
  username: z
    .string()
    .trim()
    .toLowerCase()
    .min(3, "Use pelo menos 3 caracteres.")
    .max(24, "Use no máximo 24 caracteres.")
    .regex(/^[a-z0-9._-]+$/, "Use apenas letras, números, ponto, hífen ou sublinhado."),
  orgName: z.string().trim().max(120),
  headline: z.string().trim().max(120, "Use no máximo 120 caracteres."),
  location: z.string().trim().max(80),
  bio: z.string().trim().max(1500, "Use no máximo 1500 caracteres."),
  skills: z.array(z.string()).max(15),
  github: z.string().trim().max(200),
  linkedin: z.string().trim().max(200),
  instagram: z.string().trim().max(200),
  whatsapp: z.string().trim().regex(/^[0-9+()\s-]{0,20}$/, "Use apenas números, espaço, parênteses, + ou -."),
  website: z.string().trim().max(200),
});
type ProfileValues = z.infer<typeof profileSchema>;

const toValues = (u: SelfUser): ProfileValues => ({
  firstName: u.firstName,
  lastName: u.lastName,
  username: u.username,
  orgName: u.orgName ?? "",
  headline: u.headline ?? "",
  location: u.location ?? "",
  bio: u.bio ?? "",
  skills: u.skills,
  github: u.links.github ?? "",
  linkedin: u.links.linkedin ?? "",
  instagram: u.links.instagram ?? "",
  whatsapp: u.links.whatsapp ?? "",
  website: u.links.website ?? "",
});

export default function Settings() {
  useTitle("Configurações");
  const { user } = useAuth();
  if (!user) return null;
  return (
    <div className="mx-auto max-w-5xl">
      <PageHeader title="Configurações" description="Seu perfil público, seus links e a segurança da conta." />
      <div className="grid gap-8 lg:grid-cols-[200px_minmax(0,1fr)]">
        <nav aria-label="Seções" className="hidden lg:block">
          <ul className="sticky top-24 space-y-0.5">
            {SECTIONS.map((s) => (
              <li key={s.id}>
                <a href={`#${s.id}`} className="block rounded-lg px-3 py-2 text-[14.5px] font-medium text-ink-2 hover:bg-surface-2 hover:text-ink">
                  {s.label}
                </a>
              </li>
            ))}
          </ul>
        </nav>
        <div className="min-w-0 space-y-6">
          <ProfileForm user={user} />
          <PasswordForm />
          <Sessions />
          <Appearance />
        </div>
      </div>
    </div>
  );
}

function ProfileForm({ user }: { user: SelfUser }) {
  const { setUser } = useAuth();
  const isOrg = user.role === "mei" || user.role === "ong";
  const form = useForm<ProfileValues>({ resolver: zodResolver(profileSchema), defaultValues: toValues(user) });
  const { errors, isSubmitting, isDirty } = form.formState;

  const onSubmit = async (values: ProfileValues) => {
    try {
      const data = await api.patch<{ user: SelfUser }>("/users/me", values);
      setUser(data.user);
      form.reset(toValues(data.user));
      toast.success("Perfil atualizado.");
    } catch (error) {
      if (error instanceof ApiError && error.fields) {
        for (const [key, message] of Object.entries(error.fields)) form.setError(key as keyof ProfileValues, { message });
        toast.error("Revise os campos destacados.");
      } else toast.error(errorMessage(error));
    }
  };

  return (
    <form onSubmit={form.handleSubmit(onSubmit)} noValidate className="space-y-6">
      <Panel id="perfil" className="scroll-mt-24 space-y-5 p-5 sm:p-6">
        <h2 className="text-[17px] font-semibold">Perfil</h2>
        <AvatarField user={user} />
        {isOrg && (
          <Field label={user.role === "ong" ? "Nome da ONG" : "Nome do negócio"} error={errors.orgName?.message}>
            {(p) => <Input {...p} {...form.register("orgName")} />}
          </Field>
        )}
        <div className="grid gap-5 sm:grid-cols-2">
          <Field label="Nome" error={errors.firstName?.message}>
            {(p) => <Input {...p} {...form.register("firstName")} autoComplete="given-name" />}
          </Field>
          <Field label="Sobrenome" error={errors.lastName?.message}>
            {(p) => <Input {...p} {...form.register("lastName")} autoComplete="family-name" />}
          </Field>
        </div>
        <div className="grid gap-5 sm:grid-cols-2">
          <Field label="Nome de usuário" error={errors.username?.message} hint={`${window.location.host}/u/${form.watch("username")}`}>
            {(p) => (
              <div className="relative">
                <span className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-[15px] text-ink-3">@</span>
                <Input {...p} {...form.register("username")} className="pl-8" autoCapitalize="none" spellCheck={false} />
              </div>
            )}
          </Field>
          <Field label="E-mail" hint="Usado para entrar e receber avisos. Não aparece no perfil.">
            {(p) => <Input {...p} value={user.email} readOnly disabled />}
          </Field>
        </div>
        <Field label="Título" optional error={errors.headline?.message} hint={isOrg ? "Ex.: Padaria artesanal no centro de Campinas" : "Ex.: Dev front-end apaixonada por acessibilidade"}>
          {(p) => <Input {...p} {...form.register("headline")} maxLength={120} />}
        </Field>
        <Field label="Localização" optional error={errors.location?.message}>
          {(p) => <Input {...p} {...form.register("location")} icon={<MapPin />} placeholder="Cidade, UF" maxLength={80} />}
        </Field>
        <Field label="Bio" optional error={errors.bio?.message} hint={`${form.watch("bio").length}/1500`}>
          {(p) => <Textarea {...p} {...form.register("bio")} rows={4} maxLength={1500} placeholder={isOrg ? "Conte a história de vocês e o impacto que buscam." : "Conte sua trajetória, o que você gosta de construir e o que quer aprender."} />}
        </Field>
        {!isOrg && (
          <Field label="Habilidades" optional error={errors.skills?.message} hint="Até 15. Usamos para recomendar desafios para você.">
            {(p) => (
              <Controller
                control={form.control}
                name="skills"
                render={({ field }) => <TagInput id={p.id} value={field.value} onChange={field.onChange} suggestions={TECH_SUGGESTIONS} max={15} describedBy={p["aria-describedby"]} placeholder="Ex.: React" />}
              />
            )}
          </Field>
        )}
      </Panel>

      <Panel id="links" className="scroll-mt-24 space-y-5 p-5 sm:p-6">
        <div>
          <h2 className="text-[17px] font-semibold">Links</h2>
          <p className="mt-0.5 text-sm text-ink-3">Aparecem como botões no seu perfil. Pode colar o link ou só o usuário.</p>
        </div>
        <div className="grid gap-5 sm:grid-cols-2">
          <Field label="GitHub" optional error={errors.github?.message}>
            {(p) => <Input {...p} {...form.register("github")} icon={<GithubIcon />} placeholder="seu-usuario" />}
          </Field>
          <Field label="LinkedIn" optional error={errors.linkedin?.message}>
            {(p) => <Input {...p} {...form.register("linkedin")} icon={<LinkedinIcon />} placeholder="seu-usuario" />}
          </Field>
          <Field label="Instagram" optional error={errors.instagram?.message}>
            {(p) => <Input {...p} {...form.register("instagram")} icon={<InstagramIcon />} placeholder="@seu.perfil" />}
          </Field>
          <Field label="WhatsApp" optional error={errors.whatsapp?.message}>
            {(p) => <Input {...p} {...form.register("whatsapp")} icon={<WhatsappIcon />} inputMode="tel" placeholder="+55 11 91234-5678" />}
          </Field>
        </div>
        <Field label="Site" optional error={errors.website?.message}>
          {(p) => <Input {...p} {...form.register("website")} icon={<Globe />} type="url" placeholder="https://seusite.com" />}
        </Field>
      </Panel>

      <div className="sticky bottom-20 z-10 flex justify-end lg:bottom-4">
        <Button type="submit" size="lg" loading={isSubmitting} disabled={!isDirty} className="shadow-[var(--shadow-lift)]">
          <Save /> Salvar perfil
        </Button>
      </div>
    </form>
  );
}

function AvatarField({ user }: { user: SelfUser }) {
  const { setUser } = useAuth();
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);

  const upload = async (file: File | undefined) => {
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      toast.error("A foto pode ter no máximo 5 MB.");
      return;
    }
    setBusy(true);
    try {
      const body = new FormData();
      body.append("avatar", file);
      const data = await api.post<{ user: SelfUser }>("/users/me/avatar", body);
      setUser(data.user);
      toast.success("Foto atualizada.");
    } catch (error) {
      toast.error(errorMessage(error));
    } finally {
      setBusy(false);
      if (input.current) input.current.value = "";
    }
  };

  const remove = async () => {
    setBusy(true);
    try {
      const data = await api.delete<{ user: SelfUser }>("/users/me/avatar");
      setUser(data.user);
      toast.success("Foto removida.");
    } catch (error) {
      toast.error(errorMessage(error));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex items-center gap-5">
      <Avatar name={user.name} src={user.avatarUrl} size={80} square={user.role !== "dev"} />
      <div>
        <div className="flex flex-wrap gap-2">
          <Button type="button" variant="outline" size="sm" loading={busy} onClick={() => input.current?.click()}>
            <Camera /> {user.avatarUrl ? "Trocar foto" : "Enviar foto"}
          </Button>
          {user.avatarUrl && (
            <Button type="button" variant="ghost" size="sm" disabled={busy} onClick={remove}>
              <Trash2 /> Remover
            </Button>
          )}
        </div>
        <p className="mt-1.5 text-[13px] text-ink-3">JPG, PNG ou WebP até 5 MB.</p>
        <input ref={input} type="file" accept="image/png,image/jpeg,image/webp,image/gif" className="hidden" onChange={(e) => upload(e.target.files?.[0])} aria-label="Escolher foto de perfil" />
      </div>
    </div>
  );
}

function PasswordForm() {
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setErrors({});
    try {
      await api.put("/auth/password", { currentPassword: current, newPassword: next });
      setCurrent("");
      setNext("");
      toast.success("Senha alterada. As outras sessões foram encerradas.");
    } catch (error) {
      if (error instanceof ApiError && error.fields) setErrors(error.fields);
      else toast.error(errorMessage(error));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Panel id="seguranca" className="scroll-mt-24 p-5 sm:p-6">
      <h2 className="text-[17px] font-semibold">Alterar senha</h2>
      <form onSubmit={submit} className="mt-5 space-y-5" noValidate>
        <Field label="Senha atual" error={errors.currentPassword}>
          {(p) => <PasswordInput {...p} value={current} onChange={(e) => setCurrent(e.target.value)} autoComplete="current-password" />}
        </Field>
        <Field label="Nova senha" error={errors.newPassword} hint="Mínimo de 8 caracteres, com letras e números.">
          {(p) => (
            <div className="space-y-2">
              <PasswordInput {...p} value={next} onChange={(e) => setNext(e.target.value)} autoComplete="new-password" />
              <PasswordStrength value={next} />
            </div>
          )}
        </Field>
        <Button type="submit" variant="secondary" loading={saving} disabled={!current || next.length < 8}>
          <KeyRound /> Alterar senha
        </Button>
      </form>
    </Panel>
  );
}

function Sessions() {
  const { logout } = useAuth();
  const navigate = useNavigate();
  const [busy, setBusy] = useState(false);
  const logoutAll = async () => {
    setBusy(true);
    try {
      await api.post("/auth/logout-all");
      await logout();
      toast.success("Você saiu de todos os dispositivos.");
      navigate("/entrar", { replace: true });
    } catch (error) {
      toast.error(errorMessage(error));
      setBusy(false);
    }
  };
  return (
    <Panel className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
      <div>
        <h2 className="text-[17px] font-semibold">Sessões</h2>
        <p className="mt-0.5 text-sm text-ink-3">Esqueceu a conta aberta em outro computador? Saia de todos os dispositivos, inclusive deste.</p>
      </div>
      <Button variant="outline" loading={busy} onClick={logoutAll} className="shrink-0">
        <LogOut /> Sair de todos
      </Button>
    </Panel>
  );
}

function Appearance() {
  const { theme, setTheme } = useTheme();
  return (
    <Panel id="aparencia" className="flex scroll-mt-24 flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
      <div>
        <h2 className="text-[17px] font-semibold">Aparência</h2>
        <p className="mt-0.5 text-sm text-ink-3">Fica salvo neste navegador.</p>
      </div>
      <Segmented
        label="Tema"
        value={theme}
        onChange={setTheme}
        options={[
          { value: "light", label: "Claro" },
          { value: "dark", label: "Escuro" },
        ]}
      />
    </Panel>
  );
}
