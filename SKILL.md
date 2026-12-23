---
name: highflow-kacau-animasi
description: Make an animated short (9:16, 16:9, 1:1 or 4:5) in the 3D toy-figure style of the viral "kacaurus"-type videos (boxy toy characters with painted faces, warm everyday Indonesian sets, dialogue captions with name tags). Offers 10 ideas, writes the script, then turns the user's voiceover into a finished MP4.
---

# Toy-figure short: idea → script → voiceover → finished MP4

The look ("house style", modelled on the viral toy-figure trend the user asked for):
- **Characters**: chunky 3D toy figures. Big faceted rounded-box head (about 40% of the height) with small ears and a painted 2D face (small vertical oval black eyes with one highlight, short thin brows, wide pink blush, tiny mouth), a tall molded hair slab with a notched fringe or a rounded hijab hood with a drape, wide bell-shaped torso, thick short limbs, big mitten hands, chunky shoes.
- **Shading**: **cel-shaded** (3 flat light bands, no PBR grain) with **thin warm-brown outlines** on silhouettes and creases, clean flat-painted walls, soft AO, gentle bloom.
- **World**: everyday Indonesian places (rumah with tegel floor, sekolah with green wainscot and ceiling fans, warung, gang/jalan with pagar besi, kantor), filled with small props (clock, shelves, plants, posters). **Bright, high-key, near-neutral daylight** (cream walls read almost white), soft light-grey shadows, no grain, almost no vignette, little depth of field. Deep blue nights with warm lamps.
- **Camera**: cut-based like a sitcom. One shot per line, framed **waist-up (medium) or over the shoulder** of the listener, camera a little above eye level looking slightly down, room visible behind; wides for narration, inserts (a box, a phone, a note) for beats. Never a head that fills the frame. Inside a shot: slow push-in or small pan, light drift.
- **Captions**: condensed bold capitals (Oswald) at about 70% height with a thin outline + soft shadow, 2-3 words per chunk; dialogue lines get a small coloured **name tag** above and are tinted in that speaker's colour; narration stays white (yellow on ! / ? / *highlight*).
- Output: 30 fps, exactly as long as the voiceover, 1440 px short side by default (1080 for previews).

The complete kit ships inside this skill: `kit/` next to this file (engine, fonts, tools, an example story). Find it with
`find / -path '*highflow-kacau-animasi/kit/setup.sh' -not -path '*/proc/*' 2>/dev/null | head -1`. Never download a kit and never edit files inside `kit/`: every video is its own project folder made by `setup.sh`.

