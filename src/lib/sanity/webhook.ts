import { z } from "zod";

export const limiteWebhook = 1024 * 1024;

export const documentoWebhook = z.object({
  _type: z.string().trim().min(1).max(128),
  slug: z.object({ current: z.string().min(1).max(220).nullish() }).nullish(),
});

// Conte o fluxo real inclusive quando não houver um tamanho declarado.
export function limitarFluxo(limite: number) {
  let total = 0;
  return new TransformStream<Uint8Array, Uint8Array>({
    transform(parte, controlador) {
      total += parte.byteLength;
      if (total > limite) throw new RangeError("Limite de tamanho excedido");
      controlador.enqueue(parte);
    },
  });
}
