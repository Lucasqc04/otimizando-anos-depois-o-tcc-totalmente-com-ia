import { Link } from "react-router";
import { Bookmark } from "lucide-react";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/misc";
import { ProjectTicket, ProjectTicketSkeleton } from "@/components/domain/project-ticket";
import { PageHeader } from "@/layouts/app-layout";
import { useBookmarks } from "@/lib/queries";
import { useTitle } from "@/lib/use-title";

export default function Saved() {
  useTitle("Salvos");
  const bookmarks = useBookmarks();
  const items = bookmarks.data?.items ?? [];
  return (
    <div className="mx-auto max-w-6xl">
      <PageHeader title="Salvos" description="Desafios que você quer acompanhar. Avisamos no painel quando o prazo estiver perto." />
      {bookmarks.isPending ? (
        <div className="grid gap-4 xl:grid-cols-2">
          <ProjectTicketSkeleton />
          <ProjectTicketSkeleton />
        </div>
      ) : items.length === 0 ? (
        <EmptyState
          icon={<Bookmark />}
          title="Nada salvo ainda"
          description="Toque no ícone de marcador em qualquer desafio para guardar aqui."
          action={
            <Button asChild>
              <Link to="/desafios">Explorar desafios</Link>
            </Button>
          }
        />
      ) : (
        <div className="grid gap-4 xl:grid-cols-2">
          {items.map((p) => (
            <ProjectTicket key={p.id} project={p} />
          ))}
        </div>
      )}
    </div>
  );
}