## Rules
- Match the **style**, never copy a creator: characters, names, stories, sets and shots are always original. Never use another channel's name, watermark, characters or recognisable scenes. A watermark, if any, is the user's own handle.
- No real, named living people as characters, no brand mascots or logos. Diegetic text (signs, notes, labels) must read correctly.
- Never edit, re-time, duck, compress or saturate the voice. The picture is timed to it; each reaction lands 0-3 frames before its word, a cut lands 2-4 frames before the new line.
- **Audio levels:** SFX and music about −6 dB vs the voice (gated RMS), ambience beds −16 to −22 dB. Always mix with `tools/mix.py`; the only processing on the whole mix is one linear gain + a −1 dBTP limiter in `finish.sh`. Final loudness −14 LUFS.
- **Zero glitches.** Nothing may pop in or vanish inside a shot: an actor or prop that leaves must walk out of frame or the shot must cut. Keep every actor in the list every frame (move it, don't delete it). Run `tools/qa.py` on every render and fix every HARD issue before delivering.
- Scripts default to Bahasa Indonesia (casual, gue/lu or aku/kamu to fit the characters) unless the user writes in another language.
- Keep the user informed with a progress list. Send a stills contact sheet before the long render.

## Stage 1: Intake
If an audio file is already attached, skip to Stage 4 (use the script text too if given). Otherwise ask once: **"Mulai dari mana?"** Voiceover ready → ask for the upload + script text. Script ready → tighten it (Stage 3), give recording tips, ask for the upload. Need ideas → Stage 2. Ask the target length if unknown (default 45-90 s) and the format if unknown (default 9:16).

## Stage 2: 10 video ideas
Exactly 10, numbered; the user replies with a number or "lagi". The trend lives on **relatable everyday drama with a twist**: family, school, kos, warung, ojol, kantor, tetangga, first love, siblings, money troubles, small lies that snowball. Each idea: **title** (5-8 words, curiosity), **hook line** (first spoken line, in the narrator's or a character's voice), **cast** (2-4 original characters with names, age, one trait), **twist** (one line), **why it animates well** (2-3 big visual beats: an insert, a reaction close-up, a place). Nothing graphic or political, no real people as the joke.
Mix the two **genre modes** (see Script DNA): about 6 **comedy twist** ideas and 4 **everyday mystery / heartwarming** ideas, and label each one `[Komedi]` or `[Haru]`. If the user brings their own idea (title, hook, setup, twist), skip the 10 ideas and go straight to Stage 3.

## Stage 3: Script
First-person narrator (one of the characters, "gue") + short dialogue lines. About 2.5 words/s for Indonesian (3.5 for English): 60 s ≈ 150 words.
Format (this is what timing.py reads):
```
Sore itu, Dimas pulang bawa kardus misterius.
LARAS: Itu apaan, Dim?
DIMAS: Rahasia... pokoknya jangan dibuka!
Lima menit kemudian... kardusnya gerak.
```
- Narration lines have no name. A dialogue line starts with the character's NAME in capitals and a colon. Names: max 2 words ("KAK SARI"). Never start a narration line with "word:".
- Formula: hook (a strange situation, no setup) → who/where in 1-2 lines → escalation with 3-6 dialogue beats → pivot ("Ternyata...") → short ironic payoff as the last words. Lines 3-12 words, numbers as words, "..." for a pause, never describe what the viewer already sees. `*kata*` = highlighted word.

### Script DNA (naskah concept)
Two genre modes share one skeleton of **4 acts**. Each act has a job and a rough share of the running time.

| Act | Comedy twist | Everyday mystery / heartwarming | Share |
|---|---|---|---|
| 1. Hook | A strange or funny situation in one line, with no introduction | A **repeated ritual that does not add up** ("Tiap malam Minggu jam satu pagi, bapak ini selalu pesan dua gelas..."): a time, a habit, one odd detail | 0-8% |
| 2. Setup | Who and where, plus the narrator's **wrong assumption** | The narrator is the observer (a worker, neighbour or sibling) who misjudges it: "Gue kira dia cuma..." Show the routine once in dialogue | 8-35% |
| 3. Investigation | Escalation, with each beat bigger than the last | **The routine breaks** (rain, being late, an absence), then **a physical clue falls out** (a photo, a letter, a receipt, a key). The clue must be a prop the camera can show in an insert | 35-75% |
| 4. Twist + payoff | Pivot "Ternyata..." + ironic punchline | The owner of the clue explains it in 2-4 short lines (backstory with a **promise or a loss**), then the narrator gives a **small silent kindness** disguised as something ordinary ("promo pelanggan tetap") + a last line that echoes the hook | 75-100% |

Rules that make it work:
- **Hook echo**: the last line repeats a word or image from the hook with a new meaning ("...dingin sampai pagi" → "...masih dingin sampai pagi, tapi sekarang *gratis*").
- **One clue object, one ritual object.** The ritual object (gelas kedua) appears in Acts 1, 3 and 4. The clue object (the photo) appears only from Act 3.
- **Time markers** carry the mystery: clock times, days and weather ("Jam satu lewat... Jam dua..."). Every time marker becomes an insert.
- **The sad backstory stays off-screen and non-graphic**: told in dialogue, shown only through the clue (a photo, a uniform, a half-built bridge). No death scenes or hospitals.
- **The kindness is shown, not announced**: the narrator never says "gue terharu". The action (writing on the menu board) does the work. The other character's reaction is a question ("Sejak kapan ada promo?"), and the narrator's answer is the payoff.
- An older character speaks more formally (saya/Bapak), the young narrator casually (gue). One voice actor can do both.
- Length: heartwarming runs 75-95 s (about 190 words), comedy 45-70 s.
Reply with the script in a copyable block (word count, est. length), the cast list (name + look in one line each), a **storyboard table** (see Storyboard DNA: one row per shot with # · act · line/phrase · shot type · what we see · SFX), recording tips (one voice per character or one narrator doing voices; ElevenLabs works well; speed 1.0-1.1; one file, lines in order, ~0.3 s gap between speakers, no music), and **"Upload voiceover-nya kalau sudah jadi, nanti langsung aku buatkan videonya."**

## Stage 4: Build the video
Work in a project folder (e.g. `~/shorts/<slug>`), never in the kit. `K=<kit path>`.

### 4.1 Setup + timing
```
bash $K/setup.sh ~/shorts/<slug> && cd ~/shorts/<slug>      # checks node, playwright+chromium, ffmpeg(libass), numpy, pillow
cp <voice> voice.mp3; printf '%s\n' "<final script with NAME: lines>" > script.txt
python3 $K/tools/timing.py voice.mp3 script.txt               # -> work/words.json (+ "spk" per word) + work/phrases.json
```
The script is always the source of the words; `NAME:` prefixes are removed from the spoken words and kept as `spk`. `--asr` uses faster-whisper/whisper if installed (`--lang id`); otherwise pause detection + syllable matching. Check the printed table (it shows `[NAME]` per phrase) against the audio; fix a phrase by hand in `work/phrases.json` / `words.json` if needed.

### 4.2 Shot plan + skeleton
`python3 $K/tools/scaffold.py --world <rumah|sekolah|warung|street|room|park|restaurant|office|studio> [--light ...]` writes `PLAN.md` and a `web/story.js` that renders immediately: one figure per speaker (looks from a starter palette: edit them to the cast), one shot per line, close-up on whoever speaks. **The places come from the story**: build every location the script needs; separate places can live far apart in the same scene (cuts jump between them). Fill PLAN.md per shot: place, framing (wide / medium / MCU / insert), action, props, reaction, SFX. Add inserts for punchlines (the object, a phone screen, a note) and a reaction close-up after each surprise.

### Storyboard DNA (shot grammar)
One shot per spoken phrase, about **2.5-3.5 s each (about 34 shots for 90 s)**, cutting 2-4 frames before the phrase. A shot may span 2 short phrases of the same speaker; split anything over 4 s.

| Beat | Shot |
|---|---|
| First line (hook) | **Establishing wide** from outside the place (street side, sign visible), slow push-in. The ritual is already visible |
| Narrator describes someone | Medium of that person, who does not talk (the narrator is an inner voice) |
| A detail in the hook (cups, money, an object) | **Insert**, low and close, from the side, with slow push-in; motion inside it (steam, rain, a ticking hand) |
| Narrator introduces themself | Medium of the narrator with a small gesture (wave) |
| Dialogue | **Medium or OTS** of the speaker, over the listener's shoulder. Alternate sides line by line |
| Narrator's wrong assumption | Narrator "think", then a **flat deadpan MCU** (the signature reaction), plus a pop SFX |
| Time marker ("Jam satu lewat") | **Clock insert**. On a time jump, spin the hands fast with a whoosh |
| Act change (weather or new night) | New **establishing wide** with the new light preset + ambience change + whoosh |
| Arrival | Side wide; the character walks in from out of frame (never pops in) |
| Clue drops | 2 inserts: the **fall** (enters from the top of frame) → the **clue lying still**, top-down, with a light sweep |
| Backstory lines | Alternate the speaker's medium → **clue insert** → tighter MCU of the speaker on the saddest line (head down, "sad" → "cry") |
| "Ternyata..." | Listener reaction MCU + heartbeat SFX, then an **insert of the ritual object** |
| Payoff action | Side wide of the action (writing, giving, fixing) → **insert of the result** (readable text) + ding |
| Last line | **Closing wide** with a slow pull-back: both characters + the ritual object, warm and still |

Continuity: build a separate actor or prop set per "night" (dry vs wet clothes, cups at the counter vs at the bench), switch only on cuts, and park unused actors far away (x 60, z 60) rather than removing them. Hide objects that the story has not "made" yet (cups before the order) and switch them on at a cut.

### 4.3 story.js contract
Exports: `TOTAL`, `shotAt(f)` → `{id,a,b}`, `camAt(f)` → `{pos,look,fov,roll}`, `actorsAt(f, C)` → actors, `buildWorld(C)`, optional `lightAt(f)` (preset name or object), `worldAt(f, C, actors)` (animate 3D things), `dofAt(f)` → `{focus,cinf}`, `postAt(f)` (fade, flash, rays...), `groundAt(x,z)`, `LIGHTS` (own presets), `afterFonts(C)`.
`C` = `{THREE, scene, camera, K (world kit), F (toy figures), M (motion), TX (textures), T (old 2D cards), W, H, FMT, PX, FPS, handWorld, headWorld}`.
- **Toy figures `F`** (`engine/figure.js`): `F.makeFig({id, seed, build: adult|slim|stout|teen|kid|old, skin, hair:{style: short|swoop|spiky|curly|long|bob|bun|ponytail|bald|hijab, color}, top:{kind: tee|shirt|uniform|hoodie|sweater|jacket|dress|kebaya|koko|apron, color, color2, sleeve: short|long}, bottom:{kind: pants|shorts|skirt|sarong, color, len}, shoes, hat:{kind: peci|cap|helmet, color}, glasses, moustache, beard, blush, nametag})`. For a hijab, `hair.color` is the hijab colour. `uniform` + `nametag: 'RINA'` prints a name plate. Skins: warm light tans (`#d39a68`, `#d8a274`, `#c48a5a`, `#dca878`); hair soft black `#2b2427`.
  - Actor: `{id, x, z, y?, ry?, s?, fig, pose}`. `ry` = facing (radians, 0 = +z); leave it out and the figure turns to the camera. Ids are unique and stable; one figure object per actor.
  - Poses (same as motion.js): rest relaxed hips hipR wave waveBoth point pointUp shrug cheer think cross hold holdR present presentR facepalm shock cover reach reachBoth talkA talkB clap phone write run sit. Fine control: `armL/armR: {sh (raise 0 = down, 90 = sideways, 170 = up), el (elbow; negative folds forward/in), fwd (0 side … 1 front)}`, `legL/legR: {hip, knee, lift, fwd}`, `lean`, `headTilt`, `headPitch` (+ = looks down), `facing` (-1..1 turns body/head), `look` (eyes -1..1), `sit` (0..1; `seatH` metres), `crouch`, `sweat`.
  - Expressions (painted face): neutral smile smile_closed grin laugh shock nervous sad stern angry **flat** (half-lidded deadpan, the signature reaction) smug cheeky think cry dazed relief relief_open whistle pained lick blush sleepy. Mouth flaps with `talk` (from `M.talkAt(f, wordsOfThatSpeaker)`), blinks from `M.alive`.
  - Hand props: `F.PROPS.phone|cup|glass|paper|book|box|bag|plate|spoon|mic|umbrella|money|envelope` as `propR`/`propL`; your own: `F.prop('kunci', () => mesh)`. Hand shapes: fist (default), open, point.
  - Framing helpers: `F.eyeY(fig, sit)` (eye height in m), `C.handWorld(actor, 'R')`, `C.headWorld(actor)`.
- **Motion `M`**: `M.act(f, [{f, p: 'pose', expr, ...overrides, d, ease}])` blends poses with follow-through; `M.alive(f, seed, pose, {talk, energy, walking})` adds breathing, sway, blinks, eye darts, talk gestures: wrap every pose in it so nobody freezes. `M.talkAt(f, words)` (only that speaker's words!), `M.walk(f, f0, {speed})` (fade the walk legs to 0 over ~8 frames when stopping), `M.camFromKeys(keys, f, {kicks, drift})`, `M.shake`.
- **World kit `K`** (PBR, procedural, no image files): `room` (walls with windows/doors, wainscot, `cut` for the camera side), `ground`, `road`, `house`, `building`, `skyline`, `horizon`, `tree`, `bush`, `rock`, `grassField`, `water`, `table`, `chair`, `sofa`, `counter`, `shelf`, `lamp` (real lights; `power: 0` = glow only), `plant`, `car`, `cup`, `plate`, `jar`, `sign`, `signMat`, `picture`, `curtain`, `motes`, `light`, `mat(kind)` (planks, brick, plaster, concrete, asphalt, tiles, **tegel** (Indonesian patterned tile: `color, color2, color3, n, tile`), marble, grass, dirt, sand, fabric, carpet, wallpaper, metal, rock, bark, rooftiles, leaves, facade, leather, wood, water), `flat`, `glow`, `glass`, `rbox`, `add`, `group`.
- **Light presets** (house look): `rumah` (warm day interior), `rumah_malam`, `sekolah`, `sore` (golden outdoor), `siang`, `malam` (night street + warm practicals), `hujan`. House presets turn the warm outline on (`ink`, `inkCol`, `inkW`). Every PBR material is converted to a cel-shaded MeshToonMaterial after `buildWorld` (export `TOON = false` in story.js to keep PBR; `material.userData.keepPBR = true` for one material, e.g. glass).
- Example: `kit/examples/kardus-misterius/story.js` (10 s, living room with tegel floor, walk-in with a box, two close-ups with dialogue, an insert where the box jiggles).
- Lessons from earlier builds:
- **Never use `K.skyline` near a set**: its buildings land in a ring that can cut through the set (a black wall in frame). Place `K.building` by hand behind the street (z ≥ 30).
- **Night practicals**: point lights at **power 1-3** (lamp/street 4-6) under the night presets; higher blows the set out. A thin glow box (glow 1.5) is enough for a neon tube.
- Flat props seen from above (photo, money, note): orient them for the camera that looks at them. A camera looking from −z sees the far side (+z) at the top of the screen, so rotate the group `ry = π`. Check that the insert text reads correctly in the stills.
- Canvas textures (photo, menu board, bill): `CanvasTexture` + `SRGBColorSpace`, use the bundled font `Fredoka`, and redraw only when the value changes (e.g. promo text revealed in steps of 1/40).
- Rain: an `InstancedMesh` of thin boxes (`MeshBasicMaterial`, transparent, opacity about 0.45), only outside the roof, wrapped by `y = (y0 - f*speed) mod H`, and skipped within about 1 m of the camera (big streaks read as glitches). Add puddles and a darker ground only in rain shots.
- A camera behind a wall: hide the wall group in `worldAt` when `camAt(f).pos` is behind it, so medium shots from inside the counter work.
- Steam: 6 tiny transparent spheres (opacity under 0.1) rising and growing; larger ones read as balloons.
- Plan cameras so the listener does not block the speaker: offset the camera about 0.9 m sideways from the speaker on the side away from the listener.
- Without internet access (no Openverse or whisper models), synthesize everything: `synth.py` for ambience and SFX, plus your own numpy piano bed (soft arpeggio Am-F-C-G at 72 bpm, light delays) at −17 dB for heartwarming stories.

Framing that matches the reference (vertical): medium / OTS at **2.9-3.3 m** from the face, camera height 1.45-1.6 m, look at the face at ~0.95-1.15 m, fov 36-40; wides at 3-4 m, cam y ~1.7, fov 44-46. Seated eye height ≈ `F.eyeY(fig, 1)`. Keep the speaker within ±0.4 m of the camera axis. No `K.motes` dust (reads as glitch specks) and no pendant lamp near the camera.

### 4.4 Look check (before the full render)
`node $K/tools/render.mjs stills 0,60,120,... --res 540` (one frame per shot, ~15 s) → look at them once as one tiled image, fix, re-check only if something changed a lot (saves tokens and time). Then a contact sheet for the user. Check: every face reads (eyes visible, not cut by the frame top), close-ups show head + shoulders, nothing blown out, no figure intersecting furniture, hands/props where they should be.

### 4.5 Captions + sound
- `python3 $K/tools/captions.py --fmt 9x16 --res 1440 [--colors "LARAS=#c99bff,DIMAS=#ffa94d"] [--watermark "@akunuser"]` → `work/captions.ass` (default `--mode page` = 2-3 word chunks; `--mode word` one word at a time; `--no-tags` hides name tags).
- SFX: `python3 $K/tools/sfx.py name="search words":0.2-2 ...` fetches CC0 clips from Openverse (credits in `sfx/CREDITS.txt`). Or synthesize: `python3 $K/tools/synth.py <whoosh|whip|pop|click|ding|clink|sparkle|grains|impact|babble|ooh|laugh_crowd|wind|rain|heartbeat|tick|bed_ceria|bed_tegang> sfx/x.wav [--dur s]`. `bed_ceria` / `bed_tegang` are original light comedy / tense music beds. Typical cues: small whoosh on cuts into a new place, pop on reactions, ambience (tick for a quiet room, babble for a school/warung, rain, wind).
- Write `work/cues.json` (voice, beds, music, sfx with time + dB vs voice; see mix.py) → `python3 $K/tools/mix.py work/cues.json` → `work/mix_raw.wav`.

### 4.6 Render + finish + QA
```
node $K/tools/render.mjs frames 0-<TOTAL-1> --fmt 9x16 --res 720       # fast: ~0.4 s/frame on 4 cores; resumes if stopped; --gpu on a PC with a graphics card
python3 $K/tools/qa.py frames --cuts <all shot start frames> --sheet work/sheet.jpg
UPSCALE=1080 bash $K/tools/finish.sh frames work/mix_raw.wav out/<Judul>.mp4 work/captions.ass   # lanczos upscale; captions burn at full res
```
Shots cut a lot in this style: pass every shot start frame to `--cuts` so qa.py does not flag them as jumps. Formats: `--fmt 9x16 | 16x9 | 1x1 | 4x5`. Speed on a 4-core CPU: 720 + `UPSCALE=1080` ≈ 0.4 s/frame (10 s video ≈ 2 min); native `--res 1080` ≈ 0.9 s/frame, only if the user asks for maximum sharpness. Captions: make them with `--res 1080`. finish.sh: H.264 CRF 20, −14 LUFS, captions burned. If it reports a true peak above −1 dBTP (bright synthetic SFX), re-run with `LIMIT=0.6`.
Deliver: the mp4, the contact sheet, a caption text for posting (hook + 3-5 hashtags), and the SFX credits. Save the project folder as `sumber.tgz` next to the video so it can be re-rendered later.

## Engine notes (for editing the kit itself)
- Toon: `engine.js` `CTX.toonify(root)` swaps MeshStandardMaterial → MeshToonMaterial (3-step gradient map, normal maps dropped) for the world after buildWorld and for each figure when it is created.
- Passes: colour (HDR, MSAA, toon/PBR, shadows) → normal/depth → AO + warm ink → lens blur → bloom → composite (ACES, grade, motion blur by camera reprojection, vignette, CA, grain). Deterministic per frame.
- `figure.js`: each figure is a THREE.Group (pelvis → legs; spine → chest → arms, neck → head). The face is a separate decal mesh (front band of the head surface, planar UVs) with a 1024² canvas redrawn only when expression/talk/blink/look change. Hair shells use per-angle hairlines (notched fringe); the hijab is a hood shell with an alpha-masked face opening + a lathe drape. Lathe profiles go through `rev()` (bottom→top) or their faces point inward.
- Texture colours are sRGB hex painted on canvases. Background buildings never cast shadows; sun shadows follow the camera with texel snapping.
- The old 2D bean-head cards (`T.makeChar`, actor `char:`) still work for crowds far in the background if needed; `toon.js` = `toonbase.js` + `rig.js`.