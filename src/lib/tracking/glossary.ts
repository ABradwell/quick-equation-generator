// Plain-English explanations of every term the satellite tracking page uses, written for
// someone with an engineering background but little astronomy. Each tracking entry lists the
// terms it relies on (TrackingEntry.terms), and the page shows them on the card and again in
// a full glossary at the bottom.

export interface Term {
  /** The term as it appears on the page. */
  term: string;
  /** Other names or symbols for it. */
  aka?: string;
  /** One to three plain sentences. No undefined jargon. */
  plain: string;
}

export interface TermGroup {
  title: string;
  terms: TermId[];
}

export const GLOSSARY = {
  // --------------------------------------------------------------- orbit shape
  orbit: {
    term: 'Orbit',
    plain:
      'The path a satellite follows around Earth. It is always falling toward Earth but moving sideways fast enough to keep missing it.',
  },
  ellipse: {
    term: 'Ellipse',
    plain:
      'A stretched circle. Every closed orbit is an ellipse; a circular orbit is just an ellipse that is not stretched at all.',
  },
  focus: {
    term: 'Focus',
    aka: 'foci',
    plain:
      'An ellipse has two special points inside it called foci. Earth’s centre sits at one of them, not at the middle of the ellipse. The other focus is empty.',
  },
  'semi-major-axis': {
    term: 'Semi-major axis',
    aka: 'a',
    plain:
      'Half the longest width of the ellipse: the orbit’s average distance from Earth’s centre. It alone sets how long one lap takes.',
  },
  eccentricity: {
    term: 'Eccentricity',
    aka: 'e, ecc',
    plain:
      'How stretched the orbit is. 0 is a perfect circle, 0.5 is a noticeably long oval, and anything 1 or more is not a closed orbit at all. Most LEO satellites are below 0.01.',
  },
  perigee: {
    term: 'Perigee',
    plain: 'The point of the orbit closest to Earth. The satellite moves fastest here.',
  },
  apogee: {
    term: 'Apogee',
    plain: 'The point of the orbit farthest from Earth. The satellite moves slowest here.',
  },
  altitude: {
    term: 'Altitude',
    aka: 'h',
    plain:
      'Height above Earth’s surface. Orbital equations usually use radius from Earth’s centre instead, so altitude = radius − Earth’s radius (about 6,378 km).',
  },
  period: {
    term: 'Orbital period',
    aka: 'T',
    plain: 'Time for one full lap. About 90 minutes in low orbit, 24 hours for geostationary.',
  },
  'mean-motion': {
    term: 'Mean motion',
    aka: 'n',
    plain:
      'How fast the satellite goes round on average, as laps per day (in a TLE) or as an angle per second (in the equations). The same number as 1 ÷ period, in different units.',
  },
  mu: {
    term: 'Gravitational parameter',
    aka: 'μ, GM',
    plain:
      'Earth’s mass times the gravitational constant, a single number (3.986 × 10¹⁴ m³/s²) that captures how strongly Earth pulls. Known far more precisely than either factor alone.',
  },
  leo: {
    term: 'LEO, MEO, GEO',
    plain:
      'Low, medium and geostationary Earth orbit. LEO is below about 2,000 km (ISS, Starlink, imaging satellites). MEO is in between (GPS at 20,200 km). GEO is 35,786 km up, where a satellite circles once a day and appears fixed in the sky.',
  },
  molniya: {
    term: 'Molniya orbit',
    plain:
      'A very stretched 12-hour orbit used to cover high latitudes. The satellite spends most of its time slowly drifting near apogee over one hemisphere.',
  },

  // -------------------------------------------------------- elements and data
  tle: {
    term: 'TLE',
    aka: 'two-line element set',
    plain:
      'A compact, fixed-width text format (two 69-character lines) that publishes a satellite’s orbit. The standard since the 1960s, now being replaced by OMM.',
  },
  omm: {
    term: 'OMM',
    aka: 'Orbit Mean-Elements Message',
    plain:
      'The modern replacement for TLEs (XML, JSON or CSV), with the same orbit information but room for longer catalog numbers. Catalog numbers passed 99,999 in July 2026, which TLEs cannot hold.',
  },
  'catalog-number': {
    term: 'Catalog number',
    aka: 'NORAD ID',
    plain: 'The unique number Space Force gives every tracked object. The ISS is 25544.',
  },
  epoch: {
    term: 'Epoch',
    plain:
      'The exact moment an element set describes. To find the satellite at any other time you must move it forward (or back) from the epoch.',
  },
  'mean-elements': {
    term: 'Mean elements',
    plain:
      'Orbit numbers averaged to smooth out small wobbles. TLEs and OMMs publish these, and they are only accurate when fed to the propagator they were made for (SGP4).',
  },
  'orbital-elements': {
    term: 'Orbital elements',
    aka: 'Keplerian elements',
    plain:
      'Six numbers that pin down an orbit: size (a), shape (e), tilt (i), which way the tilt faces (Ω), where the oval’s long end points (ω), and where the satellite is along it (an anomaly).',
  },
  propagation: {
    term: 'Propagation',
    plain:
      'Predicting where the satellite will be at a later time from where it was at the epoch. A propagator is the program that does it.',
  },
  sgp4: {
    term: 'SGP4',
    plain:
      'The standard propagator for TLE and OMM data. It starts from Kepler’s two-body motion and adds Earth’s bulge, air drag and other effects. Free, well-tested code exists in every language.',
  },
  perturbation: {
    term: 'Perturbation',
    plain:
      'Any force besides simple gravity from a perfectly round Earth: the equatorial bulge, air drag, the Sun and Moon. They slowly change the orbit.',
  },

  // --------------------------------------------------------------- anomalies
  anomaly: {
    term: 'Anomaly',
    plain:
      'Astronomers’ old word for an angle that says where the satellite is along its orbit, measured from perigee. There are three kinds, below.',
  },
  'mean-anomaly': {
    term: 'Mean anomaly',
    aka: 'M',
    plain:
      'Where the satellite would be if it moved at a perfectly steady speed. Not a real position, but it grows evenly with time, which makes it the easy one to step forward.',
  },
  'eccentric-anomaly': {
    term: 'Eccentric anomaly',
    aka: 'E',
    plain:
      'A helper angle measured from the centre of the ellipse to a point on a circle drawn around it. It links the steady mean anomaly to the real position.',
  },
  'true-anomaly': {
    term: 'True anomaly',
    aka: 'ν (nu)',
    plain: 'The satellite’s real angle from perigee, as seen from Earth’s centre.',
  },
  'kepler-equation': {
    term: 'Kepler’s equation',
    aka: 'M = E − e sin E',
    plain:
      'Connects time (mean anomaly) to position (eccentric anomaly). Easy to evaluate one way, but finding E from M needs repeated guessing (Newton’s method) or a series.',
  },
  'auxiliary-circle': {
    term: 'Auxiliary circle',
    plain:
      'A circle drawn around the ellipse, touching it at both ends. Used only to define the eccentric anomaly.',
  },
  radian: {
    term: 'Radian',
    aka: 'rad',
    plain:
      'The angle unit the equations use. A full turn is 2π ≈ 6.283 rad, so 1 rad ≈ 57.3°. To enter degrees, type for example 51.64*pi/180.',
  },

  // ------------------------------------------------------------- orientation
  'orbit-plane': {
    term: 'Orbital plane',
    plain:
      'The flat sheet the orbit lies in. It passes through Earth’s centre and stays fixed in space (apart from slow drift) while Earth turns underneath.',
  },
  inclination: {
    term: 'Inclination',
    aka: 'i',
    plain:
      'The tilt of the orbit relative to the equator. 0° circles the equator, 90° passes over both poles, and above 90° the satellite travels westward (retrograde). The ISS is at 51.64°.',
  },
  'ascending-node': {
    term: 'Ascending node',
    plain: 'The point where the satellite crosses the equator heading north.',
  },
  raan: {
    term: 'Right ascension of the ascending node',
    aka: 'RAAN, Ω',
    plain:
      'Which direction in space the ascending node faces, measured eastward from the vernal equinox. Together with inclination it fixes the orbital plane.',
  },
  'argument-of-perigee': {
    term: 'Argument of perigee',
    aka: 'ω',
    plain: 'The angle from the ascending node to perigee, measured within the orbital plane.',
  },
  'argument-of-latitude': {
    term: 'Argument of latitude',
    aka: 'u = ω + ν',
    plain:
      'How far round the orbit the satellite is from the ascending node. Handy for near-circular orbits where perigee is poorly defined.',
  },

  // ----------------------------------------------------------- perturbations
  j2: {
    term: 'J₂',
    plain:
      'A number (0.00108) describing how much Earth bulges at the equator. Earth is about 21 km wider than it is tall, and the extra mass at the equator tugs on orbits.',
  },
  'nodal-regression': {
    term: 'Nodal regression',
    plain:
      'The slow swing of the orbital plane around Earth’s axis caused by J₂, like a tilted spinning top wobbling. For the ISS it is about 5° a day westward.',
  },
  'apsidal-precession': {
    term: 'Apsidal precession',
    plain:
      'The slow rotation of the ellipse within its own plane, so perigee shifts position. Also caused by J₂.',
  },
  'sun-synchronous': {
    term: 'Sun-synchronous orbit',
    plain:
      'An orbit tilted just past polar (about 98°) so J₂ swings its plane once a year, keeping pace with the Sun. The satellite passes over each place at the same local time every day, which imaging satellites want for consistent lighting.',
  },
  'critical-inclination': {
    term: 'Critical inclination',
    plain:
      '63.4° (or 116.6°), where apsidal precession cancels out and perigee stays put. Used by Molniya orbits.',
  },

  // ------------------------------------------------------------------ frames
  frame: {
    term: 'Reference frame',
    plain:
      'A choice of origin and x, y, z directions for writing down positions. Tracking constantly converts between frames that spin with Earth and frames that don’t.',
  },
  'inertial-frame': {
    term: 'Inertial frame',
    aka: 'ECI',
    plain:
      'Earth-centred axes that point at fixed directions among the stars and do not turn with Earth. Orbits are simple here.',
  },
  teme: {
    term: 'TEME',
    plain:
      'The particular inertial-style frame SGP4 outputs (True Equator, Mean Equinox). You rotate it by sidereal time to get Earth-fixed coordinates.',
  },
  ecef: {
    term: 'ECEF',
    aka: 'Earth-centred, Earth-fixed',
    plain:
      'Axes glued to the rotating Earth: x through the equator at Greenwich, z through the North Pole. Ground stations do not move in this frame.',
  },
  'vernal-equinox': {
    term: 'Vernal equinox',
    aka: '♈',
    plain:
      'A fixed direction in space (where the Sun crosses the equator in March) used as the zero for angles in inertial frames, the way Greenwich is the zero for longitude.',
  },
  'sidereal-time': {
    term: 'Sidereal time',
    plain:
      'Time measured by Earth’s rotation relative to the stars rather than the Sun. A sidereal day is 23 h 56 m 4 s, about 4 minutes shorter than a solar day.',
  },
  gmst: {
    term: 'GMST',
    aka: 'Greenwich mean sidereal time, θg',
    plain:
      'The angle Earth has turned: how far the Greenwich meridian is from the vernal equinox right now. It converts inertial positions to Earth-fixed ones.',
  },
  'julian-date': {
    term: 'Julian date and J2000',
    plain:
      'A continuous count of days used in astronomy so date maths needs no calendars. J2000 is noon on 1 January 2000 (JD 2451545.0); many formulas count days from it.',
  },
  ut1: {
    term: 'UT1',
    plain:
      'Time kept by Earth’s actual rotation. It differs from the clock time (UTC) by under a second; precise tracking applies the published difference.',
  },
  'right-ascension': {
    term: 'Right ascension',
    plain: 'Longitude on the sky: an angle eastward from the vernal equinox in the inertial frame.',
  },

  // --------------------------------------------------------- Earth and ground
  'ground-track': {
    term: 'Ground track',
    plain:
      'The line traced on a map by the point directly under the satellite. It looks like a wave because the orbit is tilted, and each lap shifts west because Earth turns.',
  },
  'sub-satellite-point': {
    term: 'Sub-satellite point',
    plain: 'The spot on Earth directly below the satellite.',
  },
  'lat-lon': {
    term: 'Latitude and longitude',
    aka: 'φ, λ',
    plain:
      'Position on Earth: latitude is degrees north or south of the equator, longitude is degrees east or west of Greenwich.',
  },
  'geodetic-latitude': {
    term: 'Geodetic latitude',
    plain:
      'Latitude as GPS and maps use it: the angle of the local “straight up” to the equator. Because Earth is squashed, “up” does not point exactly away from Earth’s centre.',
  },
  wgs84: {
    term: 'WGS 84',
    plain:
      'The standard model of Earth’s shape used by GPS: a squashed sphere 6,378.137 km to the equator and 6,356.752 km to the poles.',
  },
  ellipsoid: {
    term: 'Ellipsoid and flattening',
    plain:
      'A squashed sphere, the best simple fit to Earth’s shape. Flattening is how squashed: about 1 part in 298 for Earth.',
  },
  'prime-vertical': {
    term: 'Prime vertical radius',
    aka: 'N',
    plain:
      'Distance from the surface, straight down along the local vertical, to Earth’s axis. A step in converting latitude and height to x, y, z.',
  },

  // ----------------------------------------------------------- looking up
  topocentric: {
    term: 'Topocentric',
    plain: 'Measured from the ground station instead of Earth’s centre.',
  },
  enu: {
    term: 'East, north, up',
    aka: 'ENU',
    plain:
      'Local axes at the station: one points east, one north, one straight up. The range vector is rotated into these to get pointing angles.',
  },
  'range-vector': {
    term: 'Range vector',
    aka: 'ρ (rho)',
    plain:
      'The arrow from the station to the satellite: satellite position minus station position.',
  },
  azimuth: {
    term: 'Azimuth',
    aka: 'A, Az',
    plain: 'Compass direction to the satellite: 0° north, 90° east, 180° south, 270° west.',
  },
  elevation: {
    term: 'Elevation',
    aka: 'el',
    plain:
      'Angle above the horizon: 0° on the horizon, 90° straight overhead. Negative means it is below the horizon.',
  },
  horizon: {
    term: 'Horizon and zenith',
    plain: 'The horizon is 0° elevation; the zenith is the point straight overhead (90°).',
  },
  'slant-range': {
    term: 'Slant range',
    aka: 'ρ, d',
    plain: 'Straight-line distance from the station to the satellite.',
  },
  'range-rate': {
    term: 'Range rate',
    aka: 'ρ̇, v_r',
    plain:
      'How fast the slant range is changing: negative while the satellite approaches, positive as it moves away.',
  },
  'look-angles': {
    term: 'Look angles',
    plain: 'Azimuth and elevation together: where to point the antenna.',
  },
  'sky-plot': {
    term: 'Sky plot',
    plain:
      'A circular chart of the sky seen from the station: the rim is the horizon, the centre is overhead, north is up. Passes show as curves across it.',
  },
  'elevation-mask': {
    term: 'Elevation mask',
    plain:
      'The lowest elevation a station bothers with, usually 5–10°, because buildings, trees and thick air block lower angles.',
  },

  // --------------------------------------------------------------- visibility
  footprint: {
    term: 'Footprint',
    plain: 'The patch of Earth that can see the satellite above the elevation mask.',
  },
  'central-angle': {
    term: 'Earth central angle',
    aka: 'λc',
    plain:
      'An angle measured at Earth’s centre between two points on the surface. Multiply by Earth’s radius to get the distance along the ground.',
  },
  pass: {
    term: 'Pass',
    plain: 'One visit of the satellite across a station’s sky, from rise to set.',
  },
  'aos-los': {
    term: 'AOS and LOS',
    plain:
      'Acquisition of signal (the satellite rises above the mask) and loss of signal (it sets). The pass runs from AOS to LOS.',
  },

  // ------------------------------------------------------------- corrections
  doppler: {
    term: 'Doppler shift',
    plain:
      'The change in received frequency caused by motion, like a passing siren dropping in pitch. A satellite’s radio sounds high while approaching and low while leaving.',
  },
  'angular-rate': {
    term: 'Angular rate',
    aka: 'ω',
    plain: 'How fast the pointing direction changes, in degrees (or radians) per second.',
  },
  'az-el-mount': {
    term: 'Az-el mount and keyhole',
    plain:
      'An antenna mount with one motor for compass direction and one for tilt. Near straight up, tiny sky movements need huge azimuth swings, a blind spot called the keyhole.',
  },
  refraction: {
    term: 'Atmospheric refraction',
    plain:
      'Bending of light by the air, which is denser near the ground. It makes objects near the horizon look higher than they really are.',
  },
  arcminute: {
    term: 'Arcminute',
    aka: '′',
    plain: 'One sixtieth of a degree. The Moon is about 30 arcminutes wide.',
  },

  // ----------------------------------------------------- reconnaissance page
  reconnaissance: {
    term: 'Reconnaissance satellite',
    aka: 'spy satellite',
    plain:
      'A satellite that gathers intelligence: pictures, radar images, intercepted radio signals or missile launch warnings. In the US the National Reconnaissance Office (NRO) builds and runs them.',
  },
  phenomenology: {
    term: 'Phenomenology',
    plain:
      'Intelligence jargon for the kind of physical signal a sensor collects: visible light, infrared heat, radar echoes or radio emissions. Each needs a different orbit and instrument.',
  },
  imint: {
    term: 'IMINT and SIGINT',
    plain:
      'Imagery intelligence (pictures, from cameras or radar) and signals intelligence (listening to radios, radars and data links).',
  },
  'electro-optical': {
    term: 'Electro-optical (EO) imaging',
    plain:
      'A telescope and digital camera, like a very large photo camera. Needs daylight and clear skies, unlike radar.',
  },
  aperture: {
    term: 'Aperture',
    aka: 'D',
    plain:
      'The diameter of the main mirror or antenna. Bigger apertures collect more light and see finer detail.',
  },
  wavelength: {
    term: 'Wavelength',
    aka: 'λ',
    plain:
      'The length of one wave of light or radio. Visible light is about 0.5 micrometres; radar is centimetres; radio can be metres. Longer waves blur more for the same aperture.',
  },
  'diffraction-limit': {
    term: 'Diffraction limit',
    plain:
      'The sharpest detail any optical system can resolve, set by wave physics: about 1.22 × wavelength ÷ aperture, as an angle. No amount of better electronics gets past it; only a bigger mirror or a closer orbit does.',
  },
  gsd: {
    term: 'Ground sample distance',
    aka: 'GSD, resolution',
    plain:
      'The size of the patch of ground one image pixel covers. “30 cm imagery” means each pixel spans about 30 × 30 cm.',
  },
  'focal-length': {
    term: 'Focal length and pixel pitch',
    aka: 'f, p',
    plain:
      'Focal length is how strongly the telescope magnifies (longer = more zoom). Pixel pitch is the size of one detector pixel. Together with altitude they set the GSD.',
  },
  nadir: {
    term: 'Nadir and off-nadir',
    plain:
      'Nadir is straight down from the satellite. Off-nadir means looking sideways at an angle, which reaches more places but blurs and stretches the image.',
  },
  swath: {
    term: 'Swath',
    plain: 'The width of the strip of ground an imager covers as the satellite flies over.',
  },
  vleo: {
    term: 'Very low Earth orbit',
    aka: 'VLEO',
    plain:
      'Orbits below about 450 km. Closer means sharper images from a smaller telescope, but the thin air there drags the satellite down, so it needs thrust or it falls within months.',
  },
  drag: {
    term: 'Atmospheric drag',
    aka: 'C_D, drag coefficient',
    plain:
      'The faint push of the upper atmosphere against a satellite moving at 7.7 km/s. The drag coefficient (about 2.2 for satellites) describes how “draggy” its shape is.',
  },
  'scale-height': {
    term: 'Density and scale height',
    aka: 'ρ, H',
    plain:
      'Air density (ρ, kg per cubic metre) falls roughly exponentially with height. The scale height H is how far you climb for it to drop by a factor of e (about 2.7).',
  },
  'solar-cycle': {
    term: 'Solar cycle',
    plain:
      'The Sun’s 11-year swing in activity. At solar maximum the upper atmosphere heats and swells, multiplying drag on low satellites several times over.',
  },
  'delta-v': {
    term: 'Delta-v',
    aka: 'Δv',
    plain:
      'The total change in speed a spacecraft’s engines must provide for a manoeuvre. It is the currency of spaceflight: fuel buys delta-v.',
  },
  revisit: {
    term: 'Revisit time',
    plain:
      'How long until a satellite (or constellation) can look at the same place again. Short revisit means you notice change quickly.',
  },
  constellation: {
    term: 'Proliferated constellation',
    plain:
      'Many smaller, cheaper satellites working together instead of a few large ones. More satellites means more frequent looks and no single point of failure. The NRO has launched over 200 for its proliferated architecture since 2024.',
  },
  agility: {
    term: 'Agility',
    plain:
      'How quickly a satellite can swing its camera to point at a new target. Agile satellites look sideways to reach places off their ground track.',
  },
  'repeat-ground-track': {
    term: 'Repeat ground track',
    plain:
      'An orbit whose ground track exactly repeats after a whole number of days, so the same spots are seen from the same angle again and again.',
  },
  sar: {
    term: 'Synthetic aperture radar',
    aka: 'SAR',
    plain:
      'A radar that builds an image from echoes it sends itself, so it works at night and through cloud. By recording echoes along its path it acts like an antenna hundreds of metres long.',
  },
  bandwidth: {
    term: 'Bandwidth',
    aka: 'B',
    plain:
      'The range of frequencies a radar pulse sweeps through. Wider bandwidth means sharper detail in the range direction.',
  },
  'range-resolution': {
    term: 'Range and azimuth resolution',
    plain:
      'A radar image has two directions: range (across the flight path, set by bandwidth) and azimuth (along the flight path, set by how long the target is watched).',
  },
  'sar-modes': {
    term: 'Stripmap and spotlight',
    plain:
      'Stripmap points the radar at a fixed angle and maps a long strip. Spotlight steers the beam to stare at one spot as the satellite passes, trading coverage for sharper detail.',
  },
  'incidence-angle': {
    term: 'Incidence angle',
    plain:
      'The angle between the radar beam and straight up at the ground. Steep (small) angles squash range detail; shallow angles cast long radar shadows.',
  },
  heo: {
    term: 'Highly elliptical orbit',
    aka: 'HEO',
    plain:
      'A very stretched orbit, like Molniya, that lingers high over one region for hours. Used for watching or listening over the far north, which GEO satellites over the equator see poorly.',
  },
  'early-warning': {
    term: 'Missile early warning',
    plain:
      'Infrared satellites, usually in GEO and HEO, that spot the heat of rocket exhausts within seconds of launch.',
  },
  'geo-belt': {
    term: 'GEO belt and longitude slot',
    plain:
      'The ring of satellites 35,786 km above the equator. Each one sits at a fixed longitude (its slot), because it circles exactly once per sidereal day.',
  },
  'geo-drift': {
    term: 'Drift orbit',
    plain:
      'Raising or lowering a GEO satellite slightly makes it circle a little slower or faster than Earth turns, so it drifts west or east along the belt. A cheap way to move between targets.',
  },
  rpo: {
    term: 'Rendezvous and proximity operations',
    aka: 'RPO',
    plain:
      'Flying one satellite close to another on purpose: to inspect, service or refuel it, or potentially to interfere. Both the US and China have done this in GEO.',
  },
  inspector: {
    term: 'Inspector satellite',
    plain:
      'A satellite whose job is to get close to others and watch them, for example the US GSSAP satellites. In March 2026 two GSSAP craft were tracked handing over observation of China’s Shijian-29 pair from about 63 km away.',
  },
  sda: {
    term: 'Space domain awareness',
    aka: 'SDA',
    plain:
      'Knowing what is in orbit, where it is going and what it is doing. Ground radars, telescopes and inspector satellites all contribute.',
  },
} satisfies Record<string, Term>;

