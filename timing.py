#!/usr/bin/env python3
"""Word + phrase timings for a voiceover -> work/words.json + work/phrases.json

  python3 timing.py voice.mp3 script.txt [--out work] [--fps 30] [--asr] [--lang id]

The script text is always the source of the WORDS (spelling, punctuation, capitals stay exactly as written).
Timing comes from:
  1. --asr and faster-whisper/whisper installed: multilingual model (default language 'id'), its word times are mapped
     onto the script words (sequence alignment), so a mis-heard word never changes the captions.
  2. otherwise (default): speech/pause detection on the waveform (adaptive threshold) + a dynamic-programming match of
     script phrases to speech segments by syllable count. Indonesian and English syllables, numbers spelled out.
It never writes an empty result: if the match fails it falls back to spreading the words over the speech and says so.
Always eyeball the printed phrase table against the audio.

Dialogue scripts: a line that starts with a NAME and a colon is spoken by that character, e.g.
    Sore itu, Dimas pulang bawa kardus misterius.
    LARAS: Itu apaan, Dim?
    DIMAS: Rahasia... pokoknya jangan dibuka!
The name is removed from the spoken words and every word gets "spk": "LARAS" (narrator lines get no spk).
captions.py then shows a small name tag above that line and colours it per speaker.
"""
import json, os, re, subprocess, sys
import numpy as np

def die(msg): print("ERROR: " + msg); sys.exit(2)

