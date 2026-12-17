// Spy satellites page: what reconnaissance satellites measure, the orbits they fly and why,
// from published, unclassified research. Same card layout as the tracking page.

import { renderCardPage, finishPage } from './lib/cards/page.ts';
import { RECON, RECON_SOURCES } from './lib/recon/data.ts';
import { RECON_DIAGRAMS, orbitsOverview } from './lib/recon/diagrams.ts';
import { RECON_GLOSSARY_GROUPS } from './lib/tracking/glossary.ts';

const PRIMER =
  '<section class="card trk-primer" aria-labelledby="trk-primer-title"><div>' +
  '<h2 id="trk-primer-title">What spy satellites do, in plain English</h2>' +
  '<p>A <strong>reconnaissance satellite</strong> collects information about places on the ground (or other satellites) for a government. Each one is built around a <strong>phenomenology</strong>, the kind of signal it collects:</p>' +
  '<ul class="trk-elements trk-elements-wide">' +
  '<li><span class="trk-var">EO</span><span><strong>Optical imaging:</strong> a telescope and camera, like a phone camera pointed down. Sharp, but needs daylight and clear skies.</span></li>' +
  '<li><span class="trk-var">SAR</span><span><strong>Radar imaging:</strong> the satellite sends radio pulses and builds a picture from the echoes. Works at night and through cloud.</span></li>' +
  '<li><span class="trk-var">SIGINT</span><span><strong>Signals intelligence:</strong> large antennas that listen to radio and radar emissions.</span></li>' +
  '<li><span class="trk-var">IR</span><span><strong>Early warning:</strong> infrared sensors that spot the heat of a missile launch.</span></li>' +
  '<li><span class="trk-var">RPO</span><span><strong>Inspection:</strong> satellites that move close to other satellites to look at them.</span></li>' +
  '</ul>' +
  '<p>The orbit is chosen to fit the job. Cameras want to be <strong>low</strong>, because detail gets finer the closer you are, so imagers fly at 250 to 600 km and newer ones try <strong>very low orbits</strong> where thin air drags them down. Listening and warning satellites want to see a whole hemisphere for hours, so they sit <strong>high</strong>, in geostationary or long, looping Molniya orbits. Inspectors share the geostationary belt with the satellites they watch.</p>' +
  '<p>The big change since 2020 is <strong>proliferation</strong>: instead of a few large satellites, agencies now fly hundreds of small ones so that some satellite is always overhead. The US National Reconnaissance Office says it has launched more than 200 of these. Commercial companies now sell 10 to 30 cm optical and radar images too.</p>' +
  '<p>Everything here is from public sources and textbook physics. Each card has a diagram, a worked example with real-world numbers, and <strong>Key terms</strong>; the <a href="#glossary">glossary</a> is at the bottom. Angles are in radians: type <code>30*pi/180</code> to enter degrees.</p>' +
  '</div><figure class="trk-figure" role="img" aria-label="Earth with very low, low and geostationary orbits drawn as circles, and a long looping Molniya orbit">' +
  orbitsOverview() +
  '<figcaption>Imagers fly low and close. Listening, warning and inspection satellites sit far out, in geostationary or Molniya orbits.</figcaption></figure></section>';

renderCardPage({
  host: document.querySelector<HTMLElement>('#recon')!,
  primer: PRIMER,
  stages: RECON,
  diagram: (entry) => RECON_DIAGRAMS[entry.diagram](),
  useLabel: 'In practice.',
  sourcesLead:
    'Real reconnaissance systems are classified, so the numbers on this page come from published physics, unclassified agency statements and commercial operators who publish their specifications. Treat the examples as realistic orders of magnitude, not the specifications of any particular secret satellite.',
  sources: RECON_SOURCES,
  glossary: RECON_GLOSSARY_GROUPS,
});
finishPage();
