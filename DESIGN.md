# Open medical atlas

The principal task is to follow the same beat on paper and in anatomy. At reading width place the trace, phase text and controls to the left of the heart. Keep the rhythm chooser in the heading and the waveform index below the lesson. On narrow screens put the strip first, then the heart and commentary. Use a native rhythm selector there. Never require a spinning model to read a strip.

## Visual hierarchy

Use Source Serif for headings, Source Sans for controls and text, and IBM Plex Mono for measurements. Warm paper, dark ink (#212d31), red (#8c2c29) for primary controls, teal (#155f5c) for the cursor and selected states. Separate sections with fine rules. Preserve focus outlines, pressed states and clear text labels. Draw the rhythm index from the same synthetic signal as the chart.

## Time and scale

- Use simulation seconds for play, seek, slow motion, phase jumps and monitor audio. Honor reduced motion on initial load.
- Each trace calculates a common paper unit for its horizontal and vertical axes. The 1 mV calibration pulse spans 200 ms. Small squares represent 40 ms. Screen pixels are responsive, not a printed physical scale.
- The new atlas sweeps asymmetric short-axis profiles and branch curves at runtime without loading a reference mesh. Deform atrial tissue, ventricular walls, coronary surfaces and large vessels separately. Keep the archived anatomy reference and its license intact. Conduction paths, material, motion and timing are teaching illustrations. They have no patient-specific meaning.
- Keep direct links to case work free of WebGL initialization until the simulator is used. Test low-motion scrubbing in anatomy mode with node tests/atlas.mjs against an already running build.
- At first root visit choose Turkish for tr or tr-* and English otherwise. Manual selections and direct Spanish links remain available.

## Follow a beat

Hide the future strip during a question. Let the learner predict and then reveal the next event. Use the actual synthetic events to position stops, play the transition slowly and honor reduced motion. Keep the WebGL backing resolution independent of the CSS frame. Verify visible tissue and all four margins at high density. The resize test must exercise the canvas, not only document overflow.

## Release review

Check the seven sections in Turkish, English and Spanish at 320, 390, 768, 1024 and 1440 px. Exercise eight rhythms, twelve leads, calipers, audio, case editor, controls, language persistence and WebGL fallback. Preserve sources and limitations. Validate the release on the separate preview before publishing.

## Astra 6.3 · 14 December 2026

First watch the signal, then pause to study it. A rolling strip draws the preceding six simulated seconds up to the right edge. Fixed mode is for reading the full sheet. A whole number of rhythm periods supplies the initial history so the cursor starts at the same phase. Motion reduction defaults to a stationary strip. Focus mode removes the page navigation and enlarges the drawing. Compare and twelve-lead views use fixed paper.
The monitor is opt-in and emits a short synthetic tone for each ventricular event. Its tone and volume are independent of system volume. The paired chamber view is a teaching illustration, not a measurement of volume.
