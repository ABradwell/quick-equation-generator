// Satellite tracking from the ground: the equations a ground station chains together to go
// from a published orbit (TLE or OMM) to "point the antenna here, tune to this frequency".
//
// Entries follow the same rules as the physics notebook (src/lib/notebook/data.ts): every one
// parses, loads in the visual editor, generates code in every language, and reproduces an
// independently known reference value from its example (see test/tracking.test.ts).
//
// Conventions:
// - SI units and radians, except where the field's own convention is degrees (GMST, Bennett's
//   refraction formula) or revolutions per day (TLE mean motion). Each `vars` entry says which.
// - Earth constants are WGS 84 / EGM-96 values, written as numbers:
//   μ = 3.986004418·10¹⁴ m³/s², a = 6378137 m, e² = 6.69437999014·10⁻³, J₂ = 1.08262668·10⁻³.
// - Eccentricity is `ecc`, because `e` always means Euler's number.

import type { NotebookEntry } from '../notebook/data.ts';
import type { TermId } from './glossary.ts';

/** Which picture explains the entry. Drawn by src/lib/tracking/diagrams.ts. */
export type DiagramId =
  | 'orbit-size'
  | 'apsides'
  | 'mean-anomaly'
  | 'kepler'
  | 'anomalies'
  | 'nodal'
  | 'apsidal'
  | 'gmst'
  | 'ground-track'
  | 'ellipsoid'
  | 'sky'
  | 'slant'
  | 'footprint'
  | 'pass'
  | 'doppler'
  | 'rate'
  | 'refraction';

export interface TrackingEntry extends NotebookEntry {
  /** How a ground station uses this equation. */
  use: string;
  /** Unit of the result, shown next to it. */
  unit: string;
  diagram: DiagramId;
  /** Words a newcomer needs explained, in the order they meet them (see glossary.ts). */
  terms: TermId[];
  /** One line under the diagram saying what to look at. */
  caption: string;
}

export interface TrackingStage {
  id: string;
  title: string;
  /** What this stage turns into what. */
  lead: string;
  entries: TrackingEntry[];
}

const r = String.raw;
const PI = Math.PI;
const DEG = PI / 180;

const CONSTANTS = {
  mu: { value: 3.986004418e14, about: "Earth's gravitational parameter GM, m³/s² (WGS 84)" },
  R_E: { value: 6378137, about: 'Earth equatorial radius, m (WGS 84)' },
  e2: { value: 6.69437999014e-3, about: 'Earth ellipsoid eccentricity squared (WGS 84)' },
  J_2: { value: 1.08262668e-3, about: "Earth's oblateness coefficient J₂ (EGM-96)" },
  c: { value: 299792458, about: 'speed of light in vacuum, m/s' },
  day: { value: 86400, about: 'seconds per day' },
};