# ---------- numbers -> words (for syllable counts) ----------
ID1 = "nol satu dua tiga empat lima enam tujuh delapan sembilan".split()
def id_num(n):
    n = int(n)
    if n < 10: return ID1[n]
    if n < 20: return "sepuluh" if n == 10 else "sebelas" if n == 11 else ID1[n - 10] + " belas"
    if n < 100: return ID1[n // 10] + " puluh" + ("" if n % 10 == 0 else " " + ID1[n % 10])
    if n < 1000: return ("seratus" if n // 100 == 1 else ID1[n // 100] + " ratus") + ("" if n % 100 == 0 else " " + id_num(n % 100))
    if n < 1000000: return ("seribu" if n // 1000 == 1 else id_num(n // 1000) + " ribu") + ("" if n % 1000 == 0 else " " + id_num(n % 1000))
    if n < 10**9: return id_num(n // 10**6) + " juta" + ("" if n % 10**6 == 0 else " " + id_num(n % 10**6))
    return id_num(n // 10**9) + " miliar" + ("" if n % 10**9 == 0 else " " + id_num(n % 10**9))

def syll(word, lang="id"):
    w = word.lower()
    digits = re.sub(r"[^0-9]", "", w)
    if digits:  # spoken number: count the syllables of the spelled-out number
        try: return sum(syll(x, lang) for x in id_num(int(digits[:12])).split()) if lang == "id" else max(2, len(digits) * 2)
        except Exception: return max(2, len(digits) * 2)
    w = re.sub(r"[^a-zà-ÿ]", "", w)
    if not w: return 0
    groups = re.findall(r"[aiueoéy]+", w) if lang == "en" else re.findall(r"(?:ai|au|oi|ei|[aiueoé])", w)
    n = len(groups)
    if lang == "en" and w.endswith("e") and n > 1 and not w.endswith("le"): n -= 1
    return max(1, n)

# ---------- audio ----------
def load_pcm(path, sr=16000):
    r = subprocess.run(["ffmpeg", "-v", "error", "-i", path, "-ac", "1", "-ar", str(sr), "-f", "f32le", "-"], capture_output=True)
    if r.returncode != 0 or not r.stdout: die(f"cannot decode audio {path}: {r.stderr.decode()[:300]}")
    return np.frombuffer(r.stdout, np.float32), sr

def speech_segments(x, sr, min_sil=0.14, min_speech=0.08):
    hop = int(0.01 * sr); n = len(x) // hop
    e = np.array([np.sqrt(np.mean(x[i * hop:(i + 2) * hop] ** 2) + 1e-12) for i in range(n)])
    db = 20 * np.log10(e)
    lo, hi = np.percentile(db, 8), np.percentile(db, 95)
    thr = max(lo + (hi - lo) * 0.28, hi - 38)          # adaptive: works for quiet, loud, noisy and clean recordings
    sp = db > thr
    # close short gaps (< min_sil) and drop tiny blips (< min_speech)
    segs, i = [], 0
    while i < n:
        if sp[i]:
            j = i
            while j < n and sp[j]: j += 1
            segs.append([i * 0.01, j * 0.01]); i = j
        else: i += 1
    merged = []
    for s in segs:
        if merged and s[0] - merged[-1][1] < min_sil: merged[-1][1] = s[1]
        else: merged.append(s)
    merged = [s for s in merged if s[1] - s[0] >= min_speech]
    return [[round(a, 3), round(b, 3)] for a, b in merged], float(thr)

# ---------- script ----------
SPK = re.compile(r"^\s*([A-Za-z][A-Za-z .'-]{0,24}?)\s*:\s+(.+)$")
def split_speakers(text):
    """'NAME: line' -> (spoken text without names, per-word speaker list). Lines without a name = narrator (None)."""
    lines, spk = [], []
    for ln in text.splitlines():
        if not ln.strip(): continue
        m = SPK.match(ln); name, body = (m.group(1).strip().upper(), m.group(2)) if m else (None, ln)
        lines.append(body.strip()); spk += [name] * len(body.split())
    return " ".join(lines), spk

def phrases_of(script):
    raw = re.findall(r"[^,.;:!?…]+(?:\.\.\.|…|[,.;:!?]+)?[\"”']?", script.replace("\n", " "))
    return [p.strip() for p in raw if p.strip() and re.search(r"\w", p)]

def align(phr, segs, lang):
    P, S = len(phr), len(segs)
    syl = [max(1, sum(syll(w, lang) for w in p.split())) for p in phr]
    tot_dur = sum(e - s for s, e in segs) or 1.0; rate = sum(syl) / tot_dur
    INF = float("inf"); best = {}
    sys.setrecursionlimit(10000)
    def go(i, j):
        if (i, j) in best: return best[(i, j)]
        if i == P and j == S: return (0.0, ())
        if i == P or j == S: return (INF, ())
        out = (INF, ())
        for k in range(i + 1, min(P, i + 6) + 1):            # several phrases inside one speech segment
            for l in range(j + 1, min(S, j + 6) + 1):        # or one phrase spread over several segments
                if k - i > 1 and l - j > 1: continue
                d = segs[l - 1][1] - segs[j][0]; s_ = sum(syl[i:k]) / rate
                cost = (d - s_) ** 2 / max(d, 0.3)
                cost += sum(0.35 for m in range(i, k - 1) if re.search(r"(\.\.\.|…|[.!?])[\"”']?$", phr[m]))
                cost += sum(1.2 * (segs[m + 1][0] - segs[m][1]) for m in range(j, l - 1) if not re.search(r"(\.\.\.|…|,)$", phr[i]))
                sub = go(k, l)
                if sub[0] + cost < out[0]: out = (sub[0] + cost, ((i, k, j, l),) + sub[1])
        best[(i, j)] = out; return out
    cost, plan = go(0, 0)
    if cost == INF or not plan: return None, None
    return plan, cost

def spread(phr, segs, lang):
    """fallback: lay the phrases end to end over the speech time, proportional to syllables"""
    syl = [max(1, sum(syll(w, lang) for w in p.split())) for p in phr]
    a, b = segs[0][0], segs[-1][1]; t = a; plan = []
    for p, s in zip(phr, syl): d = (b - a) * s / sum(syl); plan.append((p, t, t + d)); t += d
    return plan

def words_in(text, a, b, lang):
    ws = text.split(); sy = [max(1, syll(w, lang)) for w in ws]; T = sum(sy); t = a; out = []
    for w, s_ in zip(ws, sy):
        d = (b - a) * s_ / T; out.append({"w": w, "s": round(t, 3), "e": round(t + d, 3)}); t += d
    return out

def asr_words(path, lang):
    try:
        from faster_whisper import WhisperModel
        m = WhisperModel(os.environ.get("WHISPER_MODEL", "small"), compute_type="int8")
        segs, _ = m.transcribe(path, word_timestamps=True, language=lang)
        return [{"w": w.word.strip(), "s": w.start, "e": w.end} for s in segs for w in s.words]
    except Exception as e: print("faster-whisper unavailable:", str(e)[:120])
    try:
        import whisper
        r = whisper.load_model(os.environ.get("WHISPER_MODEL", "small")).transcribe(path, word_timestamps=True, language=lang)
        return [{"w": w["word"].strip(), "s": w["start"], "e": w["end"]} for s in r["segments"] for w in s["words"]]
    except Exception as e: print("whisper unavailable:", str(e)[:120]); return None

def map_asr(script_words, asr):
    """put ASR times on the script's own words (difflib alignment on normalised tokens)"""
    import difflib
    norm = lambda w: re.sub(r"[^0-9a-zà-ÿ]", "", w.lower())
    sm = difflib.SequenceMatcher(a=[norm(w) for w in script_words], b=[norm(x["w"]) for x in asr], autojunk=False)
    times = [None] * len(script_words)
    for a, b, n in sm.get_matching_blocks():
        for k in range(n): times[a + k] = (asr[b + k]["s"], asr[b + k]["e"])
    # interpolate unmatched words between their matched neighbours
    known = [i for i, t in enumerate(times) if t]
    if not known: return None
    for i in range(len(times)):
        if times[i]: continue
        L = max([k for k in known if k < i], default=None); R = min([k for k in known if k > i], default=None)
        a = times[L][1] if L is not None else asr[0]["s"]; b = times[R][0] if R is not None else asr[-1]["e"]
        span = (R if R is not None else len(times)) - (L if L is not None else -1)
        pos = i - (L if L is not None else -1); d = (b - a) / max(1, span); times[i] = (a + d * (pos - 1), a + d * pos)
    return [{"w": w, "s": round(s, 3), "e": round(e, 3)} for w, (s, e) in zip(script_words, times)]

if __name__ == "__main__":
    argv = sys.argv[1:]
    opt = lambda k, d: argv[argv.index(k) + 1] if k in argv else d
    pos = [a for i, a in enumerate(argv) if not a.startswith("--") and (i == 0 or argv[i - 1] not in ("--out", "--fps", "--lang"))]
    if len(pos) < 2: die("usage: timing.py voice.mp3 script.txt [--out work] [--fps 30] [--asr] [--lang id]. The script text is required.")
    audio, sp = pos[0], pos[1]
    if not os.path.exists(audio): die(f"audio not found: {audio}")
    if not os.path.exists(sp): die(f"script file not found: {sp} (give the path of the .txt with the exact narration)")
    script, spk_of = split_speakers(open(sp, encoding="utf-8").read().strip())
    if len(script.split()) < 2: die("script is empty")
    out, fps, lang = opt("--out", "work"), int(opt("--fps", 30)), opt("--lang", "id")
    os.makedirs(out, exist_ok=True)
    x, sr = load_pcm(audio); D = len(x) / sr
    segs, thr = speech_segments(x, sr)
    if not segs: die("no speech found in the audio (is it silent?)")
    phr = phrases_of(script); words, phrases, src = [], [], ""
    if "--asr" in argv:
        asr = asr_words(audio, lang)
        if asr:
            words = map_asr(script.split(), asr)
            if words: src = "asr+script"
    if not words:
        plan, cost = align(phr, segs, lang)
        if plan:
            src = f"pause-align (cost {cost:.2f}, threshold {thr:.1f} dB)"
            for i, k, j, l in plan:
                a, b = segs[j][0], segs[l - 1][1]
                # several phrases in one segment: split the segment by syllables
                sub = phr[i:k]; sy = [max(1, sum(syll(w, lang) for w in p.split())) for p in sub]; t = a
                for p, s_ in zip(sub, sy):
                    d = (b - a) * s_ / sum(sy); phrases.append({"text": p, "s": round(t, 3), "e": round(t + d, 3)}); words += words_in(p, t, t + d, lang); t += d
        else:
            src = "WARNING spread fallback (pause match failed: check phrases by ear)"
            for p, a, b in spread(phr, segs, lang): phrases.append({"text": p, "s": round(a, 3), "e": round(b, 3)}); words += words_in(p, a, b, lang)
    if not phrases:  # build phrases from words (ASR path)
        cur = []
        for w in words:
            cur.append(w)
            if re.search(r"(\.\.\.|…|[,.;:!?])[\"”']?$", w["w"]): phrases.append({"text": " ".join(c["w"] for c in cur), "s": cur[0]["s"], "e": cur[-1]["e"]}); cur = []
        if cur: phrases.append({"text": " ".join(c["w"] for c in cur), "s": cur[0]["s"], "e": cur[-1]["e"]})
    if len(words) == len(spk_of):
        for w, k in zip(words, spk_of):
            if k: w["spk"] = k
    else: print(f"WARNING speaker tags skipped: {len(words)} timed words vs {len(spk_of)} script words")
    for p in phrases:
        k = [w.get("spk") for w in words if w["s"] >= p["s"] - 0.01 and w["e"] <= p["e"] + 0.01]
        if k and k[0]: p["spk"] = k[0]
    json.dump(words, open(os.path.join(out, "words.json"), "w", encoding="utf-8"), indent=1, ensure_ascii=False)
    meta = {"duration": round(D, 3), "fps": fps, "frames": int(round(D * fps)), "source": src, "segments": segs, "phrases": phrases}
    json.dump(meta, open(os.path.join(out, "phrases.json"), "w", encoding="utf-8"), indent=1, ensure_ascii=False)
    print(f"source={src}  duration={D:.2f}s  frames={meta['frames']} @ {fps}fps  words={len(words)}  speech segments={len(segs)}")
    for p in phrases: print(f"{p['s']:6.2f}-{p['e']:6.2f}  f{int(p['s']*fps):5d}-{int(p['e']*fps):5d}  {('[' + p['spk'] + '] ') if p.get('spk') else ''}{p['text']}")
