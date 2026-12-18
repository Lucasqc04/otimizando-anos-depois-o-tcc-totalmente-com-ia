import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "sonner";
import { CheckCircle2 } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Field, Input, Textarea } from "@/components/ui/field";
import { ApiError, api } from "@/lib/api";
import { useAuth } from "@/lib/auth";

const schema = z.object({
  name: z.string().trim().min(2, "Informe seu nome."),
  email: z.string().trim().email("Informe um e-mail válido."),
  subject: z.string().trim().min(3, "Informe o assunto."),
  message: z.string().trim().min(10, "Escreva pelo menos 10 caracteres."),
  website: z.string().optional(),
});
type Values = z.infer<typeof schema>;

export function ContactForm() {
  const { user } = useAuth();
  const [sent, setSent] = useState(false);
  const form = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: { name: user ? `${user.firstName} ${user.lastName}` : "", email: user?.email ?? "", subject: "", message: "", website: "" },
  });

  const onSubmit = form.handleSubmit(async (values) => {
    try {
      await api.post("/contact", values);
      setSent(true);
      form.reset({ ...values, subject: "", message: "" });
    } catch (error) {
      if (error instanceof ApiError && error.fields) {
        Object.entries(error.fields).forEach(([key, message]) => form.setError(key as keyof Values, { message }));
      } else toast.error(error instanceof ApiError ? error.message : "Não foi possível enviar.");
    }
  });

  if (sent) {
    return (
      <div className="rounded-2xl border border-mint/30 bg-mint-soft p-8 text-center">
        <CheckCircle2 className="mx-auto size-10 text-mint" />
        <p className="mt-3 text-lg font-semibold">Mensagem enviada</p>
        <p className="mt-1 text-ink-2">Respondemos no e-mail informado em até 2 dias úteis.</p>
        <Button variant="ghost" className="mt-4" onClick={() => setSent(false)}>
          Enviar outra mensagem
        </Button>
      </div>
    );
  }

  const { errors } = form.formState;
  return (
    <form onSubmit={onSubmit} className="grid gap-4 sm:grid-cols-2" noValidate>
      <Field label="Nome" error={errors.name?.message}>
        {(p) => <Input {...p} {...form.register("name")} autoComplete="name" />}
      </Field>
      <Field label="E-mail" error={errors.email?.message}>
        {(p) => <Input {...p} {...form.register("email")} type="email" autoComplete="email" />}
      </Field>
      <Field label="Assunto" error={errors.subject?.message} className="sm:col-span-2">
        {(p) => <Input {...p} {...form.register("subject")} placeholder="Ex.: Quero publicar um desafio da minha ONG" />}
      </Field>
      <Field label="Mensagem" error={errors.message?.message} className="sm:col-span-2">
        {(p) => <Textarea {...p} {...form.register("message")} rows={5} />}
      </Field>
      <input type="text" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden {...form.register("website")} />
      <div className="sm:col-span-2">
        <Button type="submit" size="lg" loading={form.formState.isSubmitting}>
          Enviar mensagem
        </Button>
      </div>
    </form>
  );
}