export type TermId = keyof typeof GLOSSARY;

/** Glossary sections for the tracking page, in reading order. */
export const GLOSSARY_GROUPS: TermGroup[] = [
  {
    title: 'Orbit shape and size',
    terms: [
      'orbit',
      'ellipse',
      'focus',
      'semi-major-axis',
      'eccentricity',
      'perigee',
      'apogee',
      'altitude',
      'period',
      'mean-motion',
      'mu',
      'leo',
      'molniya',
    ],
  },
  {
    title: 'Orbit data and prediction',
    terms: [
      'tle',
      'omm',
      'catalog-number',
      'epoch',
      'mean-elements',
      'orbital-elements',
      'propagation',
      'sgp4',
      'perturbation',
    ],
  },
  {
    title: 'Where along the orbit',
    terms: [
      'anomaly',
      'mean-anomaly',
      'eccentric-anomaly',
      'true-anomaly',
      'kepler-equation',
      'auxiliary-circle',
      'radian',
    ],
  },
  {
    title: 'Which way the orbit faces',
    terms: [
      'orbit-plane',
      'inclination',
      'ascending-node',
      'raan',
      'argument-of-perigee',
      'argument-of-latitude',
    ],
  },
  {
    title: 'Slow changes to the orbit',
    terms: [
      'j2',
      'nodal-regression',
      'apsidal-precession',
      'sun-synchronous',
      'critical-inclination',
    ],
  },
  {
    title: 'Frames and time',
    terms: [
      'frame',
      'inertial-frame',
      'teme',
      'ecef',
      'vernal-equinox',
      'right-ascension',
      'sidereal-time',
      'gmst',
      'julian-date',
      'ut1',
    ],
  },
  {
    title: 'Earth and the ground station',
    terms: [
      'ground-track',
      'sub-satellite-point',
      'lat-lon',
      'geodetic-latitude',
      'wgs84',
      'ellipsoid',
      'prime-vertical',
    ],
  },
  {
    title: 'Looking up from the station',
    terms: [
      'topocentric',
      'enu',
      'range-vector',
      'azimuth',
      'elevation',
      'horizon',
      'look-angles',
      'slant-range',
      'range-rate',
      'sky-plot',
      'elevation-mask',
    ],
  },
  {
    title: 'Coverage and passes',
    terms: ['footprint', 'central-angle', 'pass', 'aos-los'],
  },
  {
    title: 'Radio, antennas and optics',
    terms: ['doppler', 'angular-rate', 'az-el-mount', 'refraction', 'arcminute'],
  },
];

