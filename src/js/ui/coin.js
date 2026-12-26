// An aureus drawn in SVG: a laureate head in profile and the emperor's name around the rim.
const LEGEND = {
  Augustus: 'CAESAR AVGVSTVS DIVI F PATER PATRIAE', Tiberius: 'TI CAESAR DIVI AVG F AVGVSTVS', Caligula: 'C CAESAR AVG GERM P M TR POT',
  Claudius: 'TI CLAVD CAESAR AVG P M TR P', Nero: 'NERO CAESAR AVGVSTVS', Vespasian: 'IMP CAESAR VESPASIANVS AVG', Titus: 'IMP T CAESAR VESPASIANVS',
  Domitian: 'IMP CAES DOMITIANVS AVG GERM', Nerva: 'IMP NERVA CAES AVG P M', Trajan: 'IMP TRAIANO AVG GER DAC P M', Hadrian: 'HADRIANVS AVGVSTVS',
  'Antoninus Pius': 'ANTONINVS AVG PIVS P P', 'Marcus Aurelius': 'M ANTONINVS AVG TR P', Commodus: 'M COMMODVS ANTONINVS AVG',
  'Septimius Severus': 'L SEPT SEV PERT AVG IMP', Caracalla: 'ANTONINVS PIVS AVG BRIT', Elagabalus: 'IMP ANTONINVS PIVS AVG', 'Severus Alexander': 'IMP SEV ALEXANDER AVG',
  'Philip the Arab': 'IMP M IVL PHILIPPVS AVG', Valerian: 'IMP C P LIC VALERIANVS AVG', Gallienus: 'GALLIENVS AVG', Aurelian: 'IMP AVRELIANVS AVG', Probus: 'IMP C PROBVS P F AVG',
  Diocletian: 'DIOCLETIANVS P F AVG', Constantine: 'CONSTANTINVS MAX AVG', 'Constantius II': 'D N CONSTANTIVS P F AVG', Julian: 'D N FL CL IVLIANVS P F AVG', 'Maximinus Thrax': 'MAXIMINVS PIVS AVG GERM', 'Gordian III': 'IMP GORDIANVS PIVS FEL AVG', Decius: 'IMP C M Q TRAIANVS DECIVS AVG', 'Claudius Gothicus': 'IMP CLAVDIVS AVG', Carus: 'IMP C M AVR CARVS P F AVG', 'Valentinian I': 'D N VALENTINIANVS P F AVG', Gratian: 'D N GRATIANVS P F AVG', Majorian: 'D N IVLIVS MAIORIANVS P F AVG', Anthemius: 'D N ANTHEMIVS P F AVG',
  Theodosius: 'D N THEODOSIVS P F AVG', Honorius: 'D N HONORIVS P F AVG', 'Valentinian III': 'D N PLA VALENTINIANVS P F AVG', 'Romulus Augustulus': 'D N ROMVLVS AVGVSTVS P F AVG',
};
export function coinSVG(name, size = 64) {
  const id = 'c' + Math.random().toString(36).slice(2, 8);
  const txt = LEGEND[name] || name.toUpperCase();
  const diadem = ['Constantine', 'Constantius II', 'Julian', 'Valentinian I', 'Gratian', 'Theodosius', 'Honorius', 'Valentinian III', 'Majorian', 'Anthemius', 'Romulus Augustulus'].includes(name); // from Constantine on, a pearl diadem instead of the laurel
  const beard = ['Maximinus Thrax', 'Decius', 'Claudius Gothicus', 'Carus', 'Hadrian', 'Antoninus Pius', 'Marcus Aurelius', 'Commodus', 'Septimius Severus', 'Caracalla', 'Philip the Arab', 'Valerian', 'Gallienus', 'Aurelian', 'Probus', 'Diocletian', 'Julian'].includes(name);
  return `<svg class="coin" viewBox="0 0 100 100" width="${size}" height="${size}">
  <defs><radialGradient id="${id}g" cx="40%" cy="35%" r="70%"><stop offset="0" stop-color="#fbe7a0"/><stop offset="0.6" stop-color="#d9a93e"/><stop offset="1" stop-color="#9a6b1c"/></radialGradient>
  <path id="${id}p" d="M50,50 m-38,0 a38,38 0 1,1 76,0 a38,38 0 1,1 -76,0"/></defs>
  <circle cx="50" cy="50" r="48" fill="url(#${id}g)" stroke="#7a5214" stroke-width="2"/>
  <circle cx="50" cy="50" r="33" fill="none" stroke="#a87a26" stroke-width="0.8" stroke-dasharray="1.5 2"/>
  <g fill="#b0802a" stroke="#7a5214" stroke-width="0.8">
    <path d="M40,74 C36,66 37,60 39,56 C35,55 33,52 35,49 C33,47 34,45 36,44 C35,40 36,36 38,33 C42,26 52,24 58,28 C64,32 66,40 64,47 C63,52 60,56 57,58 L58,66 C62,68 66,70 68,74 Z"/>
    ${beard ? '<path d="M39,56 C41,62 47,64 53,62 C51,58 46,57 39,56 Z" fill="#9a6c22"/>' : ''}
  </g>
  ${diadem ? `<g fill="#f4f0e4" stroke="#8a7a5a" stroke-width="0.4">${[0, 1, 2, 3, 4, 5, 6].map(i => `<circle cx="${40 + i * 3.8}" cy="${34 - Math.sin(i / 6 * Math.PI) * 4.4}" r="1.5"/>`).join('')}</g><path d="M62,33 q5,0 6,5" stroke="#f4f0e4" stroke-width="1" fill="none"/>` : ''}
  ${diadem ? '' : `<g fill="#3e7a2a" stroke="#2a5a1a" stroke-width="0.4">${[0, 1, 2, 3, 4, 5].map(i => `<ellipse cx="${41 + i * 4}" cy="${33 - Math.sin(i / 5 * Math.PI) * 4}" rx="2.6" ry="1.3" transform="rotate(${-30 + i * 12} ${41 + i * 4} ${33 - Math.sin(i / 5 * Math.PI) * 4})"/>`).join('')}</g><path d="M60,32 q6,-2 8,3" stroke="#a8322a" stroke-width="1.2" fill="none"/>`}
  <text font-family="Georgia,serif" font-size="8.2" fill="#6a4410" letter-spacing="0.6"><textPath href="#${id}p" startOffset="2%">${txt}</textPath></text>
</svg>`;
}
