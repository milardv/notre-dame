// Avec npm run preview, vérifier la mise à jour en jeu puis une page périmée.
// node tools/shot.mjs tools/versions.mjs 960 720 'http://127.0.0.1:5202/?dev&pas&ado&lieu=1'
import assert from 'node:assert/strict'

export default async ({ page, ev, snap }) => {
  const origine = new URL(page.url())
  assert.equal(origine.hostname, '127.0.0.1', 'Exécuter sur le serveur de prévisualisation local')
  const { revision, date } = await ev(() => fetch('./version.json').then(r => r.json()))
  assert.equal(await ev(() => document.querySelector('#choix [aria-pressed=true]').dataset.p), 'ado')
  const ressources = await ev(() => performance.getEntriesByType('resource').map(e => e.name))
  for (const nom of ['gestes.bin', 'ciel.bin', 'quartier.json', 'tex/pierre.webp']) {
    assert(ressources.some(url => url.endsWith('/' + nom + '?v=' + revision)), nom)
  }
  assert.equal(await ev(() => document.querySelector('script[data-version]').dataset.version), revision)
  const html = await ev(() => fetch(location.href).then(r => r.text()))
  let prochaine = { revision: 'suivante', date: date + 1 }, obsolete = false, controles = 0
  await page.setRequestInterception(true)
  page.on('request', r => {
    const url = new URL(r.url())
    if (url.pathname.endsWith('/version.json')) {
      controles++
      return r.respond({ status: 200, contentType: 'application/json', body: JSON.stringify(prochaine) })
    }
    if (obsolete && r.isNavigationRequest() && !url.searchParams.has('v')) {
      // Même si le script du jeu n'existe plus, la page doit pouvoir se corriger.
      const ancien = html.replace('data-version="' + revision + '"', 'data-version="ancienne"')
        .replace('data-date="' + date + '"', 'data-date="1"').replace(/<script type="module"[^>]*><\/script>/, '')
      return r.respond({ status: 200, contentType: 'text/html', body: ancien })
    }
    return r.continue()
  })
  await ev(() => window.dispatchEvent(new Event('online')))
  await page.waitForFunction(() => document.querySelector('#aide').textContent.includes('Nouvelle version'))
  assert.equal(await ev(() => G.jeu.actif), true)
  assert.equal(page.url(), origine.href)
  await page.keyboard.press('p')
  await page.waitForSelector('#actualiser', { visible: true })
  await page.waitForFunction(() => getComputedStyle(document.querySelector('#menu')).opacity === '1')
  await snap('actualisation-pause')
  await page.click('#actualiser')
  await page.waitForFunction(() => new URL(location.href).searchParams.get('v') === 'suivante' && window.ok, { timeout: 60000 })
  assert.equal(await ev(() => G.corps === G.ado), true)
  console.log('Partie maintenue, nouvelle version proposée en pause, traceur conservé.')
  prochaine = { revision, date }
  obsolete = true
  const ancienne = new URL('?ado&pas&lieu=1#test', origine)
  await page.goto(ancienne.href, { waitUntil: 'domcontentloaded' })
  await page.waitForFunction(rev => new URL(location.href).searchParams.get('v') === rev && window.ok, { timeout: 60000 }, revision)
  const finale = new URL(page.url())
  assert(finale.searchParams.has('ado') && finale.searchParams.has('pas'))
  assert.equal(finale.searchParams.get('lieu'), '1')
  assert.equal(finale.hash, '#test')
  assert(controles >= 3)
  console.log('Page périmée remplacée à l’ouverture, paramètres conservés.', revision)
}
