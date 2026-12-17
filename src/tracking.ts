// Satellite tracking page (v2): the equations a ground station chains together, in pipeline
// order, each with a diagram, key terms, a live worked example and a link into the converter.

import { renderCardPage, finishPage } from './lib/cards/page.ts';
import { TRACKING, TRACKING_SOURCES } from './lib/tracking/data.ts';
import { DIAGRAMS, elementsDiagram } from './lib/tracking/diagrams.ts';
import { GLOSSARY_GROUPS } from './lib/tracking/glossary.ts';

const PRIMER =
  '<section class="card trk-primer" aria-labelledby="trk-primer-title"><div>' +
  '<h2 id="trk-primer-title">New to orbits? Start here</h2>' +
  '<p>A satellite is always falling toward Earth, but it moves sideways so fast (about 7.7 km/s in low orbit) that it keeps missing. The path it follows is an <strong>ellipse</strong>, a stretched circle, with Earth’s centre at one of its two <strong>foci</strong>. It goes fastest at the low point (<strong>perigee</strong>) and slowest at the high point (<strong>apogee</strong>).</p>' +
  '<p>Six numbers, the <strong>orbital elements</strong>, pin down an orbit completely:</p>' +
  '<ul class="trk-elements">' +
  '<li><span class="trk-var">a</span><span><strong>Semi-major axis:</strong> how big the orbit is. Sets how long one lap takes.</span></li>' +
  '<li><span class="trk-var">e</span><span><strong>Eccentricity:</strong> how stretched it is, from 0 (circle) up towards 1.</span></li>' +
  '<li><span class="trk-var">i</span><span><strong>Inclination:</strong> how far the orbit is tilted from the equator.</span></li>' +
  '<li><span class="trk-var">Ω</span><span><strong>RAAN:</strong> which way that tilt faces, as the direction where the satellite crosses the equator going north.</span></li>' +
  '<li><span class="trk-var">ω</span><span><strong>Argument of perigee:</strong> where the low point sits within the tilted orbit.</span></li>' +
  '<li><span class="trk-var">M</span><span><strong>Mean anomaly:</strong> where the satellite is along the orbit at a given moment.</span></li>' +
  '</ul>' +
  '<p>Organisations such as Space-Track and CelesTrak publish these for every tracked object as <strong>TLE</strong> or <strong>OMM</strong> records, each valid at one moment called the <strong>epoch</strong>. A <strong>propagator</strong> (SGP4) moves the satellite forward to the time you care about, allowing for Earth’s bulge and air drag.</p>' +
  '<p>Orbits are simplest in a frame that does not spin with Earth, but your station spins with Earth. <strong>Sidereal time</strong> is the angle between the two, so it converts one to the other. Finally, from the station’s point of view you need three numbers: <strong>azimuth</strong> (compass direction), <strong>elevation</strong> (angle above the horizon) and <strong>range</strong> (distance).</p>' +
  '<p>Each card below is one step in that chain. Open <strong>Key terms</strong> on any card for the vocabulary it uses, or jump to the <a href="#glossary">glossary</a> at the bottom. Angles in the equations are in radians: type <code>51.64*pi/180</code> to enter degrees.</p>' +
  '</div><figure class="trk-figure" role="img" aria-label="An orbit tilted to the equator, crossing it at the ascending node, with perigee marked">' +
  elementsDiagram() +
  '<figcaption>The orbit (white) is tilted by the inclination i to the equator (green). It crosses the equator going north at the ascending node.</figcaption></figure></section>';

renderCardPage({
  host: document.querySelector<HTMLElement>('#tracking')!,
  primer: PRIMER,
  stages: TRACKING,
  diagram: (entry) => DIAGRAMS[entry.diagram](),
  useLabel: 'In tracking.',
  sourcesLead:
    'In practice a tracker runs the SGP4 propagator on CelesTrak or Space-Track elements, rotates TEME to Earth-fixed with sidereal time, and computes look angles from the station. The equations above are the two-body and J₂ core that SGP4 builds on, and the geometry after it.',
  sources: TRACKING_SOURCES,
  glossary: GLOSSARY_GROUPS,
});
finishPage();
