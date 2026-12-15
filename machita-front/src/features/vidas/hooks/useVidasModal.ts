import { useNavigate, useSearch } from "@tanstack/react-router";
import { useCallback } from "react";

/**
 * Hook para controlar el modal de vidas usando el search param `?modal=vidas`
 * (validado en la ruta /_app), así el estado vive en la URL.
 *
 * @example
 * const { isOpen, openModal, closeModal } = useVidasModal();
 * openModal();  // Agrega ?modal=vidas a la URL
 * closeModal(); // Remueve ?modal=vidas de la URL
 */
export function useVidasModal() {
  const isOpen = useSearch({ strict: false, select: (s) => s.modal === "vidas" });
  const navigate = useNavigate();

  const openModal = useCallback(() => {
    navigate({ to: ".", search: (prev) => ({ ...prev, modal: "vidas" as const }), replace: true });
  }, [navigate]);

  const closeModal = useCallback(() => {
    navigate({ to: ".", search: ({ modal: _modal, ...rest }) => rest, replace: true });
  }, [navigate]);

  return { isOpen, openModal, closeModal };
}
