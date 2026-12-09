# Jump Up!

One-thumb offline pixel-art seesaw arcade. Two chunky bespectacled characters with stubble alternate landings. Tap at contact, grow height and combo, unlock four worlds and buy four costume palettes. Three misses end the run. Native ad-free default; isolated .adtest banner and rewarded test ads reuse Factory setup. No live ads, analytics, account, signing or publication. Original hand-coded pixel sprites. Device visual and gameplay QA pending.

Run `node scripts/test-app.mjs jump-up` and `node scripts/build-app.mjs jump-up` from root.

## v0.2.0
Replaced 32×40 characters with independently drawn 48×48 pixel sprites: plaid-shirt enthusiast and original mascot-print T-shirt enthusiast, round belly, distinct hair and glasses, cheek shading, stubble and sneaker details. Three poses per character, palette-aware costumes and native pixel preview in costume selector. No changes to jump rules or data key. Actual device art QA pending.

## v0.3.0
Original 80×96 chibi pixel duo inspired by the approved cute otaku concept: oversized expressive eyes and glasses, rounded cheeks, subtle stubble, plaid overshirts, miniature original anime mascot tee, crossbody pin bag, cargo trousers and sneakers. Integer scanline rasterization, cached pose canvases, larger characters and ground-aligned seesaw. No screenshot crops; gameplay unchanged. Physical-device visual QA pending.

## v0.4.0
Replaced procedural character drawings with independently generated original transparent pose atlas (2 variants × 4 poses at 256×256). Generated 480×854 rooftop art. Camera follows current jump altitude, layered scrolling sky, cloud and stars, returns to physical board at ground contact. Jump distance uses logarithmic arcade scaling to preserve readable mobile gameplay, not real-world physics. Existing records, coins, costume selection, and timing rules retained. Alternate costumes use hue rotation on the new atlas. No external assets at runtime. Generated artwork and native device visual QA separately tracked.
