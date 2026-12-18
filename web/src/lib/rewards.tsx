import { createContext, useCallback, useContext, useState, type ReactNode } from "react";
import { useQueryClient } from "@tanstack/react-query";
import confetti from "canvas-confetti";
import { toast } from "sonner";
import { Zap } from "lucide-react";
import { Dialog } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { BadgeIcon } from "@/components/domain/badge-icon";
import type { Rewards } from "./types";

const RewardsContext = createContext<{ celebrate: (rewards: Rewards) => void } | null>(null);

const prefersReducedMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

function burst() {
  if (prefersReducedMotion()) return;
  const colors = ["#FFD21F", "#5B2EE5", "#A07CFF", "#0B8F62", "#FF8A4C"];
  confetti({ particleCount: 90, spread: 75, origin: { y: 0.65 }, colors, disableForReducedMotion: true });
  setTimeout(() => confetti({ particleCount: 60, angle: 60, spread: 60, origin: { x: 0, y: 0.7 }, colors }), 180);
  setTimeout(() => confetti({ particleCount: 60, angle: 120, spread: 60, origin: { x: 1, y: 0.7 }, colors }), 300);
}

/**
 * Toda ação que rende XP passa por aqui: um toast discreto com o XP ganho,
 * um toast por conquista e, quando sobe de nível, o único momento de celebração com confete.
 */
export function RewardsProvider({ children }: { children: ReactNode }) {
  const client = useQueryClient();
  const [levelUp, setLevelUp] = useState<Rewards["levelUp"]>(null);

  const celebrate = useCallback(
    (rewards: Rewards) => {
      if (!rewards || (rewards.xp <= 0 && rewards.badges.length === 0 && !rewards.levelUp)) return;
      client.invalidateQueries({ queryKey: ["me"] });

      if (rewards.xp > 0) {
        toast(`+${rewards.xp} XP`, {
          icon: <Zap className="size-4 fill-reward text-reward-deep" />,
          description: rewards.levelUp ? undefined : "Continue assim para subir de nível.",
          duration: 2600,
        });
      }
      rewards.badges.forEach((badge, i) => {
        setTimeout(
          () =>
            toast(`Conquista desbloqueada: ${badge.name}`, {
              description: badge.description,
              icon: <BadgeIcon icon={badge.icon} size={28} />,
              duration: 4500,
            }),
          350 * (i + 1),
        );
      });
      if (rewards.levelUp) {
        setTimeout(() => {
          setLevelUp(rewards.levelUp);
          burst();
        }, 500);
      }
    },
    [client],
  );

  return (
    <RewardsContext.Provider value={{ celebrate }}>
      {children}
      <Dialog
        open={Boolean(levelUp)}
        onOpenChange={(open) => !open && setLevelUp(null)}
        title={levelUp ? `Você chegou ao nível ${levelUp.level}` : ""}
        description="Cada desafio resolvido deixa seu perfil mais forte para recrutadores e clientes."
        className="text-center"
        footer={
          <Button className="w-full" size="lg" onClick={() => setLevelUp(null)}>
            Continuar
          </Button>
        }
      >
        {levelUp && (
          <div className="flex flex-col items-center py-2">
            <div className="relative grid size-28 place-items-center rounded-[32%] bg-reward shadow-[0_18px_40px_-14px_rgb(255_210_31/0.9),inset_0_-6px_0_rgb(0_0_0/0.12)]">
              <span className="numeral text-5xl font-bold text-[#1a1433]">{levelUp.level}</span>
            </div>
            <p className="display mt-5 text-2xl">{levelUp.title}</p>
          </div>
        )}
      </Dialog>
    </RewardsContext.Provider>
  );
}

export function useRewards() {
  const ctx = useContext(RewardsContext);
  if (!ctx) throw new Error("useRewards fora do RewardsProvider");
  return ctx;
}
