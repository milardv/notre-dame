// Ce script est inclus dans la page de démarrage, avant l'exécution du jeu.
(() => {
  const page = document.currentScript.dataset
  let enCours = false, derniereDate = Number(page.date)
  async function verifier() {
    if (enCours) return
    enCours = true
    try {
      const rep = await fetch('./version.json?t=' + Date.now(), {
        cache: 'no-store', signal: AbortSignal.timeout(6000)
      })
      if (!rep.ok) return
      const { revision, date } = await rep.json()
      if (!Number.isSafeInteger(date) || date <= derniereDate) return
      if (typeof revision !== 'string' || !/^[a-z0-9]{6,64}$/.test(revision)) return
      derniereDate = date
      const url = new URL(location.href)
      // Ne pas boucler si les différents caches du site se mettent à jour en décalé.
      if (revision === page.version || url.searchParams.get('v') === revision) return
      url.searchParams.set('v', revision)
      if (!document.getElementById('accueil').classList.contains('cache')) {
        location.replace(url)
      } else {
        window.dispatchEvent(new CustomEvent('version-disponible', { detail: revision }))
      }
    } catch {
      // Hors ligne, laisser le jeu courant fonctionner et réessayer au retour.
    } finally {
      enCours = false
    }
  }
  verifier()
  const auRetour = () => { if (!document.hidden) verifier() }
  document.addEventListener('visibilitychange', auRetour)
  window.addEventListener('pageshow', e => { if (e.persisted) auRetour() })
  window.addEventListener('online', auRetour)
  setInterval(auRetour, 120000)
})()