/** Glossary sections for the reconnaissance page. Shared terms can appear here too. */
export const RECON_GLOSSARY_GROUPS: TermGroup[] = [
  {
    title: 'What spy satellites do',
    terms: ['reconnaissance', 'phenomenology', 'imint', 'electro-optical', 'early-warning', 'sda'],
  },
  {
    title: 'Seeing detail',
    terms: ['aperture', 'wavelength', 'diffraction-limit', 'gsd', 'focal-length', 'nadir', 'swath'],
  },
  {
    title: 'Low orbits and drag',
    terms: ['leo', 'vleo', 'altitude', 'drag', 'scale-height', 'solar-cycle', 'delta-v', 'mu'],
  },
  {
    title: 'Coming back often',
    terms: [
      'revisit',
      'constellation',
      'agility',
      'ground-track',
      'repeat-ground-track',
      'sun-synchronous',
      'inclination',
      'j2',
      'nodal-regression',
      'period',
      'central-angle',
    ],
  },
  {
    title: 'Radar imaging',
    terms: ['sar', 'bandwidth', 'range-resolution', 'sar-modes', 'incidence-angle'],
  },
  {
    title: 'High orbits',
    terms: ['geo-belt', 'heo', 'molniya', 'eccentricity', 'perigee', 'apogee', 'kepler-equation'],
  },
  {
    title: 'Watching other satellites',
    terms: ['geo-drift', 'rpo', 'inspector'],
  },
];
