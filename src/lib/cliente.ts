"use client";

import { useSyncExternalStore } from "react";

const nada = () => () => {};

/** true solo en el navegador: lo que depende de la fecha local no se dibuja en el servidor. */
export function useEnCliente(): boolean {
  return useSyncExternalStore(
    nada,
    () => true,
    () => false,
  );
}
