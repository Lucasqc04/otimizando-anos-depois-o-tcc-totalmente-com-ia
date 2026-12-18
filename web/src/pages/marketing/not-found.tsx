import { Link } from "react-router";
import { Compass } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useTitle } from "@/lib/use-title";

export default function NotFound() {
  useTitle("Página não encontrada");
  return (
    <div className="mx-auto flex max-w-lg flex-col items-center py-20 text-center">
      <p className="numeral text-[96px] leading-none font-bold text-primary">404</p>
      <h1 className="mt-4 text-2xl font-semibold">Essa página não existe</h1>
      <p className="mt-2 text-ink-3">O link pode estar errado ou o conteúdo foi removido. Que tal voltar aos desafios?</p>
      <div className="mt-8 flex gap-3">
        <Button asChild>
          <Link to="/desafios">
            <Compass /> Explorar desafios
          </Link>
        </Button>
        <Button asChild variant="ghost">
          <Link to="/">Página inicial</Link>
        </Button>
      </div>
    </div>
  );
}