export const TRACKING: TrackingStage[] = [
  {
    id: 'elements',
    title: 'Read the orbit',
    lead: 'A TLE or OMM record from CelesTrak or Space-Track gives mean elements. Turn them into the size and shape of the orbit.',
    entries: [
      {
        id: 'tle-semi-major-axis',
        title: 'Semi-major axis from TLE mean motion',
        src: r`a(n) = \sqrt[3]{\frac{3.986004418 \cdot 10^{14}}{\left(\frac{2\pi n}{86400}\right)^2}}`,
        about: 'Orbit size from the revolutions per day printed in a TLE or OMM.',
        use: 'Element sets publish mean motion, not size. This is the first step to any picture of the orbit, and how you tell LEO from MEO from GEO at a glance.',
        vars: { n: 'mean motion (rev/day, TLE line 2)' },
        constants: { mu: CONSTANTS.mu, day: CONSTANTS.day },
        example: { n: 15.5 },
        expect: 6.7958e6,
        exampleNote: 'the ISS, about 15.5 revolutions a day',
        unit: 'm',
        terms: ['tle', 'omm', 'mean-motion', 'semi-major-axis', 'mu', 'period', 'leo'],
        diagram: 'orbit-size',
        caption: 'Faster mean motion means a smaller orbit. The dashed line is a.',
      },
      {
        id: 'perigee-altitude',
        title: 'Perigee altitude',
        src: r`h_p(a, ecc) = a(1 - ecc) - 6378137`,
        about: 'Height of the lowest point of the orbit above the equator.',
        use: 'Sets the closest the satellite gets, so the shortest slant range, the strongest signal and the fastest pass.',
        vars: { a: 'semi-major axis (m)', ecc: 'eccentricity' },
        constants: { R_E: CONSTANTS.R_E },
        example: { a: 6.7958e6, ecc: 0.0005 },
        expect: 4.1427e5,
        exampleNote: 'the ISS',
        unit: 'm',
        terms: ['perigee', 'altitude', 'eccentricity', 'focus', 'semi-major-axis'],
        diagram: 'apsides',
        caption: 'Perigee is the point of the ellipse closest to Earth’s centre (the focus).',
      },
      {
        id: 'apogee-altitude',
        title: 'Apogee altitude',
        src: r`h_a(a, ecc) = a(1 + ecc) - 6378137`,
        about: 'Height of the highest point of the orbit above the equator.',
        use: 'Sets the longest range, so the weakest link. For a Molniya orbit this is where the satellite hangs over the station for hours.',
        vars: { a: 'semi-major axis (m)', ecc: 'eccentricity' },
        constants: { R_E: CONSTANTS.R_E },
        example: { a: 2.6554e7, ecc: 0.72 },
        expect: 3.9295e7,
        exampleNote: 'a Molniya orbit, 12-hour period',
        unit: 'm',
        terms: ['apogee', 'molniya', 'eccentricity', 'ellipse', 'focus'],
        diagram: 'apsides',
        caption: 'Apogee is the far end of the ellipse, on the other side of the empty focus.',
      },
    ],
  },
  {
    id: 'propagate',
    title: 'Move it to the time you want',
    lead: 'Elements describe one instant, the epoch. Step the satellite along its orbit to the moment you want to look, and let J₂ turn the orbit itself.',
    entries: [
      {
        id: 'mean-anomaly',
        title: 'Mean anomaly at a time',
        src: r`M(M_0, n, t) = \operatorname{mod}(M_0 + n t, 2\pi)`,
        about: 'An angle that grows at a constant rate around the orbit.',
        use: 'The only orbital angle that moves uniformly in time, so propagation starts here. SGP4 does the same, with drag and J₂ corrections added to n.',
        vars: {
          M_0: 'mean anomaly at epoch (rad, TLE line 2)',
          n: 'mean motion (rad/s)',
          t: 'time since epoch (s)',
        },
        example: { M_0: 0, n: 1.1272e-3, t: 1393.5 },
        expect: PI / 2,
        exampleNote: 'a quarter of an ISS orbit later',
        unit: 'rad',
        terms: ['epoch', 'propagation', 'anomaly', 'mean-anomaly', 'mean-motion', 'radian', 'sgp4'],
        diagram: 'mean-anomaly',
        caption: 'M sweeps a circle at constant speed, like a clock hand.',
      },
      {
        id: 'kepler-equation',
        title: "Kepler's equation (series solution)",
        src: r`E(M, ecc) = M + ecc \sin M + \frac{ecc^2}{2}\sin(2M) + \frac{ecc^3}{8}\left(3\sin(3M) - \sin M\right)`,
        about: 'Eccentric anomaly E from mean anomaly M, solving M = E − e sin E.',
        use: 'Converts uniform time into position on the ellipse. Flight code solves M = E − e sin E with Newton iteration; this third-order series is accurate to about e⁴, plenty for near-circular LEO.',
        vars: { M: 'mean anomaly (rad)', ecc: 'eccentricity' },
        example: { M: 1, ecc: 0.1 },
        expect: 1.088597752,
        tol: 1e-4,
        exampleNote: 'Newton solution 1.0886 rad',
        unit: 'rad',
        terms: [
          'kepler-equation',
          'mean-anomaly',
          'eccentric-anomaly',
          'auxiliary-circle',
          'eccentricity',
        ],
        diagram: 'kepler',
        caption:
          'E is measured at the centre of the circle that wraps the ellipse. Drop the satellite straight up onto the circle to find it.',
      },
      {
        id: 'true-anomaly',
        title: 'True anomaly from eccentric anomaly',
        src: r`\nu(E, ecc) = 2\operatorname{atan2}\left(\sqrt{1 + ecc}\sin\frac{E}{2}, \sqrt{1 - ecc}\cos\frac{E}{2}\right)`,
        about: 'The real angle from perigee, seen from Earth’s centre.',
        use: 'Puts the satellite at its actual angle in the orbit plane, ready to rotate into 3D.',
        vars: { E: 'eccentric anomaly (rad)', ecc: 'eccentricity' },
        example: { E: 1.088597752, ecc: 0.1 },
        expect: 1.17966,
        exampleNote:
          'continuing the Kepler example; the series ν ≈ M + 2e sin M + 1.25e² sin 2M agrees',
        unit: 'rad',
        terms: ['true-anomaly', 'eccentric-anomaly', 'perigee', 'focus'],
        diagram: 'anomalies',
        caption:
          'ν is measured at Earth (the focus), E at the centre. They agree only at perigee and apogee.',
      },
      {
        id: 'radius-from-E',
        title: 'Orbit radius from eccentric anomaly',
        src: r`r(a, ecc, E) = a(1 - ecc\cos E)`,
        about: 'Distance from Earth’s centre at eccentric anomaly E.',
        use: 'With ν, gives the satellite’s position in the orbit plane: (r cos ν, r sin ν).',
        vars: { a: 'semi-major axis (m)', ecc: 'eccentricity', E: 'eccentric anomaly (rad)' },
        example: { a: 2.6554e7, ecc: 0.72, E: PI },
        expect: 4.5673e7,
        exampleNote: 'Molniya at apogee',
        unit: 'm',
        terms: ['eccentric-anomaly', 'semi-major-axis', 'eccentricity', 'apogee'],
        diagram: 'anomalies',
        caption: 'The radius line runs from Earth to the satellite.',
      },
      {
        id: 'nodal-regression',
        title: 'Nodal regression from J₂',
        src: r`\Omega_{rate}(n, a, ecc, i) = -\frac{3}{2} n \cdot 1.08262668 \cdot 10^{-3}\left(\frac{6378137}{a(1 - ecc^2)}\right)^2\cos i`,
        about: 'How fast Earth’s equatorial bulge swings the orbit plane around the pole.',
        use: 'The biggest perturbation for LEO. Ignore it and a prediction drifts by degrees a day. It is also how sun-synchronous orbits are designed: pick i so the plane turns once a year.',
        vars: {
          n: 'mean motion (rad/s)',
          a: 'semi-major axis (m)',
          ecc: 'eccentricity',
          i: 'inclination (rad)',
        },
        constants: { J_2: CONSTANTS.J_2, R_E: CONSTANTS.R_E },
        example: { n: 1.059183e-3, a: 7.078137e6, ecc: 0, i: 98.19 * DEG },
        expect: (2 * PI) / (365.2422 * 86400),
        tol: 3e-3,
        exampleNote: 'sun-synchronous at 700 km: one turn per year',
        unit: 'rad/s',
        terms: [
          'perturbation',
          'j2',
          'nodal-regression',
          'orbit-plane',
          'ascending-node',
          'inclination',
          'sun-synchronous',
        ],
        diagram: 'nodal',
        caption:
          'Seen from above the pole, the orbit plane slowly turns. Dots mark the ascending node.',
      },
      {
        id: 'perigee-drift',
        title: 'Apsidal precession from J₂',
        src: r`\omega_{rate}(n, a, ecc, i) = \frac{3}{4} n \cdot 1.08262668 \cdot 10^{-3}\left(\frac{6378137}{a(1 - ecc^2)}\right)^2\left(5\cos^2 i - 1\right)`,
        about: 'How fast the perigee rotates within the orbit plane.',
        use: 'Matters for eccentric orbits. At i = 63.4° it vanishes, which is why Molniya orbits use that inclination: apogee stays over the same latitude.',
        vars: {
          n: 'mean motion (rad/s)',
          a: 'semi-major axis (m)',
          ecc: 'eccentricity',
          i: 'inclination (rad)',
        },
        constants: { J_2: CONSTANTS.J_2, R_E: CONSTANTS.R_E },
        example: { n: 1.1272e-3, a: 6.7958e6, ecc: 0.0005, i: 51.64 * DEG },
        expect: 7.46e-7,
        tol: 5e-3,
        exampleNote: 'the ISS: about 3.7° a day',
        unit: 'rad/s',
        terms: [
          'apsidal-precession',
          'argument-of-perigee',
          'j2',
          'critical-inclination',
          'molniya',
        ],
        diagram: 'apsidal',
        caption: 'The ellipse turns in its own plane, carrying perigee with it.',
      },
    ],
  },
  {
    id: 'earth-fixed',
    title: 'Turn the sky into the ground',
    lead: 'The orbit lives in an inertial frame (SGP4 outputs TEME). Earth spins underneath it, so rotate by sidereal time to get Earth-fixed coordinates and a ground track.',
    entries: [
      {
        id: 'gmst',
        title: 'Greenwich mean sidereal time',
        src: r`\theta_g(d) = \operatorname{mod}(280.46061837 + 360.98564736629 d, 360)`,
        about: 'Angle between the vernal equinox and the Greenwich meridian.',
        use: 'The rotation from inertial (TEME/ECI) to Earth-fixed (ECEF). One second of clock error moves a LEO satellite about 0.5 km on the ground, so stations discipline their clocks to GPS.',
        vars: { d: 'days since J2000.0 (JD − 2451545.0), UT1' },
        example: { d: -2689.990278 },
        expect: 152.578787886,
        tol: 1e-5,
        exampleNote: '1992-08-20 12:14 UT1 (Vallado example 3-5)',
        unit: '°',
        terms: [
          'frame',
          'inertial-frame',
          'teme',
          'ecef',
          'vernal-equinox',
          'sidereal-time',
          'gmst',
          'julian-date',
          'ut1',
        ],
        diagram: 'gmst',
        caption: 'The equinox direction ♈ stays fixed in space while Greenwich turns with Earth.',
      },
      {
        id: 'subsat-latitude',
        title: 'Sub-satellite latitude',
        src: r`\phi(i, u) = \arcsin(\sin i \sin u)`,
        about: 'Latitude of the point directly under the satellite.',
        use: 'Traces the ground track. Its peak equals the inclination, which is the furthest north a station can be and still see the satellite overhead.',
        vars: { i: 'inclination (rad)', u: 'argument of latitude ω + ν (rad)' },
        example: { i: 51.64 * DEG, u: PI / 2 },
        expect: 51.64 * DEG,
        exampleNote: 'the ISS at its northernmost point',
        unit: 'rad',
        terms: [
          'ground-track',
          'sub-satellite-point',
          'lat-lon',
          'inclination',
          'argument-of-latitude',
        ],
        diagram: 'ground-track',
        caption:
          'The ground track weaves between ±i. Each orbit lands further west as Earth turns.',
      },
      {
        id: 'subsat-longitude',
        title: 'Sub-satellite longitude',
        src: r`\lambda(i, u, \Omega, \theta_g) = \operatorname{mod}\left(\operatorname{atan2}(\cos i \sin u, \cos u) + \Omega - \theta_g + \pi, 2\pi\right) - \pi`,
        about: 'East longitude of the point directly under the satellite.',
        use: 'Right ascension minus sidereal time. Together with latitude it draws the ground track you see in tracking software.',
        vars: {
          i: 'inclination (rad)',
          u: 'argument of latitude ω + ν (rad)',
          Omega: 'right ascension of ascending node (rad)',
          theta_g: 'Greenwich sidereal time (rad)',
        },
        example: { i: 51.64 * DEG, u: PI / 2, Omega: PI, theta_g: PI / 4 },
        expect: (-3 * PI) / 4,
        exampleNote: '90° past the node, node at RA 180°, GMST 45°: 135° W',
        unit: 'rad',
        terms: [
          'sub-satellite-point',
          'lat-lon',
          'raan',
          'right-ascension',
          'argument-of-latitude',
          'gmst',
        ],
        diagram: 'ground-track',
        caption:
          'Longitude comes from where the orbit points in space minus how far Earth has turned.',
      },
    ],
  },
  {
    id: 'observer',
    title: 'Pin down the ground station',
    lead: 'Station coordinates are geodetic (latitude, longitude, height on the WGS 84 ellipsoid). Convert them to the same Earth-fixed frame as the satellite.',
    entries: [
      {
        id: 'prime-vertical-radius',
        title: 'Prime vertical radius of curvature',
        src: r`N(\phi) = \frac{6378137}{\sqrt{1 - 6.69437999014 \cdot 10^{-3}\sin^2\phi}}`,
        about: 'Distance from the surface to the polar axis along the local vertical.',
        use: 'Earth is flattened by 21 km, so “up” at the station does not point at Earth’s centre. N is the building block for station x, y, z.',
        vars: { phi: 'geodetic latitude (rad)' },
        constants: { R_E: CONSTANTS.R_E, e2: CONSTANTS.e2 },
        example: { phi: PI / 2 },
        expect: 6399593.626,
        tol: 1e-8,
        exampleNote: 'at the pole, a/√(1 − e²)',
        unit: 'm',
        terms: ['wgs84', 'ellipsoid', 'geodetic-latitude', 'prime-vertical'],
        diagram: 'ellipsoid',
        caption: 'The local vertical (normal) misses Earth’s centre. N is its length to the axis.',
      },
      {
        id: 'station-x',
        title: 'Station ECEF x',
        src: r`x(\phi, \lambda, h) = \left(\frac{6378137}{\sqrt{1 - 6.69437999014 \cdot 10^{-3}\sin^2\phi}} + h\right)\cos\phi\cos\lambda`,
        about: 'Earth-fixed x of a point at latitude, longitude and height. y uses sin λ.',
        use: 'Subtract the station’s ECEF position from the satellite’s to get the range vector.',
        vars: { phi: 'geodetic latitude (rad)', lambda: 'longitude (rad)', h: 'height (m)' },
        constants: { R_E: CONSTANTS.R_E, e2: CONSTANTS.e2 },
        example: { phi: 0, lambda: 0, h: 0 },
        expect: 6378137,
        tol: 1e-9,
        exampleNote: 'equator at Greenwich',
        unit: 'm',
        terms: ['ecef', 'geodetic-latitude', 'lat-lon', 'altitude', 'range-vector'],
        diagram: 'ellipsoid',
        caption: 'x and y come from the horizontal reach (N + h) cos φ.',
      },
      {
        id: 'station-z',
        title: 'Station ECEF z',
        src: r`z(\phi, h) = \left(\frac{6378137(1 - 6.69437999014 \cdot 10^{-3})}{\sqrt{1 - 6.69437999014 \cdot 10^{-3}\sin^2\phi}} + h\right)\sin\phi`,
        about: 'Earth-fixed z (towards the north pole) of a point at latitude and height.',
        use: 'Completes the station position. Using a sphere instead would put the station up to 21 km off.',
        vars: { phi: 'geodetic latitude (rad)', h: 'height (m)' },
        constants: { R_E: CONSTANTS.R_E, e2: CONSTANTS.e2 },
        example: { phi: PI / 2, h: 0 },
        expect: 6356752.314,
        tol: 1e-9,
        exampleNote: 'north pole: the polar radius b',
        unit: 'm',
        terms: ['ecef', 'wgs84', 'ellipsoid'],
        diagram: 'ellipsoid',
        caption: 'z is the height of the point above the equatorial plane.',
      },
    ],
  },
  {
    id: 'look',
    title: 'Point the antenna',
    lead: 'Rotate the range vector into the station’s local east, north, up frame and read off azimuth, elevation and range.',
    entries: [
      {
        id: 'azimuth',
        title: 'Azimuth',
        src: r`A(\rho_E, \rho_N) = \operatorname{mod}\left(\operatorname{atan2}(\rho_E, \rho_N), 2\pi\right)`,
        about: 'Compass bearing to the satellite, clockwise from north.',
        use: 'Drives the antenna’s azimuth axis.',
        vars: { rho_E: 'east component of range (m)', rho_N: 'north component of range (m)' },
        example: { rho_E: 1000, rho_N: -1000 },
        expect: (3 * PI) / 4,
        exampleNote: 'south-east, 135°',
        unit: 'rad',
        terms: ['topocentric', 'enu', 'range-vector', 'azimuth', 'look-angles', 'sky-plot'],
        diagram: 'sky',
        caption:
          'Sky plot: north up, horizon at the rim, zenith in the middle. Azimuth is the bearing.',
      },
      {
        id: 'elevation-enu',
        title: 'Elevation',
        src: r`el(\rho_E, \rho_N, \rho_U) = \operatorname{atan2}\left(\rho_U, \sqrt{\rho_E^2 + \rho_N^2}\right)`,
        about: 'Angle of the satellite above the local horizon.',
        use: 'Drives the elevation axis. Below 0 the satellite is under the horizon; most stations wait for 5–10° to clear buildings and trees.',
        vars: {
          rho_E: 'east component of range (m)',
          rho_N: 'north component of range (m)',
          rho_U: 'up component of range (m)',
        },
        example: { rho_E: 1000, rho_N: 0, rho_U: 1000 },
        expect: PI / 4,
        exampleNote: 'halfway up the sky, 45°',
        unit: 'rad',
        terms: ['elevation', 'horizon', 'enu', 'elevation-mask', 'sky-plot'],
        diagram: 'sky',
        caption: 'Elevation is the distance in from the rim of the sky plot.',
      },
      {
        id: 'slant-range',
        title: 'Slant range from elevation',
        src: r`\rho(el, h) = \sqrt{(6378137 + h)^2 - 6378137^2\cos^2 el} - 6378137\sin el`,
        about: 'Straight-line distance to a satellite at altitude h seen at elevation el.',
        use: 'Sets path loss and signal delay. At the horizon a LEO satellite is five times further away than overhead.',
        vars: { el: 'elevation (rad)', h: 'satellite altitude (m)' },
        constants: { R_E: CONSTANTS.R_E },
        example: { el: 0, h: 408000 },
        expect: 2.3175e6,
        exampleNote: 'the ISS on the horizon, about 2,300 km',
        unit: 'm',
        terms: ['slant-range', 'elevation', 'horizon', 'altitude'],
        diagram: 'slant',
        caption:
          'Earth’s centre, the station and the satellite form a triangle. Lower elevation, longer side.',
      },
      {
        id: 'elevation-from-range',
        title: 'Elevation from range and radius',
        src: r`el(r_s, d) = \arcsin\left(\frac{r_s^2 - 6378137^2 - d^2}{2 \cdot 6378137 d}\right)`,
        about: 'Elevation from the satellite’s distance to Earth’s centre and to the station.',
        use: 'The same triangle solved the other way, using the law of cosines. Handy for a quick check when you have ranges, not vectors.',
        vars: { r_s: 'satellite geocentric radius (m)', d: 'slant range (m)' },
        constants: { R_E: CONSTANTS.R_E },
        example: { r_s: 6786137, d: 408000 },
        expect: PI / 2,
        exampleNote: 'directly overhead',
        unit: 'rad',
        terms: ['elevation', 'slant-range', 'horizon'],
        diagram: 'slant',
        caption: 'Law of cosines on the Earth–station–satellite triangle.',
      },
    ],
  },
  {
    id: 'visibility',
    title: 'Know when it’s in view',
    lead: 'Work out how much of Earth a satellite can see and how long a pass lasts, before running a full pass prediction.',
    entries: [
      {
        id: 'coverage-angle',
        title: 'Coverage half-angle',
        src: r`\lambda_c(h, el) = \arccos\left(\frac{6378137}{6378137 + h}\cos el\right) - el`,
        about: 'Earth central angle from the sub-satellite point to the edge of visibility.',
        use: 'Radius of the circle on the ground where the satellite is above the elevation mask. A station inside the circle has a pass.',
        vars: { h: 'satellite altitude (m)', el: 'minimum elevation (rad)' },
        constants: { R_E: CONSTANTS.R_E },
        example: { h: 35786000, el: 0 },
        expect: 81.3 * DEG,
        exampleNote: 'GEO sees out to 81.3° from its sub-point',
        unit: 'rad',
        terms: ['footprint', 'central-angle', 'elevation-mask', 'sub-satellite-point', 'leo'],
        diagram: 'footprint',
        caption: 'The footprint: everywhere inside the circle sees the satellite above the mask.',
      },
      {
        id: 'pass-duration',
        title: 'Longest pass duration',
        src: r`t_{pass}(T, \lambda_c) = \frac{T\lambda_c}{\pi}`,
        about: 'Time in view for a pass straight overhead, ignoring Earth’s rotation.',
        use: 'An upper bound for scheduling: no pass lasts longer. Passes off to the side are shorter.',
        vars: { T: 'orbital period (s)', lambda_c: 'coverage half-angle (rad)' },
        example: { T: 5574, lambda_c: 0.21365 },
        expect: 379.07,
        exampleNote: 'the ISS with a 10° mask (λc = 12.24°): about 6⅓ minutes',
        unit: 's',
        terms: ['pass', 'aos-los', 'central-angle', 'period'],
        diagram: 'pass',
        caption:
          'The satellite crosses the footprint along the widest line, a 2λ slice of its orbit.',
      },
    ],
  },
  {
    id: 'corrections',
    title: 'Tune and refine',
    lead: 'Correct the radio frequency for motion, steer fast enough, and allow for the atmosphere when tracking optically.',
    entries: [
      {
        id: 'doppler',
        title: 'Doppler shift',
        src: r`f_D(f_0, v_r) = -\frac{f_0 v_r}{299792458}`,
        about: 'Frequency offset from the satellite’s range rate.',
        use: 'The receiver retunes continuously through a pass. A UHF LEO signal sweeps about ±10 kHz, more than a narrow channel.',
        vars: {
          f_0: 'transmitted frequency (Hz)',
          v_r: 'range rate, negative when approaching (m/s)',
        },
        constants: { c: CONSTANTS.c },
        example: { f_0: 437.1e6, v_r: -7000 },
        expect: 10206,
        exampleNote: 'UHF CubeSat beacon, coming towards you',
        unit: 'Hz',
        terms: ['doppler', 'range-rate', 'pass'],
        diagram: 'doppler',
        caption:
          'Frequency is high while it approaches, crosses zero at closest approach, then drops.',
      },
      {
        id: 'tracking-rate',
        title: 'Peak angular tracking rate',
        src: r`\omega_{track}(v, \rho_{min}) = \frac{v}{\rho_{min}}`,
        about: 'Fastest the antenna must turn, at closest approach.',
        use: 'Sizes the mount. An overhead LEO pass needs over 1°/s, and near zenith an az-el mount must spin in azimuth even faster (the keyhole).',
        vars: { v: 'satellite speed (m/s)', rho_min: 'slant range at closest approach (m)' },
        example: { v: 7660, rho_min: 408000 },
        expect: 1.076 * DEG,
        exampleNote: 'the ISS straight overhead, about 1.08°/s',
        unit: 'rad/s',
        terms: ['angular-rate', 'az-el-mount', 'slant-range', 'horizon'],
        diagram: 'rate',
        caption: 'The same speed sweeps a bigger angle when the satellite is closer.',
      },
      {
        id: 'refraction',
        title: 'Atmospheric refraction (Bennett)',
        src: r`R(h) = \frac{1}{\tan\left(\frac{\pi}{180}\left(h + \frac{7.31}{h + 4.4}\right)\right)}`,
        about: 'How much the air lifts a satellite’s apparent position, in arcminutes.',
        use: 'Optical and laser tracking point at the apparent position. Near the horizon the shift is over half a degree, the width of the Moon.',
        vars: { h: 'apparent elevation (°)' },
        example: { h: 0 },
        expect: 34.48,
        exampleNote: 'on the horizon, about 34′',
        unit: '′',
        terms: ['refraction', 'elevation', 'arcminute'],
        diagram: 'refraction',
        caption: 'Light bends as it enters denser air, so the satellite looks higher than it is.',
      },
    ],
  },
];

