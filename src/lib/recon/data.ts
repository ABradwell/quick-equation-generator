// Spy satellites and the orbits they use: the physics that decides where reconnaissance
// satellites fly and what they can see, from unclassified sources.
//
// Same rules as the tracking page (src/lib/tracking/data.ts): every entry parses, loads in the
// visual editor, generates code, and reproduces its `expect` from its `example`
// (test/recon.test.ts). SI units and radians throughout.

import type { CardEntry, CardStage, Source } from '../cards/page.ts';

export type ReconDiagramId =
  | 'aperture'
  | 'pixel'
  | 'off-nadir'
  | 'swath'
  | 'drag'
  | 'density'
  | 'decay'
  | 'sun-sync'
  | 'track-shift'
  | 'agility'
  | 'constellation'
  | 'sar-range'
  | 'sar-strip'
  | 'sar-spot'
  | 'sigint-beam'
  | 'molniya'
  | 'geo-drift'
  | 'inspect';

export interface ReconEntry extends CardEntry {
  diagram: ReconDiagramId;
}

export type ReconStage = CardStage<ReconEntry>;

const r = String.raw;
const PI = Math.PI;
const DEG = PI / 180;

const CONSTANTS = {
  mu: { value: 3.986004418e14, about: "Earth's gravitational parameter GM, m³/s²" },
  R_E: { value: 6378137, about: 'Earth equatorial radius, m' },
  J_2: { value: 1.08262668e-3, about: "Earth's oblateness coefficient J₂" },
  c: { value: 299792458, about: 'speed of light, m/s' },
  omega_E: { value: 7.2921159e-5, about: "Earth's rotation rate, rad/s" },
  a_GEO: { value: 42164170, about: 'geostationary orbit radius, m' },
  sid_day: { value: 86164.1, about: 'sidereal day, s' },
  sun_rate: { value: 1.991e-7, about: 'rate the Sun moves around the sky over a year, rad/s' },
};

