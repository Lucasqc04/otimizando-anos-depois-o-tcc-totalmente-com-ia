import { useState } from "react";
import { cn, initials } from "@/lib/utils";

const palette = ["#5B2EE5", "#E4540F", "#0B8F62", "#C02684", "#1F6FD1", "#8A5A00"];

interface AvatarProps {
  name: string;
  src?: string | null;
  size?: number;
  className?: string;
  square?: boolean;
}

export function Avatar({ name, src, size = 40, className, square }: AvatarProps) {
  const [failed, setFailed] = useState(false);
  const color = palette[[...name].reduce((sum, c) => sum + c.charCodeAt(0), 0) % palette.length];
  const radius = square ? "rounded-[28%]" : "rounded-full";
  if (src && !failed) {
    return (
      <img
        src={src}
        alt=""
        width={size}
        height={size}
        onError={() => setFailed(true)}
        className={cn("shrink-0 bg-surface-2 object-cover", radius, className)}
        style={{ width: size, height: size }}
      />
    );
  }
  return (
    <span
      aria-hidden
      className={cn("inline-grid shrink-0 place-items-center font-semibold text-white select-none", radius, className)}
      style={{ width: size, height: size, background: color, fontSize: Math.max(11, size * 0.38) }}
    >
      {initials(name)}
    </span>
  );
}
