# Breath Ink

A silent visual instrument. Trace the orange pressure guide with the width of a brushstroke. Start with the slider. Live input uses the SmartSpectra upper chest trace, never a fabricated camera feed.

Open index.html for manual practice. For camera mode use Node 24. Run npm install, then npm start with SMARTSPECTRA_API_KEY supplied privately through the environment. Do not commit your key.

The server binds only to http://127.0.0.1:48271. Select Camera options, review the policy and consent before pressing Start camera. Stop releases the session. A two minute timer limits the session even if the page closes. No audio is generated.

The app calibrates for 30 seconds and uses the 5th and 95th percentiles from up to 320 recent samples. A stale or invalid signal interrupts the attempt. The score is the mean absolute pressure deviation across samples. It is neither a health measure nor proof of voluntary control.

Run node qa/test.cjs for mathematical checks. On a Mac run swift test.swift inside qa for a slider session. One live camera stroke completed with 24.7% mean deviation and the largest gap at 1.2 seconds. Before any publication verify current SDK privacy terms, signal stability, stop behavior and repeatability with informed user participation. Never share .env.local or personal traces.

In Chrome, optionally select Save the live drawing before starting a camera stroke. A completed stroke downloads a WebM containing the drawing, timing and score. It contains no webcam frames or microphone audio. The drawing reflects breathing movement. Only share it with permission.
