// Les fichiers copiés depuis public ne portent pas l'empreinte ajoutée par Vite.
export const ressource = (nom: string) => import.meta.env.BASE_URL + nom +
  (import.meta.env.PROD ? '?v=' + import.meta.env.VITE_REVISION : '')
