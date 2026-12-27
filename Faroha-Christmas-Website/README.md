# Faroha's Magical Christmas Website

## Technology
Plain JavaScript and the Canvas 2D API. **No dependencies, no install, no build step.**
- One `requestAnimationFrame` clock drives every animation. Frame time is capped, so a slow
  frame pauses an animation briefly and never skips it to the end (the earlier iOS problem).
- No CSS transitions or keyframes. No WebGL, so there is no 3D context for iOS to drop.
- The rotating tree is real 3D positions projected and depth-sorted onto a 2D canvas.

## Folder structure
```
index.html            page and the letter text
css/style.css         layout and letter paper
js/util.js            animation clock, snow, sparkles
js/audio.js           music and controls, chimes
js/phrase.js          "Hello Faroha" pen strokes
js/world.js           outdoor scene
js/interior.js        living room, gifts, envelope
js/tree.js            rotating tree and decorations
js/gift.js            gift-opening cinematic
js/memory.js          15-photo tree
js/letter.js          envelope and letter
js/main.js            scenes and touch input
photos/               photo-01.jpg ... photo-15.jpg
music/                christmas-music.mp3
tools/                optional placeholder generator
```

## Add your photos and music
1. Copy 15 photos into `photos/`, named exactly `photo-01.jpg` to `photo-15.jpg`
   (lowercase, two digits). `photo-01` is the top of the tree; 11–15 are the bottom row.
2. Copy your song to `music/christmas-music.mp3`.
3. Replace files using the same names. No code changes.

Tips: use real JPG files (on iPhone, set Settings > Camera > Formats > Most Compatible, or
export as JPEG). Resize to about 1600 px on the long side so they load quickly. Photos are
cropped to a nearly square frame, centred slightly toward the top. If you still see an old
photo, reload the page or clear the browser cache.

The included photos are numbered placeholders. The included music is a synthesized
placeholder of "Jingle Bells" (public domain).

## Run locally
Nothing to install. In this folder:
```
python3 -m http.server 8000
```
(On Windows: `py -m http.server 8000`.) Open http://localhost:8000.
To try it on an iPhone or iPad on the same Wi-Fi, open `http://YOUR-COMPUTER-IP:8000`.

## Deploy
Upload the whole folder to any static host, for example Netlify Drop
(https://app.netlify.com/drop) or GitHub Pages. No build command.
**Privacy:** anyone who has the link can see the photos and letter.

## Controls
- Tap the house to go inside. Tap windows, roof lights, the fire or the sky outside.
- Indoors: tap ornaments and toys, tap branches to change the LED colours, drag to turn the tree.
- Tap a photo to enlarge it; tap anywhere to close it.
- Tap the letter while it is typing to show it all. Scroll it on small screens.
- Top right: pause/play and mute/unmute.

## What has been tested
Tested automatically in headless **Chromium** with touch emulation at 320×568, 390×844,
844×390, 820×1180 and 1180×820.

**Not tested:** real iPhone or iPad, Safari or any WebKit engine, real audio output, and
frame rate on a mobile device. Please run through it once on her kind of device before sharing:
- [ ] Music starts after "Enter the Christmas World", and pause and mute work
- [ ] The writing, house entrance, gift and envelope animations play smoothly
- [ ] Rotating the device keeps everything on screen
- [ ] All 15 photos appear the right way up