export const RECON: ReconStage[] = [
  {
    id: 'optical',
    title: 'See fine detail',
    lead: 'Electro-optical satellites are space telescopes pointed down. Wave physics, mirror size and height set the finest detail they can ever see.',
    entries: [
      {
        id: 'diffraction-resolution',
        title: 'Diffraction-limited ground resolution',
        src: r`x(\lambda, h, D) = \frac{1.22 \lambda h}{D}`,
        about: 'Smallest ground detail a telescope of aperture D can separate from height h.',
        use: 'The hard limit behind every spy-satellite resolution claim. To see finer you need a bigger mirror or a lower orbit, which is why the most capable imagers are large and fly low.',
        vars: {
          lambda: 'wavelength of light (m)',
          h: 'distance to the ground (m)',
          D: 'mirror diameter (m)',
        },
        example: { lambda: 5e-7, h: 250000, D: 2.4 },
        expect: 0.0635,
        exampleNote:
          'a 2.4 m mirror (Hubble-sized, like the two spare NRO telescopes given to NASA in 2012) at 250 km',
        unit: 'm',
        terms: ['diffraction-limit', 'aperture', 'wavelength', 'electro-optical', 'altitude'],
        diagram: 'aperture',
        caption:
          'Light from two close points blurs into overlapping spots. A wider mirror makes smaller spots.',
      },
      {
        id: 'pixel-gsd',
        title: 'Ground sample distance',
        src: r`GSD(p, h, f) = \frac{p h}{f}`,
        about: 'How much ground one detector pixel covers, looking straight down.',
        use: 'The number quoted as “resolution” in imagery. Designers match it to the diffraction limit: smaller pixels than the optics can resolve add data, not detail.',
        vars: { p: 'pixel pitch (m)', h: 'altitude (m)', f: 'focal length (m)' },
        example: { p: 8e-6, h: 617000, f: 16 },
        expect: 0.3085,
        exampleNote: 'illustrative: 8 µm pixels, 16 m focal length at 617 km, about 31 cm',
        unit: 'm',
        terms: ['gsd', 'focal-length', 'nadir'],
        diagram: 'pixel',
        caption: 'Similar triangles: a pixel in the camera maps to a patch on the ground.',
      },
      {
        id: 'off-nadir-gsd',
        title: 'Resolution when looking sideways',
        src: r`GSD_{off}(G_0, \theta) = \frac{G_0}{\cos^2\theta}`,
        about: 'How ground detail coarsens across-track when the satellite looks off to the side.',
        use: 'Satellites tilt to reach targets away from their track, but pay for it: further away and seen at a slant, each pixel stretches. Tasking trades reach against sharpness.',
        vars: { G_0: 'straight-down GSD (m)', theta: 'off-nadir angle (rad)' },
        example: { G_0: 0.31, theta: 30 * DEG },
        expect: 0.41333,
        exampleNote: '31 cm imagery taken 30° off to the side',
        unit: 'm',
        terms: ['nadir', 'gsd', 'agility'],
        diagram: 'off-nadir',
        caption:
          'A slanted view lands further away and hits the ground at an angle, smearing each pixel.',
      },
      {
        id: 'swath-width',
        title: 'Swath width',
        src: r`W(h, \theta_{fov}) = 2h\tan\frac{\theta_{fov}}{2}`,
        about: 'Width of the strip of ground the camera sees at once.',
        use: 'High-resolution cameras see narrow strips, often only 10–15 km wide, so they must be pointed at targets rather than mapping everything.',
        vars: { h: 'altitude (m)', theta_fov: 'field of view (rad)' },
        example: { h: 500000, theta_fov: 1.3 * DEG },
        expect: 11346,
        exampleNote: 'a 1.3° field of view from 500 km',
        unit: 'm',
        terms: ['swath', 'nadir'],
        diagram: 'swath',
        caption: 'The field of view fans out from the satellite to a strip on the ground.',
      },
    ],
  },
  {
    id: 'vleo',
    title: 'Get closer: very low orbits',
    lead: 'Halving the altitude halves the resolution limit for the same telescope. The catch is air: below about 450 km drag pulls satellites down within months unless they keep thrusting.',
    entries: [
      {
        id: 'drag-acceleration',
        title: 'Drag deceleration',
        src: r`a_d(\rho, v, C_D, A, m) = \frac{\rho v^2 C_D A}{2m}`,
        about: 'How hard the thin upper air slows a satellite.',
        use: 'Tiny but relentless. It sets how much propellant or thrust a VLEO satellite needs, and why VLEO craft are built slim, like Albedo’s Clarity-1, which measured its drag 12% below target in 2025.',
        vars: {
          rho: 'air density (kg/m³)',
          v: 'orbital speed (m/s)',
          C_D: 'drag coefficient',
          A: 'frontal area (m²)',
          m: 'mass (kg)',
        },
        example: { rho: 1e-11, v: 7730, C_D: 2.2, A: 1, m: 500 },
        expect: 1.3146e-6,
        exampleNote: 'a 500 kg satellite near 300 km, mid solar cycle (illustrative density)',
        unit: 'm/s²',
        terms: ['vleo', 'drag', 'scale-height'],
        diagram: 'drag',
        caption:
          'Every second the satellite sweeps through a column of air and loses a little speed.',
      },
      {
        id: 'density-scale-height',
        title: 'Air density with height',
        src: r`\rho(\rho_0, h, h_0, H) = \rho_0 e^{-\frac{h - h_0}{H}}`,
        about: 'Exponential model of how quickly the air thins with altitude.',
        use: 'Explains why each step down is costly: at these heights every ~50 km lower roughly triples the drag. The solar cycle then swings the whole curve up and down.',
        vars: {
          rho_0: 'density at the reference height (kg/m³)',
          h: 'altitude (m)',
          h_0: 'reference altitude (m)',
          H: 'scale height (m)',
        },
        example: { rho_0: 1e-11, h: 250000, h_0: 300000, H: 50000 },
        expect: 2.71828e-11,
        exampleNote: '50 km below the reference: e ≈ 2.7 times denser',
        unit: 'kg/m³',
        terms: ['scale-height', 'solar-cycle', 'altitude'],
        diagram: 'density',
        caption:
          'Density climbs steeply as you go down. The shaded band is the swing over the solar cycle.',
      },
      {
        id: 'orbit-decay',
        title: 'Orbit decay rate',
        src: r`a_{rate}(\rho, C_D, A, m, a) = -\frac{\rho C_D A\sqrt{3.986004418 \cdot 10^{14} a}}{m}`,
        about: 'How fast drag shrinks a circular orbit.',
        use: 'Without thrust a VLEO satellite sinks faster and faster as it meets denser air. Operators budget propulsion to cancel it; Albedo projects five years at 275 km with its design.',
        vars: {
          rho: 'air density (kg/m³)',
          C_D: 'drag coefficient',
          A: 'frontal area (m²)',
          m: 'mass (kg)',
          a: 'orbit radius (m)',
        },
        constants: { mu: CONSTANTS.mu },
        example: { rho: 1e-11, C_D: 2.2, A: 1, m: 500, a: 6678137 },
        expect: -2.2701e-3,
        exampleNote: 'the same satellite at 300 km: about 200 m lower each day',
        unit: 'm/s',
        terms: ['drag', 'vleo', 'mu'],
        diagram: 'decay',
        caption:
          'Each lap is a little lower than the last, and the spiral tightens as the air thickens.',
      },
      {
        id: 'drag-delta-v',
        title: 'Yearly delta-v to hold altitude',
        src: r`\Delta_v(a_d, t) = a_d t`,
        about: 'Speed the engines must add back to cancel drag over a period.',
        use: 'Turns drag into a propellant bill. A few tens of m/s a year is affordable with electric thrusters, which is what makes long-lived VLEO missions practical.',
        vars: { a_d: 'drag deceleration (m/s²)', t: 'time (s)' },
        example: { a_d: 1.3146e-6, t: 3.15576e7 },
        expect: 41.485,
        exampleNote: 'one year at the drag above',
        unit: 'm/s',
        terms: ['delta-v', 'drag'],
        diagram: 'drag',
        caption: 'Thrust forward exactly as hard as the air pushes back, and the orbit holds.',
      },
    ],
  },
  {
    id: 'revisit',
    title: 'Come back often',
    lead: 'One satellite passes over a given place only a couple of times a day. Orbit choice, pointing and numbers decide how often you can look again.',
    entries: [
      {
        id: 'sun-sync-inclination',
        title: 'Sun-synchronous inclination',
        src: r`i(a) = \arccos\left(-\frac{1.991 \cdot 10^{-7}}{1.5\sqrt{\frac{3.986004418 \cdot 10^{14}}{a^3}} \cdot 1.08262668 \cdot 10^{-3}\left(\frac{6378137}{a}\right)^2}\right)`,
        about:
          'The tilt that makes Earth’s bulge turn the orbit once a year, in step with the Sun.',
        use: 'Most imaging satellites fly sun-synchronous so every pass over a place happens at the same local time, with the same shadows. That makes changes between images easy to spot.',
        vars: { a: 'orbit radius (m)' },
        constants: {
          sun_rate: CONSTANTS.sun_rate,
          mu: CONSTANTS.mu,
          J_2: CONSTANTS.J_2,
          R_E: CONSTANTS.R_E,
        },
        example: { a: 6878137 },
        expect: 97.4016 * DEG,
        exampleNote: '500 km altitude: 97.4°',
        unit: 'rad',
        terms: ['sun-synchronous', 'inclination', 'j2', 'nodal-regression'],
        diagram: 'sun-sync',
        caption: 'Through the year the orbit plane turns to keep the same angle to the Sun.',
      },
      {
        id: 'track-shift',
        title: 'Ground track shift per orbit',
        src: r`\Delta_{lon}(T) = \frac{2\pi T}{86164.1}`,
        about: 'How far west the ground track moves each lap, as Earth turns beneath.',
        use: 'Sets the gaps between neighbouring passes. Choosing T so the track repeats after a whole number of days gives a repeat ground track, revisiting the same spots from the same angle.',
        vars: { T: 'orbital period (s)' },
        constants: { sid_day: CONSTANTS.sid_day },
        example: { T: 5677 },
        expect: 0.41397,
        exampleNote: '500 km orbit: about 23.7° per lap, 2,600 km at the equator',
        unit: 'rad',
        terms: ['ground-track', 'repeat-ground-track', 'period'],
        diagram: 'track-shift',
        caption: 'Each lap crosses the equator further west by the angle Earth turned meanwhile.',
      },
      {
        id: 'off-nadir-reach',
        title: 'Reach from looking sideways',
        src: r`d(h, \theta) = 6378137\left(\arcsin\left(\frac{6378137 + h}{6378137}\sin\theta\right) - \theta\right)`,
        about: 'Ground distance from the track to the point seen at off-nadir angle θ.',
        use: 'Agile satellites tilt to reach targets hundreds of kilometres to either side, multiplying how many places they can image on each pass.',
        vars: { h: 'altitude (m)', theta: 'off-nadir angle (rad)' },
        constants: { R_E: CONSTANTS.R_E },
        example: { h: 500000, theta: 30 * DEG },
        expect: 292653,
        exampleNote: 'tilting 30° from 500 km reaches about 290 km sideways',
        unit: 'm',
        terms: ['agility', 'nadir', 'central-angle'],
        diagram: 'agility',
        caption:
          'Tilting the camera sweeps the view across a wide band either side of the ground track.',
      },
      {
        id: 'constellation-revisit',
        title: 'Revisit with a constellation',
        src: r`t_r(t_1, N) = \frac{t_1}{N}`,
        about: 'Rough revisit time when N evenly spread satellites share the work.',
        use: 'The case for proliferated constellations: the NRO reports its 200+ satellite architecture collected over 400,000 times in 2025, cutting revisit times compared with a few large satellites.',
        vars: { t_1: 'revisit time with one satellite (s)', N: 'number of satellites' },
        example: { t_1: 43200, N: 24 },
        expect: 1800,
        exampleNote: 'twice a day with one satellite, every 30 minutes with 24',
        unit: 's',
        terms: ['revisit', 'constellation'],
        diagram: 'constellation',
        caption: 'More satellites in more planes means someone is always coming over the horizon.',
      },
    ],
  },
  {
    id: 'radar',
    title: 'See at night and through cloud',
    lead: 'Synthetic aperture radar lights the ground with its own microwaves, so cloud and darkness don’t matter. Its resolution comes from signal processing, not a big lens.',
    entries: [
      {
        id: 'sar-range-resolution',
        title: 'Radar range resolution',
        src: r`\delta_r(B) = \frac{299792458}{2B}`,
        about: 'Detail across the flight path, set by how wide a frequency sweep the pulse uses.',
        use: 'Commercial SAR now reaches tens of centimetres: ICEYE’s Gen5 (announced November 2026) offers 11 cm to governments, and Umbra plans 5 cm with Freetail in 2028. Bandwidth, limited by radio-spectrum rules, is the key.',
        vars: { B: 'pulse bandwidth (Hz)' },
        constants: { c: CONSTANTS.c },
        example: { B: 1.2e9 },
        expect: 0.12491,
        exampleNote: '1.2 GHz of bandwidth: 12.5 cm slant-range resolution',
        unit: 'm',
        terms: ['sar', 'bandwidth', 'range-resolution'],
        diagram: 'sar-range',
        caption:
          'Two targets separate when their echoes arrive further apart than the compressed pulse is long.',
      },
      {
        id: 'sar-ground-range',
        title: 'Ground range resolution',
        src: r`\delta_g(\delta_r, \theta_i) = \frac{\delta_r}{\sin\theta_i}`,
        about: 'Slant-range resolution projected onto the ground.',
        use: 'Radar measures distance along the beam, so looking more steeply down stretches range detail on the ground. SAR satellites look sideways for this reason.',
        vars: { delta_r: 'slant-range resolution (m)', theta_i: 'incidence angle (rad)' },
        example: { delta_r: 0.125, theta_i: 35 * DEG },
        expect: 0.21793,
        exampleNote: '12.5 cm slant range at 35° incidence',
        unit: 'm',
        terms: ['incidence-angle', 'range-resolution'],
        diagram: 'sar-range',
        caption: 'A slant distance spreads over a longer stretch of ground when the beam is steep.',
      },
      {
        id: 'sar-stripmap',
        title: 'Stripmap azimuth resolution',
        src: r`\delta_{strip}(L) = \frac{L}{2}`,
        about: 'Detail along the flight path for a radar mapping a continuous strip.',
        use: 'A surprising result: a smaller antenna gives finer detail, because its wider beam watches each point for longer. It is also independent of distance.',
        vars: { L: 'antenna length (m)' },
        example: { L: 3.2 },
        expect: 1.6,
        exampleNote: 'a 3.2 m antenna',
        unit: 'm',
        terms: ['sar-modes', 'range-resolution', 'sar'],
        diagram: 'sar-strip',
        caption:
          'Each point stays in the beam for a stretch of flight. Those echoes combine into one long virtual antenna.',
      },
      {
        id: 'sar-spotlight',
        title: 'Spotlight azimuth resolution',
        src: r`\delta_{spot}(\lambda, \Delta_{\theta}) = \frac{\lambda}{2\Delta_{\theta}}`,
        about: 'Detail along track when the beam is steered to stare at one spot.',
        use: 'Watching a target over a wider arc of angles sharpens the image. This is how small radar satellites reach sub-30 cm detail.',
        vars: { lambda: 'radar wavelength (m)', Delta_theta: 'angle swept while watching (rad)' },
        example: { lambda: 0.031, Delta_theta: 0.1 },
        expect: 0.155,
        exampleNote: 'X-band (3.1 cm) watched over 5.7°',
        unit: 'm',
        terms: ['sar-modes', 'wavelength'],
        diagram: 'sar-spot',
        caption:
          'The beam stays locked on one spot while the satellite flies past, sweeping an angle Δθ.',
      },
    ],
  },
  {
    id: 'high',
    title: 'Listen and warn from high orbits',
    lead: 'Signals intelligence and missile warning don’t need fine pictures. They need to watch huge areas for a long time, so they fly far higher: GEO and long, looping HEO orbits.',
    entries: [
      {
        id: 'sigint-footprint',
        title: 'Antenna beam footprint',
        src: r`F(\lambda, h, D) = \frac{1.22 \lambda h}{D}`,
        about: 'Size of the ground spot a dish antenna can single out from height h.',
        use: 'The same diffraction law as for telescopes, but radio waves are a million times longer. To pick out one region from GEO, listening satellites unfurl reportedly enormous mesh antennas.',
        vars: {
          lambda: 'radio wavelength (m)',
          h: 'distance to the ground (m)',
          D: 'antenna diameter (m)',
        },
        example: { lambda: 0.3, h: 35786000, D: 100 },
        expect: 130977,
        exampleNote: 'a 1 GHz signal heard by a 100 m dish from GEO: a spot about 130 km across',
        unit: 'm',
        terms: ['imint', 'wavelength', 'aperture', 'geo-belt'],
        diagram: 'sigint-beam',
        caption:
          'From GEO even a huge dish hears a spot over 100 km wide. Smaller dishes hear whole countries.',
      },
      {
        id: 'molniya-speed-ratio',
        title: 'Apogee to perigee speed ratio',
        src: r`k(ecc) = \frac{1 - ecc}{1 + ecc}`,
        about: 'How much slower a satellite moves at its highest point than at its lowest.',
        use: 'The reason HEO works: a Molniya-type satellite crawls at apogee over the far north, where GEO satellites sit too low on the horizon to see well.',
        vars: { ecc: 'eccentricity' },
        example: { ecc: 0.72 },
        expect: 0.16279,
        exampleNote: 'a Molniya orbit: about six times slower at apogee',
        unit: '',
        terms: ['heo', 'molniya', 'apogee', 'perigee', 'eccentricity'],
        diagram: 'molniya',
        caption: 'Dots are equal time steps. They bunch up at apogee, where the satellite lingers.',
      },
      {
        id: 'molniya-dwell',
        title: 'Time spent in the far half',
        src: r`f(ecc) = \frac{1}{2} + \frac{ecc}{\pi}`,
        about: 'Fraction of each orbit spent on the apogee side of the ellipse.',
        use: 'Follows from Kepler’s equation. With e = 0.72 a satellite spends nearly three quarters of each 12-hour lap high over one hemisphere, so two or three satellites give continuous coverage.',
        vars: { ecc: 'eccentricity' },
        example: { ecc: 0.72 },
        expect: 0.72918,
        exampleNote: 'Molniya: 73% of the time in the far half',
        unit: '',
        terms: ['heo', 'kepler-equation', 'early-warning'],
        diagram: 'molniya',
        caption: 'Most of the time passes on the far side of the ellipse.',
      },
    ],
  },
  {
    id: 'inspect',
    title: 'Watch other satellites',
    lead: 'The newest kind of spying happens in orbit itself. Inspector satellites drift along the GEO belt to look at other countries’ satellites up close.',
    entries: [
      {
        id: 'geo-drift-rate',
        title: 'GEO drift rate',
        src: r`\lambda_{rate}(\Delta_a) = -1.5 \cdot 7.2921159 \cdot 10^{-5}\frac{\Delta_a}{42164170}`,
        about: 'How fast a satellite slightly above or below GEO drifts along the belt.',
        use: 'Inspectors park a little above or below the belt to drift slowly toward a target, then stop. About 0.0128° per day for every kilometre of offset.',
        vars: { Delta_a: 'height above the GEO radius (m)' },
        constants: { omega_E: CONSTANTS.omega_E, a_GEO: CONSTANTS.a_GEO },
        example: { Delta_a: 100000 },
        expect: (-1.28421 * DEG) / 86400,
        exampleNote: '100 km above GEO: drifts west about 1.28° a day',
        unit: 'rad/s',
        terms: ['geo-belt', 'geo-drift'],
        diagram: 'geo-drift',
        caption:
          'A slightly higher orbit is slower than Earth’s spin, so the inspector slides west along the belt.',
      },
      {
        id: 'geo-drift-delta-v',
        title: 'Delta-v to start a drift',
        src: r`\Delta_v(\Delta_a) = \frac{7.2921159 \cdot 10^{-5}\Delta_a}{2}`,
        about: 'Speed change for the two small burns that raise a GEO orbit by Δa.',
        use: 'Moving along the belt is cheap: a few m/s to start and the same to stop, so inspectors can visit many targets over a long life.',
        vars: { Delta_a: 'height change (m)' },
        constants: { omega_E: CONSTANTS.omega_E },
        example: { Delta_a: 100000 },
        expect: 3.64606,
        exampleNote: 'raising 100 km: about 3.6 m/s',
        unit: 'm/s',
        terms: ['delta-v', 'geo-drift', 'rpo'],
        diagram: 'geo-drift',
        caption:
          'Two gentle burns lift the orbit; two more drop it back when the target is reached.',
      },
      {
        id: 'inspection-resolution',
        title: 'Inspection resolution at a distance',
        src: r`x(\lambda, d, D) = \frac{1.22 \lambda d}{D}`,
        about: 'Finest detail an inspector’s camera can see on a satellite d metres away.',
        use: 'In March 2026 two US GSSAP satellites were tracked closing to about 63 km of China’s Shijian-29 pair. Even a small telescope sees fine detail at that range.',
        vars: {
          lambda: 'wavelength (m)',
          d: 'distance to the target (m)',
          D: 'camera aperture (m)',
        },
        example: { lambda: 5e-7, d: 63000, D: 0.3 },
        expect: 0.1281,
        exampleNote: 'a 30 cm telescope at 63 km sees about 13 cm',
        unit: 'm',
        terms: ['inspector', 'rpo', 'sda', 'diffraction-limit'],
        diagram: 'inspect',
        caption:
          'Inspectors watch from both sides, east and west, for different lighting and angles.',
      },
    ],
  },
];