/** Every entry with its stage, in display order. */
export const TRACKING_ENTRIES: (TrackingEntry & { stage: string })[] = TRACKING.flatMap((s) =>
  s.entries.map((e) => ({ ...e, stage: s.title })),
);

/** Literature the page is based on, shown at the bottom. */
export const TRACKING_SOURCES: { title: string; url: string; note: string }[] = [
  {
    title: 'Vallado, Crawford, Hujsak & Kelso, “Revisiting Spacetrack Report #3” (AIAA 2006-6753)',
    url: 'https://celestrak.org/publications/AIAA/2006-6753/',
    note: 'The reference SGP4 propagator and the TEME frame it outputs.',
  },
  {
    title: 'CelesTrak, “A New Way to Obtain GP Data (aka TLEs)”',
    url: 'https://celestrak.org/NORAD/documentation/gp-data-formats.php',
    note: 'Why TLEs are giving way to CCSDS OMM: 5-digit catalog numbers ran out in July 2026. SGP4 still applies.',
  },
  {
    title: 'Vallado, Fundamentals of Astrodynamics and Applications',
    url: 'https://celestrak.org/software/vallado-sw.php',
    note: 'Kepler’s equation, J₂ secular rates, GMST (example 3-5), site coordinates and look angles.',
  },
  {
    title: 'GENSO, “Satellite pass geometry”',
    url: 'https://portia.astrophysik.uni-kiel.de/%7Ekoeppen/GENSO/docs/SatellitePass.pdf',
    note: 'Ground-station range, elevation, azimuth and Doppler for amateur and university passes.',
  },
  {
    title: 'PREDICT satellite tracking software manual',
    url: 'https://sources.debian.org/data/main/p/predict/2.1.5-1/docs/html/predict.html',
    note: 'How a working tracker turns SGP4 output into AOS/LOS times, antenna pointing and Doppler.',
  },
  {
    title: 'Bennett, “The calculation of astronomical refraction in marine navigation” (1982)',
    url: 'https://doi.org/10.1017/S0373463300022037',
    note: 'The refraction formula used for optical tracking near the horizon.',
  },
];
