# Jump Up offline audio pack

Optional bundled OGG playback is supported by JumpAudio. This PR keeps the manifest empty: production sound remains #126 procedural synthesis until reviewed audio files are added.

## Asset contract
- `app/src/main/assets/audio/music/{home,play,space,boss}.ogg`: four looping BGM themes.
- `app/src/main/assets/audio/effects/{ready,go,good,perfect,charge,super,miss,discovery,milestone,record,claim,finish,gate,clear,voice0..voice11,fail0..fail11}.ogg`: individual cues.
- Enable only present, reviewed names in `app/src/main/assets/audio-pack.js`. No network, no remote URL, no runtime fetch of a manifest. Missing or failed files fall back to current synthesis for that session.
- Suggested mastering: stereo 44.1 kHz, music 96–128 kb/s OGG Vorbis, short effects 64–96 kb/s, no excessive clipping, seamless music loop, mobile speakers tested. Match relative loudness to the existing music/effect mix.
- Keep one music file active and at most six file effect elements; comedy previews replace prior comedy effect. Release on pause, navigation, background and mute. Playback failure must not change game state.

## Source and licensing
Use original compositions and cleared samples. Maintain an asset ledger with author, source URL, version/license, modifications and file hashes. Do not distribute unreviewed soundfont-based auditions or isolated sampled instrument sounds. GeneralUser GS (https://github.com/mrbumpy409/GeneralUser-GS/blob/main/documentation/LICENSE.txt) permits commercial musical recordings, but its author notes uncertainty about provenance of some individual samples; review before adoption. No external soundfont or recording is shipped in this PR.

## Acceptance
Mock audio tests cover local paths, stale error handling, fallback, replacement and lifecycle. Verify actual OGG playback from Android packaged assets (WebView file:///android_asset), autoplay, background/resume, loop transitions, timing and loudness on device before enabling a pack. Test the browser separately. No ad, physics or save changes.