export const RECON_ENTRIES: (ReconEntry & { stage: string })[] = RECON.flatMap((s) =>
  s.entries.map((e) => ({ ...e, stage: s.title })),
);

export const RECON_SOURCES: Source[] = [
  {
    title: 'NRO, “Proliferated architecture exceeding expectations” (April 2026)',
    url: 'https://www.nro.gov/news-media-featured-stories/news-media-archive/News-Article/Article/4457615/nros-proliferated-architecture-exceeding-expectations-pddnro-tells-space-sympos/',
    note: 'More than 200 satellites launched; over 400,000 collections in 2025; shorter revisit.',
  },
  {
    title: 'Albedo, “Clarity-1: what worked and where we go next” (January 2026)',
    url: 'https://albedo.com/post/clarity-1-what-worked-and-where-we-go-next',
    note: 'A commercial VLEO imager aiming at 10 cm: drag 12% below target, five-year life projected at 275 km.',
  },
  {
    title: 'Breaking Defense, “Umbra, ICEYE tout higher resolution radar imaging” (November 2026)',
    url: 'https://breakingdefense.com/2026/11/umbra-iceye-tout-higher-resolution-radar-imaging-with-new-satellites/',
    note: 'ICEYE Gen5 at 11 cm for governments; Umbra Freetail at 5 cm from 2028.',
  },
  {
    title: 'ISS Tracker, “GSSAP satellites execute GEO handoff to monitor Shijian-29” (2026)',
    url: 'https://isstracker.pl/en/news/amerykanskie-satelity-gssap-wykonuja-przekaz-geo-aby-monitorowac-chinski-statek-kosmiczny-shijian-29,6zhF8j',
    note: 'Inspectors watching inspectors: two US satellites hand over observation of a Chinese pair at ~63 km.',
  },
  {
    title:
      'Secure World Foundation, “US military and intelligence rendezvous and proximity operations”',
    url: 'https://swfound.org/media/208002/fs24-10_us-military-and-intelligence-rendezvous-and-proximity-operations.pdf',
    note: 'Unclassified history of US inspector missions in GEO.',
  },
];
