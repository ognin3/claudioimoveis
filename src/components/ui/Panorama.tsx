import Image from "next/image";
import { fotoImovel } from "@/lib/sanity/fotos";

// A legenda e as informações permanecem no HTML. A fotografia é decorativa.
export function Panorama({
  foto,
  prioridade = false,
}: {
  foto?: string;
  prioridade?: boolean;
}) {
  if (!foto) return null;
  return (
    <div className="panorama" aria-hidden>
      <Image
        src={fotoImovel(foto, "vitrine")}
        alt=""
        fill
        sizes="(max-width: 640px) 100vw, (min-width: 1560px) 1440px, 94vw"
        quality={80}
        loading={prioridade ? "eager" : "lazy"}
        fetchPriority={prioridade ? "high" : "auto"}
        className="object-cover"
      />
    </div>
  );
}
