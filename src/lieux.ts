// Lieux de la cathédrale : noms affichés en passant, départs rapides et noisettes à trouver.
import type { V3 } from './kit.ts'
export interface Noisette { nom: string; p: V3; texte: string }
export const NOISETTES: Noisette[] = [
  { nom: 'Le point zéro', p: [-29, .1, 0], texte: 'Une rose des vents en bronze marque, sur le parvis, le point zéro des routes de France : les distances depuis Paris se comptent d’ici.' },
  { nom: 'Portail du Jugement dernier', p: [2.6, 9.6, 1.1], texte: 'Au centre de la façade, le Christ juge les morts. Sur les ébrasements, les douze apôtres ; à l’origine, l’ensemble était peint et doré.' },
  { nom: 'Galerie des Rois', p: [.7, 16.2, -11.6], texte: 'Vingt-huit rois de Juda. Pris pour des rois de France, ils furent décapités en 1793 ; 21 têtes ont été retrouvées en 1977 et sont au musée de Cluny.' },
  { nom: 'Rose de l’Ouest', p: [1.2, 25, 1.4], texte: 'La plus ancienne des trois roses, vers 1225. La Vierge et deux anges, posés devant elle sur le balcon, s’y découpent comme sur une auréole.' },
  { nom: 'La Stryge', p: [-.4, 48, -24.4], texte: 'La plus célèbre des chimères n’a rien de médiéval : elle date du chantier de Viollet-le-Duc, au milieu du XIXᵉ siècle.' },
  { nom: 'Tour sud', p: [9.5, 69.5, 13.5], texte: 'Sous vos pattes, le bourdon Emmanuel : 13 tonnes, fondu sous Louis XIV. Il sonne un fa dièse et ne retentit que pour les grandes occasions.' },
  { nom: 'Tour nord', p: [9.5, 69.5, -13.4], texte: 'Elle abrite huit cloches fondues en 2013. La tour nord est un peu plus large que sa sœur : les deux tours ne sont pas jumelles.' },
  { nom: 'Le coq de la flèche', p: [69.77, 96.3, -.35], texte: 'À 96 mètres, le coq doré de 2023 remplace celui tombé dans l’incendie du 15 avril 2019. Il renferme des reliques et le nom des bâtisseurs du chantier.' },
  { nom: 'Saint Thomas', p: [73.2, 43.3, 3.9], texte: 'Seize statues de cuivre descendent les noues. Une seule regarde la flèche : saint Thomas, patron des architectes, à qui Viollet-le-Duc a donné ses traits.' },
  { nom: 'La forêt', p: [40, 44.7, 0], texte: 'Sous ce plomb se cache « la forêt », la charpente de chêne détruite en 2019 et retaillée à la hache, à l’identique, avec les gestes du XIIIᵉ siècle.' },
  { nom: 'Rose du Midi', p: [70.4, 21.25, 23.8], texte: 'Offerte par Saint Louis vers 1260, elle mesure près de 13 mètres de diamètre. Sa dentelle de pierre tient le verre depuis plus de sept siècles.' },
  { nom: 'Rose du Nord', p: [69.4, 21.25, -24.7], texte: 'Elle a gardé l’essentiel de ses vitraux du XIIIᵉ siècle, où dominent le bleu et le violet.' },
  { nom: 'Arc-boutant du chevet', p: [122.6, 27, 3.2], texte: 'Une seule volée d’environ 15 mètres : ces arcs très tendus, repris au XIVᵉ siècle, comptent parmi les plus audacieux de l’art gothique.' },
  { nom: 'Gargouille du sud', p: [44.45, 21, 26.6], texte: 'Une gargouille crache l’eau de pluie loin des murs ; une chimère, elle, ne sert qu’à décorer et à effrayer.' },
  { nom: 'La sacristie', p: [100.2, 17, 48], texte: 'Bâtie par Lassus et Viollet-le-Duc entre 1845 et 1850, elle remplace l’archevêché saccagé pendant les émeutes de 1831.' },
  { nom: 'Croix du chevet', p: [107.2, 51.7, -.5], texte: 'Restée debout pendant l’incendie de 2019, la croix du chevet a été restaurée puis reposée sur le toit neuf.' }
]
export const DEPARTS: { nom: string; p: V3; vers: V3 }[] = [
  { nom: 'Parvis', p: [-34, .1, 3], vers: [1, 0, 0] }, { nom: 'Balcon de la Vierge', p: [1, 21.3, -4], vers: [0, 0, 1] }, { nom: 'Galerie des chimères', p: [1.6, 45.5, 2], vers: [0, 0, -1] }, { nom: 'Tour sud', p: [2.9, 66.8, 13], vers: [-1, 0, 0] }, { nom: 'Toit de la nef', p: [40, 44.6, 0], vers: [1, 0, 0] }, { nom: 'Pied de la flèche', p: [61, 44.6, 0], vers: [1, 0, 0] }, { nom: 'Rose du Midi', p: [70.4, 32.6, 23.7], vers: [1, 0, 0] }, { nom: 'Arcs-boutants du sud', p: [47.2, 14.1, 18], vers: [-1, 0, 0] }, { nom: 'Chevet et jardin', p: [150, .1, 6], vers: [-1, 0, 0] }
]
/** Nom de l'endroit où se trouve l'écureuil. */
export function lieu(x: number, y: number, z: number): string {
  const a = Math.abs(z)
  if (Math.hypot(x - 69.77, z) < 5 && y > 45) return y > 88 ? 'Sommet de la flèche' : 'Flèche'
  if (x < 19 && x > -2 && a < 27) { if (y < 1) return 'Pied de la façade'; if (y < 15) return a < 6 ? 'Portail du Jugement dernier' : z < 0 ? 'Portail de la Vierge' : 'Portail Sainte-Anne'; if (y < 21) return 'Galerie des Rois'; if (y < 35) return 'Balcon de la Vierge'; if (y < 45) return 'Grande galerie'; if (y < 48.5) return 'Galerie des chimères'; return z > 0 ? 'Tour sud' : 'Tour nord' }
  if (x > 60 && x < 80 && a > 8 && a < 28 && y > 1) return y > 33 ? (z > 0 ? 'Toit du croisillon sud' : 'Toit du croisillon nord') : z > 0 ? 'Façade Saint-Étienne' : 'Façade du Cloître'
  if (z > 25 && z < 56 && x > 78 && x < 113) return 'Sacristie'
  if (x > 17 && x < 136 && a < 28 && y > 1) { if (x > 107) return y > 33 ? 'Croupe du chœur' : 'Chevet'; const n = x < 62 ? 'de la nef' : 'du chœur'; if (y > 33) return 'Toit ' + n; if (y > 21.5) return a < 13.8 ? 'Tribunes ' + n : 'Arcs-boutants ' + n; return y > 10 ? 'Terrasse des chapelles' : 'Chapelles ' + n }
  if (x < 0 && x > -105 && a < 45) return 'Parvis'; if (x > 125 && a < 60) return 'Square Jean-XXIII'; if (z < -26) return 'Rue du Cloître-Notre-Dame'; return 'Île de la Cité'
}
