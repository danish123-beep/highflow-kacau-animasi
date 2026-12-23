// toon.ts from github.com/mromidev/claude-animated-shorts @ e3b817b6 (MIT), types stripped; FACE fallback patched
export const INK = "#241726";
export const SKIN = "#ffe2c2";
const WHITE = "#ffffff";
const MOUTH = "#5a1e28";
const TONGUE = "#e86e78";
const SH_SKIN = [
    0.96,
    0.86,
    0.84
];
const SH_CLOTH = [
    0.64,
    0.66,
    0.74
];
const SH_FELT = [
    0.62,
    0.62,
    0.7
];
const rad = (d)=>d * Math.PI / 180;
const clamp = (x, a, b)=>Math.max(a, Math.min(b, x));
export const mul = (c, m)=>{
    const n = parseInt(c.slice(1), 16);
    const ch = (v, k)=>Math.min(255, Math.round(v * k)).toString(16).padStart(2, "0");
    return `#${ch(n >> 16 & 255, m[0])}${ch(n >> 8 & 255, m[1])}${ch(n & 255, m[2])}`;
};
export const shade = (c, k)=>mul(c, [
        k,
        k,
        k
    ]);
export const mix = (a, b, t)=>{
    const A = parseInt(a.slice(1), 16), B = parseInt(b.slice(1), 16);
    const ch = (s)=>Math.round((A >> s & 255) * (1 - t) + (B >> s & 255) * t).toString(16).padStart(2, "0");
    return `#${ch(16)}${ch(8)}${ch(0)}`;
};
const rnd = (seed, k)=>{
    const x = Math.sin(seed * 127.1 + k * 311.7) * 43758.5453;
    return x - Math.floor(x);
};
const rotPts = (pts, a, cx, cy)=>pts.map(([x, y])=>[
            cx + (x - cx) * Math.cos(a) - (y - cy) * Math.sin(a),
            cy + (x - cx) * Math.sin(a) + (y - cy) * Math.cos(a)
        ]);
const rotAbout = (q, a, c)=>rotPts([
        q
    ], a, c[0], c[1])[0];
const lerp2 = (a, b, t)=>[
        a[0] + (b[0] - a[0]) * t,
        a[1] + (b[1] - a[1]) * t
    ];
const curve = (a, k, b, n = 10)=>{
    const c = [
        2 * k[0] - (a[0] + b[0]) / 2,
        2 * k[1] - (a[1] + b[1]) / 2
    ], out = [];
    for(let i = 0; i <= n; i++){
        const t = i / n, s = 1 - t;
        out.push([
            s * s * a[0] + 2 * s * t * c[0] + t * t * b[0],
            s * s * a[1] + 2 * s * t * c[1] + t * t * b[1]
        ]);
    }
    return out;
};
export const RIFLEMAN = {
    jacket: "#357650",
    pants: "#3d4440",
    boots: INK,
    hat: "shako",
    belt: "#f1efe6",
    buttons: "#d9dde0",
    rifle: true
};
export const OFFICER = {
    ...RIFLEMAN,
    hat: "shako_tall",
    buttons: "#e8c45a",
    sash: "#c0353a",
    sword: true,
    moustache: "#4a3020",
    rifle: false,
    belt: null,
    build: "stout"
};
export const KID = {
    jacket: "#f08a2c",
    pants: "#3b5b9a",
    boots: "#f4f1ea",
    hat: "cap",
    cap: "#e2453c",
    build: "kid"
};
export const PARENT = {
    jacket: "#7b5ac9",
    pants: "#3b3f52",
    boots: "#5a3b2a",
    hat: "hair",
    hair: "#5a3b2a"
};
export const SKINS = [
    SKIN,
    "#f5c9a0",
    "#ecd0b6",
    "#c99067"
];
export const soldier = (v = 0, extra = {})=>{
    const o = {
        ...RIFLEMAN,
        skin: SKINS[v % 4]
    };
    if (v % 4 === 1) o.moustache = "#4a3426";
    if (v % 4 === 3) o.moustache = "#2a201a";
    return {
        ...o,
        ...extra
    };
};
export const townsfolk = (v = 0)=>{
    const coats = [
        "#3f6fb5",
        "#8c3b4a",
        "#5d7a3a",
        "#b5653f",
        "#2f5f6a",
        "#7b5ac9"
    ];
    const o = {
        jacket: coats[v % 6],
        pants: "#3b3f52",
        boots: "#4a3426",
        skin: SKINS[v % 4]
    };
    return v % 2 ? {
        ...o,
        hat: "bonnet",
        dress: [
            "#d9a441",
            "#c25a7a",
            "#5a8fc2"
        ][v % 3]
    } : {
        ...o,
        hat: "tophat"
    };
};
export class Pen {
    g;
    ol = 12;
    rot = null;
    constructor(g){
        this.g = g;
    }
    P(x, y) {
        if (!this.rot) return [
            x,
            y
        ];
        const r = this.rot, a = r[0], cx = r[1], cy = r[2], dx = r.length > 3 ? r[3] : 0, dy = r.length > 4 ? r[4] : 0, c = Math.cos(a), s = Math.sin(a);
        return [
            cx + (x - cx) * c - (y - cy) * s + dx,
            cy + (x - cx) * s + (y - cy) * c + dy
        ];
    }
    path(pts, close) {
        const g = this.g;
        g.beginPath();
        pts.forEach((p, i)=>{
            const [x, y] = this.P(p[0], p[1]);
            if (i) g.lineTo(x, y);
            else g.moveTo(x, y);
        });
        if (close) g.closePath();
    }
    poly(pts, fill, ol) {
        const g = this.g, w = ol ?? this.ol;
        this.path(pts, true);
        if (fill) {
            g.fillStyle = fill;
            g.fill();
        }
        if (w) {
            g.lineWidth = w;
            g.strokeStyle = INK;
            g.lineJoin = "round";
            g.stroke();
        }
    }
    ell(cx, cy, rx, ry, fill, ol, a0 = 0, a1 = 360, rot = 0) {
        this.poly(ellPts(cx, cy, rx, ry, a0, a1, rot), fill, ol);
    }
    line(pts, fill, w, ink = true) {
        const g = this.g;
        g.lineCap = "round";
        g.lineJoin = "round";
        if (ink) {
            this.path(pts, false);
            g.strokeStyle = INK;
            g.lineWidth = w + 2 * this.ol * 0.9;
            g.stroke();
        }
        this.path(pts, false);
        g.strokeStyle = fill;
        g.lineWidth = w;
        g.stroke();
    }
    stroke(pts, w, fill = INK) {
        const g = this.g;
        g.lineCap = "round";
        g.lineJoin = "round";
        this.path(pts, false);
        g.strokeStyle = fill;
        g.lineWidth = w;
        g.stroke();
    }
    arc(cx, cy, rx, ry, a0, a1, w, fill = INK) {
        const pts = [];
        for(let i = 0; i <= 24; i++)pts.push([
            cx + rx * Math.cos(rad(a0 + (a1 - a0) * i / 24)),
            cy + ry * Math.sin(rad(a0 + (a1 - a0) * i / 24))
        ]);
        this.stroke(pts, w, fill);
    }
    dot(cx, cy, r, fill = INK) {
        const [x, y] = this.P(cx, cy);
        this.g.beginPath();
        this.g.arc(x, y, r, 0, Math.PI * 2);
        this.g.fillStyle = fill;
        this.g.fill();
    }
    clip(pts, fn) {
        const g = this.g;
        g.save();
        this.path(pts, true);
        g.clip();
        fn();
        g.restore();
    }
    shadedFill(pts, base, shadow, light, R, shift = 0.45, r0 = 1.05, r1 = 1.25) {
        const g = this.g, n = pts.length;
        let cx = 0, cy = 0;
        for (const [x, y] of pts){
            cx += x / n;
            cy += y / n;
        }
        const [gx, gy] = this.P(cx + Math.cos(light) * shift * R, cy + Math.sin(light) * shift * R);
        const gr = g.createRadialGradient(gx, gy, 0, gx, gy, r1 * R);
        gr.addColorStop(0, base);
        gr.addColorStop(r0 / r1, base);
        gr.addColorStop(1, shadow);
        this.path(pts, true);
        g.fillStyle = gr;
        g.fill();
    }
    gradFill(pts, base, shadow, light, flat = 0.22) {
        const g = this.g, dx = Math.cos(light), dy = Math.sin(light), n = pts.length;
        let cx = 0, cy = 0, lo = Infinity, hi = -Infinity;
        for (const [x, y] of pts){
            cx += x / n;
            cy += y / n;
            const d = x * dx + y * dy;
            lo = Math.min(lo, d);
            hi = Math.max(hi, d);
        }
        const dc = cx * dx + cy * dy;
        const [ax, ay] = this.P(cx + dx * (hi - dc), cy + dy * (hi - dc)), [bx, by] = this.P(cx + dx * (lo - dc), cy + dy * (lo - dc));
        const gr = g.createLinearGradient(ax, ay, bx, by);
        gr.addColorStop(0, base);
        gr.addColorStop(flat, base);
        gr.addColorStop(1, shadow);
        this.path(pts, true);
        g.fillStyle = gr;
        g.fill();
    }
    inkRing(pts, w0, thick, k = 0.45, col = INK) {
        const n = pts.length;
        let cx = 0, cy = 0;
        for (const [x, y] of pts){
            cx += x / n;
            cy += y / n;
        }
        const out = [], inn = [];
        pts.forEach((q, i)=>{
            const a = pts[(i + n - 1) % n], b = pts[(i + 1) % n];
            let nx = b[1] - a[1], ny = a[0] - b[0];
            const l = Math.hypot(nx, ny) || 1;
            nx /= l;
            ny /= l;
            const h = 0.5 * w0 * (1 + k * Math.cos(Math.atan2(q[1] - cy, q[0] - cx) - thick));
            out.push([
                q[0] + nx * h,
                q[1] + ny * h
            ]);
            inn.push([
                q[0] - nx * h,
                q[1] - ny * h
            ]);
        });
        const g = this.g;
        const trace = (r)=>{
            r.forEach(([x0, y0], i)=>{
                const [x, y] = this.P(x0, y0);
                if (i) g.lineTo(x, y);
                else g.moveTo(x, y);
            });
            g.closePath();
        };
        g.beginPath();
        trace(out);
        trace(inn.reverse());
        g.fillStyle = col;
        g.fill("evenodd");
    }
    band(pts, fill, w, rim, cap = "butt") {
        const g = this.g;
        g.lineCap = cap;
        g.lineJoin = "round";
        this.path(pts, false);
        g.strokeStyle = INK;
        g.lineWidth = w + 2 * rim;
        g.stroke();
        this.path(pts, false);
        g.strokeStyle = fill;
        g.lineWidth = w;
        g.stroke();
        g.lineCap = "round";
    }
}
const ellPts = (cx, cy, rx, ry, a0 = 0, a1 = 360, rot = 0, n = 48)=>{
    const r = rad(rot), pts = [];
    for(let i = 0; i <= n; i++){
        const a = rad(a0 + (a1 - a0) * i / n), x = rx * Math.cos(a), y = ry * Math.sin(a);
        pts.push([
            cx + x * Math.cos(r) - y * Math.sin(r),
            cy + x * Math.sin(r) + y * Math.cos(r)
        ]);
    }
    return pts;
};
const rrect = (x0, y0, x1, y1, r, n = 8)=>{
    const pts = [];
    for (const [cx, cy, a] of [
        [
            x1 - r,
            y0 + r,
            -90
        ],
        [
            x1 - r,
            y1 - r,
            0
        ],
        [
            x0 + r,
            y1 - r,
            90
        ],
        [
            x0 + r,
            y0 + r,
            180
        ]
    ])for(let i = 0; i <= n; i++)pts.push([
        cx + r * Math.cos(rad(a + 90 * i / n)),
        cy + r * Math.sin(rad(a + 90 * i / n))
    ]);
    return pts;
};
const taper = (p, a, b, wa, wb, col = INK)=>{
    const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, nx = -dy / l, ny = dx / l;
    p.poly([
        [
            a[0] + nx * wa / 2,
            a[1] + ny * wa / 2
        ],
        [
            b[0] + nx * wb / 2,
            b[1] + ny * wb / 2
        ],
        [
            b[0] - nx * wb / 2,
            b[1] - ny * wb / 2
        ],
        [
            a[0] - nx * wa / 2,
            a[1] - ny * wa / 2
        ]
    ], col, 0);
    p.dot(a[0], a[1], wa / 2, col);
    p.dot(b[0], b[1], wb / 2, col);
};
export const blobPts = (cx, cy, B, n = 72)=>{
    const ph = [
        rnd(B.seed, 11),
        rnd(B.seed, 12),
        rnd(B.seed, 13)
    ].map((v)=>v * Math.PI * 2);
    const pts = [];
    for(let i = 0; i < n; i++){
        const t = i / n * Math.PI * 2, c = Math.cos(t), s = Math.sin(t), e = 2 / (s < 0 ? B.nTop : B.nBot);
        let X = Math.sign(c) * Math.abs(c) ** e;
        const Y = Math.sign(s) * Math.abs(s) ** e;
        X *= (1 + B.egg * Y) * (1 + B.asym * Math.sign(X));
        const r = 1 + B.noise * (Math.cos(2 * t + ph[0]) + 0.7 * Math.cos(3 * t + ph[1]) + 0.5 * Math.cos(4 * t + ph[2]));
        const x = B.a * X * r, y = B.b * Y * r;
        pts.push([
            cx + x * Math.cos(B.rot) - y * Math.sin(B.rot),
            cy + x * Math.sin(B.rot) + y * Math.cos(B.rot)
        ]);
    }
    return pts;
};
export const headBlob = (seed, a = 118, facing = 0)=>({
        a,
        b: a * (0.94 + 0.08 * (rnd(seed, 1) - 0.5)),
        nTop: 1.75 + 0.3 * (rnd(seed, 2) - 0.5),
        nBot: 2.3 + 0.3 * (rnd(seed, 3) - 0.5),
        egg: -0.12 + 0.06 * (rnd(seed, 4) - 0.5),
        asym: (0.06 + 0.04 * rnd(seed, 5)) * (facing || (rnd(seed, 6) < 0.5 ? -1 : 1)),
        rot: rad(8 * (rnd(seed, 7) - 0.5)),
        noise: 0.008,
        seed
    });
export const thickAngle = (light)=>Math.atan2(-Math.sin(light) + 0.8, -Math.cos(light));
const DEF_LIGHT = rad(-120);
const FACE = {
    neutral: {
        eye: [
            "lid",
            "lid"
        ],
        brow: [
            0,
            -1
        ],
        mouth: "dash"
    },
    stern: {
        eye: [
            "lid",
            "lid"
        ],
        brow: [
            3,
            -2
        ],
        mouth: "frown"
    },
    grin: {
        eye: [
            "happy",
            "happy"
        ],
        brow: [
            -3,
            -3
        ],
        mouth: "grin"
    },
    laugh: {
        eye: [
            "squeeze",
            "squeeze"
        ],
        brow: [
            -4,
            -4
        ],
        mouth: "laugh"
    },
    whistle: {
        eye: [
            "dash",
            "dash"
        ],
        brow: [
            -2,
            -4
        ],
        mouth: "o"
    },
    nervous: {
        eye: [
            "small",
            "small"
        ],
        brow: [
            -3,
            2
        ],
        mouth: "wave"
    },
    shock: {
        eye: [
            "shock",
            "shock"
        ],
        brow: [
            -7,
            -6
        ],
        mouth: "O"
    },
    relief: {
        eye: [
            "happy",
            "happy"
        ],
        brow: [
            -2,
            1
        ],
        mouth: "smileWide"
    },
    relief_open: {
        eye: [
            "happy",
            "happy"
        ],
        brow: [
            -2,
            1
        ],
        mouth: "grin"
    },
    dazed: {
        eye: [
            "spiral",
            "spiral"
        ],
        brow: [
            -3,
            2
        ],
        mouth: "wave"
    },
    pained: {
        eye: [
            "squeeze",
            "lid"
        ],
        brow: [
            -3,
            2
        ],
        mouth: "teeth"
    },
    smile: {
        eye: [
            "dot",
            "dot"
        ],
        brow: [
            0,
            -1
        ],
        mouth: "smirk"
    },
    smile_closed: {
        eye: [
            "happy",
            "happy"
        ],
        brow: [
            0,
            -1
        ],
        mouth: "smile"
    },
    lick: {
        eye: [
            "dot",
            "dot"
        ],
        brow: [
            0,
            -1
        ],
        mouth: "lick"
    }
};
const halfLid = (k)=>k === "dot" || k === "small" ? "lid" : k === "lid" ? "slit" : k === "shock" ? "shockHalf" : k;
const eyeKind = (k, lid)=>lid >= 1 && k !== "happy" && k !== "squeeze" && k !== "spiral" ? "dash" : lid > 0 ? halfLid(k) : k;
const lidOf = (b)=>b === true ? 1 : Number(b) || 0;
const eye = (p, kind, x, ey, u, side, look, skin)=>{
    const lx = x + look * 3 * u, lw = 3.8 * u;
    switch(kind){
        case "dot":
            p.ell(lx, ey, 3.8 * u, 5.5 * u, INK, 0);
            break;
        case "small":
            p.ell(lx, ey, 3 * u, 4.4 * u, INK, 0);
            break;
        case "lid":
            p.ell(lx, ey - u, 7 * u, 6 * u, INK, 0, 0, 180);
            p.stroke([
                [
                    x - 9 * u,
                    ey - u
                ],
                [
                    x + 9 * u,
                    ey - u
                ]
            ], lw);
            break;
        case "slit":
            p.ell(lx, ey, 7 * u, 2.6 * u, INK, 0, 0, 180);
            p.stroke([
                [
                    x - 9 * u,
                    ey
                ],
                [
                    x + 9 * u,
                    ey
                ]
            ], lw);
            break;
        case "happy":
            p.arc(x, ey + 3 * u, 8 * u, 6 * u, 200, 340, lw);
            break;
        case "dash":
            p.stroke([
                [
                    x - 8.5 * u,
                    ey
                ],
                [
                    x + 8.5 * u,
                    ey
                ]
            ], lw);
            break;
        case "squeeze":
            p.stroke([
                [
                    x + 6 * u * side,
                    ey - 5 * u
                ],
                [
                    x - 6 * u * side,
                    ey
                ],
                [
                    x + 6 * u * side,
                    ey + 5 * u
                ]
            ], lw);
            break;
        case "shock":
        case "shockHalf":
            p.ell(x, ey, 11 * u, 11 * u, WHITE, 2.6 * u);
            p.dot(lx - side * 1.5 * u, ey + 1.5 * u, 3 * u);
            if (kind === "shockHalf") {
                p.ell(x, ey, 11 * u, 11 * u, skin, 0, 180, 360);
                p.stroke([
                    [
                        x - 11 * u,
                        ey
                    ],
                    [
                        x + 11 * u,
                        ey
                    ]
                ], 2.6 * u);
            }
            break;
        default:
            {
                const s = [];
                for(let t = 1; t < 15; t++)s.push([
                    x + Math.cos(t * 0.9) * t * 0.55 * u,
                    ey + Math.sin(t * 0.9) * t * 0.55 * u
                ]);
                p.stroke(s, 2.4 * u);
            }
    }
};
const dmouth = (p, mx, y, rx, ry, u, tongue = false)=>{
    p.ell(mx, y, rx, ry, MOUTH, 0, 0, 180);
    p.clip([
        [
            mx - rx,
            y
        ],
        [
            mx + rx,
            y
        ],
        [
            mx + rx,
            y + 3 * u
        ],
        [
            mx - rx,
            y + 3 * u
        ]
    ], ()=>p.ell(mx, y, rx, ry, WHITE, 0, 0, 180));
    if (tongue) p.ell(mx + 2 * u, y + 0.62 * ry, 0.4 * rx, 0.28 * ry, TONGUE, 0);
    p.ell(mx, y, rx, ry, null, 3 * u, 0, 180);
};
const mouth = (p, kind, mx, my, u, k = 1)=>{
    const mw = 4 * u;
    switch(kind){
        case "dash":
            p.stroke([
                [
                    mx - 5.5 * u * k,
                    my
                ],
                [
                    mx + 5.5 * u * k,
                    my - 0.8 * u
                ]
            ], mw);
            break;
        case "frown":
            p.arc(mx, my + 3 * u, 6.5 * u * k, 3.5 * u, 200, 340, mw);
            break;
        case "smirk":
            p.arc(mx + u, my - 3 * u, 7 * u * k, 4 * u, 10, 150, mw);
            break;
        case "smile":
            p.arc(mx, my - 3 * u, 8 * u * k, 4.5 * u, 20, 160, mw);
            break;
        case "smileWide":
            p.arc(mx, my - 4 * u, 11 * u * k, 6 * u, 15, 165, mw);
            break;
        case "grin":
            dmouth(p, mx, my - u, 12 * u * k, 8 * u, u);
            break;
        case "laugh":
            dmouth(p, mx, my, 16 * u * k, 11 * u, u, true);
            break;
        case "o":
            p.ell(mx + 4 * u, my, 3.5 * u, 4 * u, MOUTH, 2.8 * u);
            break;
        case "O":
            p.ell(mx, my + 2 * u, 9 * u * k, 11 * u, MOUTH, 3.2 * u);
            break;
        case "wave":
            {
                const s = [];
                for(let i = 0; i <= 12; i++)s.push([
                    mx - 9 * u * k + i * 1.5 * u * k,
                    my + 1.5 * u * Math.sin(i * 1.3)
                ]);
                p.stroke(s, 3 * u);
                break;
            }
        case "teeth":
            p.poly([
                [
                    mx - 12 * u * k,
                    my - 4 * u
                ],
                [
                    mx + 12 * u * k,
                    my - 4 * u
                ],
                [
                    mx + 11 * u * k,
                    my + 4 * u
                ],
                [
                    mx - 11 * u * k,
                    my + 4 * u
                ]
            ], WHITE, 3 * u);
            for (const j of [
                -1,
                0,
                1
            ])p.stroke([
                [
                    mx + j * 6 * u * k,
                    my - 4 * u
                ],
                [
                    mx + j * 6 * u * k,
                    my + 4 * u
                ]
            ], 1.5 * u);
            break;
        case "lick":
            p.arc(mx, my - 3 * u, 8 * u * k, 4.5 * u, 20, 160, mw);
            p.ell(mx + 6 * u * k, my + 3 * u, 3.6 * u, 4.6 * u, TONGUE, 2.4 * u);
            break;
    }
};
const faceFront = (p, cx, cy, W, expr, facing, look, lid, brim, skin, moustache, stout = false)=>{
    const u = W / 100, F = (FACE[expr] || (console.warn("unknown expr "+expr+" -> neutral"), FACE.neutral)), fx = cx + 7 * u * facing;
    const ex = (F.eye[0] === "shock" ? 12 : 13) * u, ey = cy;
    for (const side of [
        -1,
        1
    ]){
        const x = fx + side * ex;
        const kind = eyeKind(F.eye[(facing ? side === facing : side > 0) ? 1 : 0], lid);
        eye(p, kind, x, ey, u, side, look, skin);
        const [dI, dO] = F.brow, by = ey - (brim ? 17 : 20) * u;
        if (kind === "shock" || kind === "shockHalf") p.arc(x, by - 6 * u, 9 * u, 3 * u, 200, 340, 4 * u);
        else taper(p, [
            x - side * 8.5 * u,
            by + dI * u
        ], [
            x + side * 8.5 * u,
            by + dO * u
        ], 5 * u, 2.5 * u);
    }
    const mx = cx + 8 * u * facing, my = cy + 20 * u;
    mouth(p, F.mouth, mx, my, u);
    if (moustache) for (const s of [
        -1,
        1
    ])taper(p, [
        mx + s * 1.5 * u,
        cy + 12.5 * u
    ], [
        mx + s * (stout ? 19 : 15) * u,
        cy + (stout ? 10.5 : 15) * u
    ], stout ? 5.5 * u : 4.5 * u, 1.6 * u, moustache);
    if (expr === "nervous") p.ell(cx + 40 * u * (facing || 1), cy - 22 * u, 3 * u, 5 * u, "#9fd4ff", 2 * u);
};
const faceSide = (p, hx, hy, W, expr, lid, brim, skin, moustache, stout = false)=>{
    const u = W / 100, F = (FACE[expr] || (console.warn("unknown expr "+expr+" -> neutral"), FACE.neutral)), ex = hx + 27 * u, ey = hy;
    const kind = eyeKind(F.eye[1], lid);
    eye(p, kind, ex, ey, u, 1, 0.6, skin);
    const by = ey - (brim ? 17 : 20) * u, [dI, dO] = F.brow;
    if (kind === "shock" || kind === "shockHalf") p.arc(ex, by - 6 * u, 9 * u, 3 * u, 200, 340, 4 * u);
    else taper(p, [
        ex + 8 * u,
        by + dI * u
    ], [
        ex - 7 * u,
        by - u + dO * u
    ], 5 * u, 2.5 * u);
    p.stroke([
        [
            hx + 44 * u,
            hy + 4 * u
        ],
        [
            hx + 47.5 * u,
            hy + 9 * u
        ],
        [
            hx + 43 * u,
            hy + 10 * u
        ]
    ], 3 * u);
    mouth(p, F.mouth, hx + 33 * u, hy + 21 * u, u, 0.62);
    if (moustache) taper(p, [
        hx + 41 * u,
        hy + 13.5 * u
    ], [
        hx + 25 * u,
        hy + (stout ? 11.5 : 16) * u
    ], stout ? 5.5 * u : 4.5 * u, 1.6 * u, moustache);
    if (expr === "nervous") p.ell(hx - 30 * u, hy - 24 * u, 3 * u, 5 * u, "#9fd4ff", 2 * u);
};
const BONNET = "#e9cf8f", BONNET_BRIM = "#d6b46a";
const hatBehind = (p, o, H, cx, hc, light, thick, ow, side)=>{
    if (o.hat !== "bonnet") return;
    const bb = blobPts(cx - (side ? 12 : 0) * (H.a / 50), hc - 0.07 * 2 * H.b, {
        ...H,
        a: H.a * 1.17,
        b: H.b * 1.13,
        asym: 0,
        egg: 0.04,
        seed: H.seed + 3
    });
    p.shadedFill(bb, BONNET, mul(BONNET, SH_CLOTH), light, H.a * 1.17);
    p.inkRing(bb, ow * 0.85, thick);
};
const hatOn = (p, o, hp, H, cx, hc, light, seed, facing, side)=>{
    const W = 2 * H.a, HH = 2 * H.b, u = W / 100, crown = hc - H.b, ow = 0.85 * 5 * u;
    const a = H.rot + rad(4 * (rnd(seed, 20) - 0.5));
    const R = (pts)=>rotPts(pts, a, cx, hc);
    const sag = (yb, wb)=>{
        const base = [];
        for(let i = 0; i <= 12; i++){
            const t = i / 12;
            base.push([
                cx + wb * (2 * t - 1),
                yb + 3 * u * (1 - (2 * t - 1) ** 2)
            ]);
        }
        return base;
    };
    if (o.hat === "shako" || o.hat === "shako_tall") {
        const tall = o.hat === "shako_tall", yb = crown + 0.25 * HH, ht = (tall ? 0.66 : 0.56) * HH, wb = 46 * u, wt = 52 * u;
        const body = R([
            ...sag(yb, wb).reverse(),
            [
                cx - wt,
                yb - ht
            ],
            [
                cx + wt,
                yb - ht
            ]
        ]);
        p.shadedFill(body, "#3a3d47", "#24262d", light, wt, 0.4);
        if (tall) p.clip(body, ()=>p.band(R([
                [
                    cx - wt - 5 * u,
                    yb - ht + 0.07 * HH
                ],
                [
                    cx + wt + 5 * u,
                    yb - ht + 0.07 * HH
                ]
            ]), "#e8c45a", 0.06 * HH, 1.5 * u));
        p.poly(body, null, ow);
        const deg = a * 180 / Math.PI;
        if (side) {
            p.poly(R([
                [
                    cx + 36 * u,
                    yb - 1 * u
                ],
                [
                    cx + 60 * u,
                    yb + 8 * u
                ],
                [
                    cx + 34 * u,
                    yb + 6 * u
                ]
            ]), "#16171b", 2.5 * u);
            const [tx, ty] = R([
                [
                    cx + 24 * u,
                    yb - ht - 6 * u
                ]
            ])[0];
            p.ell(tx, ty, 7 * u, 7 * u, "#2b7a4b", 2.5 * u);
        } else {
            const [px, py] = R([
                [
                    cx + 3 * u * facing,
                    yb + 3 * u
                ]
            ])[0];
            p.ell(px, py, 34 * u, 0.045 * HH, "#16171b", 2.5 * u, 0, 180, deg);
            const [bx, by] = R([
                [
                    cx,
                    yb - 0.45 * ht
                ]
            ])[0];
            p.ell(bx, by, 7 * u, 6 * u, tall ? "#e8c45a" : "#c9ccd2", 2 * u, 0, 360, deg);
            p.arc(bx, by, 3.5 * u, 2.8 * u, 200, 500, 1.6 * u);
            const [tx, ty] = R([
                [
                    cx,
                    yb - ht - 6 * u
                ]
            ])[0];
            p.ell(tx, ty, 7 * u, 7 * u, "#2b7a4b", 2.5 * u);
        }
    } else if (o.hat === "cap" || o.hat === "hair") {
        const cut = crown + (o.hat === "cap" ? 0.3 : 0.42) * HH;
        const keep = (x, y)=>y < cut || side && o.hat === "hair" && x < cx - 6 * u && y < hc + 0.42 * H.b;
        const n = hp.length, startIdx = Math.max(0, hp.findIndex(([x, y], i)=>keep(x, y) && !keep(hp[(i + n - 1) % n][0], hp[(i + n - 1) % n][1])));
        const arc = [
            ...hp.slice(startIdx),
            ...hp.slice(0, startIdx)
        ].filter(([x, y])=>keep(x, y)).map(([x, y])=>[
                cx + (x - cx) * 1.03,
                hc + (y - hc) * 1.03
            ]);
        if (arc.length < 3) return;
        if (o.hat === "hair") {
            const [x0, y0] = arc[arc.length - 1], [x1, y1] = arc[0];
            for(let i = 1; i < 6; i++)arc.push([
                x0 + (x1 - x0) * i / 6,
                y0 + (y1 - y0) * i / 6 + (i % 2 ? 4 * u : 0)
            ]);
        }
        const col = o.hat === "cap" ? o.cap : o.hair;
        p.shadedFill(arc, col, mul(col, SH_FELT), light, H.a, 0.35);
        p.poly(arc, null, ow);
        if (o.hat === "hair") {
            const s = side ? -1 : facing || 1;
            p.stroke([
                [
                    cx + s * 10 * u,
                    cut - 30 * u
                ],
                [
                    cx + s * 2 * u,
                    cut - 12 * u
                ]
            ], 1.2 * u);
        }
        if (o.hat === "cap") {
            const deg = a * 180 / Math.PI;
            if (side) p.poly(R([
                [
                    cx + 40 * u,
                    cut - 2 * u
                ],
                [
                    cx + 74 * u,
                    cut + 4 * u
                ],
                [
                    cx + 40 * u,
                    cut + 6 * u
                ]
            ]), shade(col, 0.8), ow);
            else {
                const s = facing || (rnd(seed, 21) < 0.5 ? -1 : 1), [px, py] = R([
                    [
                        cx + s * 4 * u,
                        cut + 1.5 * u
                    ]
                ])[0];
                p.ell(px, py, 32 * u, 0.06 * HH, shade(col, 0.8), ow, 0, 180, deg);
            }
        }
    } else if (o.hat === "tophat") {
        const yb = crown + 0.22 * HH, ht = 0.8 * HH, wb = 0.31 * W, wt = 0.33 * W, col = "#2e2a36";
        const body = R([
            ...sag(yb, wb).reverse(),
            [
                cx - wt,
                yb - ht
            ],
            [
                cx + wt,
                yb - ht
            ]
        ]);
        p.shadedFill(body, col, mul(col, SH_FELT), light, wt, 0.4);
        p.clip(body, ()=>p.band(R([
                [
                    cx - wt - 4 * u,
                    yb - 0.13 * HH
                ],
                [
                    cx + wt + 4 * u,
                    yb - 0.13 * HH
                ]
            ]), shade(o.jacket, 0.9), 0.14 * HH, 0.8 * u));
        p.poly(body, null, ow);
        const [bx, by] = R([
            [
                cx,
                yb + 1 * u
            ]
        ])[0];
        p.ell(bx, by, 0.45 * W, 0.05 * HH, "#1d1b22", ow, 0, 360, a * 180 / Math.PI);
    } else if (o.hat === "bonnet") {
        const [bx, by] = R([
            [
                cx + (side ? 6 * u : 0),
                crown + 0.16 * HH
            ]
        ])[0];
        p.arc(bx, by, 0.5 * W, 0.2 * HH, 200, 340, 7 * u, BONNET_BRIM);
        p.arc(bx, by, 0.5 * W + 3.5 * u, 0.2 * HH + 3.5 * u, 200, 340, 1.2 * u);
        const cy = hc + H.b * 0.98;
        p.stroke([
            [
                cx - 14 * u,
                cy - 4 * u
            ],
            [
                cx,
                cy + 2 * u
            ],
            [
                cx + 14 * u,
                cy - 4 * u
            ]
        ], 2 * u, BONNET_BRIM);
    }
};
const BUILD = {
    adult: {
        a: 118,
        torso: 1.1,
        legs: 1.4,
        tw: 0.8
    },
    stout: {
        a: 118,
        torso: 1.15,
        legs: 1.32,
        tw: 0.92
    },
    kid: {
        a: 112,
        torso: 0.85,
        legs: 1.0,
        tw: 0.72
    }
};
const footStroke = (p, a, b, w, col)=>{
    if (col !== INK) p.stroke([
        a,
        b
    ], w + 3, INK);
    p.stroke([
        a,
        b
    ], w, col);
};
export const bodyFront = (p, o, opts)=>{
    const { phase = 0, expr = "neutral", mode = "march", look = 0, blink = false, lift = 60, prop = null, tilt = 0, headTilt = 0, wave, light = DEF_LIGHT, facing = 0, seed = 1 } = opts;
    const Bd = BUILD[o.build ?? "adult"], skin = o.skin ?? SKIN, two = Math.PI * 2, lid = lidOf(blink);
    const H = headBlob(seed, Bd.a, facing), W = 2 * H.a, HH = 2 * H.b, u = W / 100;
    const tall = (1 + Bd.torso + Bd.legs) * HH, sole = 975;
    const bob = mode === "march" ? 0.025 * tall * Math.cos(2 * two * phase) : mode === "stroll" ? 0.015 * tall * Math.cos(2 * two * phase) : 0;
    const torsoBot = mode === "sit" ? sole - 0.2 * HH : sole - Bd.legs * HH + bob;
    const chin = torsoBot - Bd.torso * HH, hc = chin - H.b, crown = hc - H.b, hipY = torsoBot - 0.12 * HH;
    const thick = thickAngle(light), ow = 5 * u;
    const legCol = mix(o.pants, INK, 0.55), armCol = mix(o.jacket, INK, 0.5), footCol = o.boots;
    const legW = 5.8 * u, footW = 7.5 * u;
    p.rot = null;
    if (mode === "sit") {
        for (const side of [
            -1,
            1
        ]){
            const h = [
                300 + side * 15 * u,
                hipY
            ], k = [
                300 + side * 36 * u,
                hipY + 0.2 * HH
            ], f = [
                300 + side * 44 * u,
                sole - 8 * u
            ];
            p.stroke(curve(h, k, f), legW, legCol);
            footStroke(p, [
                f[0] - side * 2 * u,
                f[1]
            ], [
                f[0] + side * 12 * u,
                f[1] - 5 * u
            ], footW, footCol);
        }
    } else if (mode === "fall") {
        const legs = [
            [
                [
                    300 - 15 * u,
                    hipY
                ],
                [
                    300 - 46 * u,
                    hipY + 0.5 * HH
                ],
                [
                    300 - 70 * u,
                    hipY + 0.72 * HH
                ]
            ],
            [
                [
                    300 + 15 * u,
                    hipY
                ],
                [
                    300 + 50 * u,
                    hipY + 0.45 * HH
                ],
                [
                    300 + 76 * u,
                    hipY + 0.22 * HH
                ]
            ]
        ];
        legs.forEach(([h, k, f], i)=>{
            p.stroke(curve(h, k, f), legW, legCol);
            footStroke(p, f, [
                f[0] + (i ? 14 : -14) * u,
                f[1] + (i ? -6 : 4) * u
            ], footW, footCol);
        });
    } else if (o.dress) {
        for (const side of [
            -1,
            1
        ]){
            const fx = 300 + side * 12 * u, fy = sole - 4 * u;
            p.stroke([
                [
                    fx,
                    sole - 0.4 * HH
                ],
                [
                    fx + side * u,
                    fy
                ]
            ], legW, legCol);
            footStroke(p, [
                fx - side * 3 * u,
                fy
            ], [
                fx + side * 12 * u,
                fy + u
            ], footW, footCol);
        }
    } else {
        const L = mode === "march" ? lift * 1.25 : mode === "stroll" ? lift * 0.55 : 0;
        for (const [side, ph] of [
            [
                -1,
                0
            ],
            [
                1,
                0.5
            ]
        ]){
            const up = Math.max(0, Math.sin(two * (phase + ph))) * L;
            const hx = 300 + side * 15 * u, fx = 300 + side * 22 * u, fy = sole - 4 * u - up;
            const k = [
                (hx + fx) / 2 + side * (1.5 * u + up * 0.16),
                (hipY + fy) / 2 - up * 0.08
            ];
            p.stroke(curve([
                hx,
                hipY
            ], k, [
                fx,
                fy
            ]), legW, legCol);
            footStroke(p, [
                fx - side * 3 * u,
                fy
            ], [
                fx + side * 13 * u,
                fy + 0.5 * u
            ], footW, footCol);
        }
    }
    const sway = mode === "march" ? 1.6 * Math.sin(two * phase) : mode === "stroll" ? 1.0 * Math.sin(two * phase) : 0;
    const A = tilt + sway;
    p.rot = A ? [
        rad(A),
        300,
        hipY
    ] : null;
    const dress = !!o.dress && mode !== "sit" && mode !== "fall";
    const T = {
        a: Bd.tw / 2 * W / 1.06,
        b: 0.5 * (torsoBot - (chin - 0.25 * HH)),
        nTop: 2.2,
        nBot: 2.6,
        egg: o.build === "stout" ? 0.17 : 0.12,
        asym: 0.04 * facing,
        rot: 0,
        noise: 0.006,
        seed: seed + 7
    };
    const tcx = 300 + 3 * u * facing, tcy = torsoBot - T.b, tp = blobPts(tcx, tcy, T);
    const sh = (side)=>[
            tcx + side * 0.85 * T.a,
            chin + 0.12 * HH
        ];
    const hang = (side, fwd)=>{
        const S = sh(side), ex = tcx + side * (1.12 * T.a + 4 * u);
        const hx = ex + side * 3 * u - side * 6 * u * Math.max(0, fwd) + side * 4 * u * Math.max(0, -fwd);
        return [
            S,
            [
                ex,
                S[1] + 0.48 * HH
            ],
            [
                hx,
                chin + 1.04 * HH - Math.abs(fwd) * 9 * u
            ]
        ];
    };
    const sw = mode === "march" || mode === "stroll" ? Math.sin(two * phase) : 0;
    const R0 = [
        300 + 47 * u,
        torsoBot + 0.12 * HH
    ], R1 = [
        300 + 64 * u,
        crown - 0.32 * HH
    ];
    const rifle = !!o.rifle && (mode === "march" || mode === "stand" || mode === "stroll");
    const arms = [];
    if (mode === "sit") for (const side of [
        -1,
        1
    ])arms.push({
        pts: [
            sh(side),
            [
                tcx + side * (1.1 * T.a + 6 * u),
                sh(side)[1] + 0.4 * HH
            ],
            [
                tcx + side * (1.2 * T.a + 10 * u),
                torsoBot + 0.04 * HH
            ]
        ],
        front: false
    });
    else if (mode === "fall") for (const side of [
        -1,
        1
    ])arms.push({
        pts: [
            sh(side),
            [
                tcx + side * (1.15 * T.a + 12 * u),
                sh(side)[1] - 0.25 * HH
            ],
            [
                tcx + side * (1.3 * T.a + 24 * u),
                sh(side)[1] - 0.68 * HH
            ]
        ],
        front: false
    });
    else {
        arms.push({
            pts: prop === "shako" ? hang(-1, 0) : hang(-1, -sw),
            front: false
        });
        if (rifle) {
            const G = lerp2(R0, R1, 0.1);
            arms.push({
                pts: [
                    sh(1),
                    [
                        tcx + 1.12 * T.a + 5 * u,
                        sh(1)[1] + 0.45 * HH
                    ],
                    G
                ],
                front: false
            });
        } else if (wave !== undefined) {
            const S = sh(1);
            arms.push({
                pts: [
                    S,
                    [
                        tcx + 1.1 * T.a + 10 * u + 3 * u * wave,
                        S[1] - 0.22 * HH
                    ],
                    [
                        tcx + 1.18 * T.a + 16 * u + 12 * u * wave,
                        S[1] - 0.6 * HH
                    ]
                ],
                front: false
            });
        } else if (prop === "icecream") {
            const S = sh(1);
            arms.push({
                pts: [
                    S,
                    [
                        tcx + 1.05 * T.a + 4 * u,
                        S[1] + 0.45 * HH
                    ],
                    [
                        tcx + 0.5 * T.a,
                        S[1] + 0.4 * HH
                    ]
                ],
                front: true
            });
        } else if (Array.isArray(prop)) {
            const S = sh(1), k = clamp(prop[1], 0, 1);
            const E = lerp2([
                tcx + 1.1 * T.a + 10 * u,
                S[1] - 0.15 * HH
            ], [
                tcx + 1.2 * T.a + 10 * u,
                S[1] + 0.3 * HH
            ], k);
            const Hd = lerp2([
                tcx + 1.15 * T.a + 14 * u,
                S[1] - 0.55 * HH
            ], [
                tcx + 1.45 * T.a + 22 * u,
                S[1] + 0.35 * HH
            ], k);
            arms.push({
                pts: [
                    S,
                    E,
                    Hd
                ],
                front: true
            });
        } else arms.push({
            pts: hang(1, sw),
            front: false
        });
    }
    const drawArm = (a)=>{
        p.stroke(curve(a.pts[0], a.pts[1], a.pts[2]), 5.2 * u, armCol);
        p.dot(a.pts[2][0], a.pts[2][1], 5.5 * u);
    };
    if (rifle) {
        p.band([
            R0,
            R1
        ], "#7a4b2a", 5 * u, 1.5 * u, "round");
        p.band([
            lerp2(R0, R1, 0.6),
            R1
        ], "#8d949c", 2.4 * u, 1.2 * u, "round");
    }
    if (o.sword && mode !== "sit") {
        const s0 = [
            tcx - 0.75 * T.a,
            torsoBot - 0.2 * HH
        ];
        p.band([
            s0,
            [
                s0[0] - Math.sin(rad(25)) * 0.8 * HH,
                s0[1] + Math.cos(rad(25)) * 0.8 * HH
            ]
        ], "#c9ccd2", 3 * u, 1.2 * u, "round");
    }
    for (const a of arms)if (!a.front) drawArm(a);
    if (dress) {
        const D = {
            a: 0.5 * W * 0.98,
            b: 0.5 * (sole - 0.35 * HH - (chin - 0.2 * HH)),
            nTop: 2.0,
            nBot: 3.0,
            egg: 0.35,
            asym: 0.03 * facing,
            rot: 0,
            noise: 0.006,
            seed: seed + 9
        };
        const dp = blobPts(300, sole - 0.35 * HH - D.b, D);
        p.gradFill(dp, o.dress, mul(o.dress, SH_CLOTH), light);
        p.inkRing(dp, ow, thick);
        const Sw = {
            a: 0.37 * W,
            b: 0.3 * HH,
            nTop: 2.2,
            nBot: 2.4,
            egg: 0.1,
            asym: 0,
            rot: 0,
            noise: 0.006,
            seed: seed + 8
        };
        const sp = blobPts(300, chin + 0.12 * HH, Sw);
        p.gradFill(sp, o.jacket, mul(o.jacket, SH_CLOTH), light);
        p.inkRing(sp, ow * 0.9, thick);
    } else {
        p.gradFill(tp, o.jacket, mul(o.jacket, SH_CLOTH), light);
        p.clip(tp, ()=>{
            if (o.belt) {
                for (const s of [
                    -1,
                    1
                ])p.band([
                    [
                        tcx - s * 0.75 * T.a,
                        chin - 0.05 * HH
                    ],
                    [
                        tcx + s * 0.8 * T.a,
                        torsoBot - 0.1 * HH
                    ]
                ], o.belt, 5.5 * u, 1.8 * u);
                const xc = tcx + 0.025 * T.a, yc = chin - 0.05 * HH + (torsoBot - 0.1 * HH - (chin - 0.05 * HH)) * (0.75 / 1.55);
                p.poly([
                    [
                        xc - 3.5 * u,
                        yc - 3.5 * u
                    ],
                    [
                        xc + 3.5 * u,
                        yc - 3.5 * u
                    ],
                    [
                        xc + 3.5 * u,
                        yc + 3.5 * u
                    ],
                    [
                        xc - 3.5 * u,
                        yc + 3.5 * u
                    ]
                ], "#d9dde0", 1.5 * u);
            }
            if (o.sash) p.band([
                [
                    tcx - 1.3 * T.a,
                    torsoBot - 0.32 * HH
                ],
                [
                    tcx + 1.3 * T.a,
                    torsoBot - 0.32 * HH
                ]
            ], o.sash, 0.13 * HH, 1.8 * u);
            for(let i = 0; i < 4; i++){
                const y = chin + 0.12 * HH + i * 0.2 * HH;
                if (o.sash && Math.abs(y - (torsoBot - 0.32 * HH)) < 0.08 * HH) continue;
                p.dot(tcx + 2 * u * facing, y, 2.2 * u + 0.8 * u, INK);
                p.dot(tcx + 2 * u * facing, y, 2.2 * u, o.buttons ?? shade(o.jacket, 0.7));
            }
        });
        if (o.sash) {
            const s = facing || 1;
            p.poly([
                [
                    tcx + s * 0.55 * T.a,
                    torsoBot - 0.3 * HH
                ],
                [
                    tcx + s * 0.75 * T.a,
                    torsoBot + 0.05 * HH
                ],
                [
                    tcx + s * 0.45 * T.a,
                    torsoBot + 0.02 * HH
                ]
            ], o.sash, 1.6 * u);
        }
        p.inkRing(tp, ow, thick);
    }
    for (const a of arms)if (a.front) {
        drawArm(a);
        const [hx, hy] = a.pts[2];
        if (prop === "icecream") {
            p.poly([
                [
                    hx - 8 * u,
                    hy - 12 * u
                ],
                [
                    hx + 8 * u,
                    hy - 12 * u
                ],
                [
                    hx,
                    hy + 7 * u
                ]
            ], "#e0a35a", 1.8 * u);
            p.ell(hx, hy - 19 * u, 11 * u, 10 * u, "#f7c6d9", 2.2 * u);
            p.dot(hx, hy, 5.5 * u);
        } else if (Array.isArray(prop)) {
            const ang = rad(-70 + 105 * clamp(prop[1], 0, 1));
            const Rh = (pts)=>rotPts(pts, ang, hx, hy);
            p.band(Rh([
                [
                    hx,
                    hy + 12 * u
                ],
                [
                    hx,
                    hy - 44 * u
                ]
            ]), "#8a5a34", 5 * u, 1.5 * u, "round");
            p.poly(Rh([
                [
                    hx - 12 * u,
                    hy - 58 * u
                ],
                [
                    hx + 20 * u,
                    hy - 58 * u
                ],
                [
                    hx + 20 * u,
                    hy - 42 * u
                ],
                [
                    hx - 12 * u,
                    hy - 42 * u
                ]
            ]), "#7d848c", 2.2 * u);
            p.dot(hx, hy, 5.5 * u);
        }
    }
    if (prop === "shako") {
        const [hx, hy] = arms[0].pts[2];
        p.poly([
            [
                hx - 14 * u,
                hy + 3 * u
            ],
            [
                hx + 14 * u,
                hy + 3 * u
            ],
            [
                hx + 16 * u,
                hy + 30 * u
            ],
            [
                hx - 16 * u,
                hy + 30 * u
            ]
        ], "#3a3d47", 2.2 * u);
        p.ell(hx, hy + 31 * u, 3.5 * u, 3.5 * u, "#2b7a4b", 1.5 * u);
        p.dot(hx, hy, 5.5 * u);
    }
    const Ah = A + headTilt, [cpx, cpy] = rotAbout([
        300,
        chin
    ], rad(A), [
        300,
        hipY
    ]);
    p.rot = Ah ? [
        rad(Ah),
        300,
        chin,
        cpx - 300,
        cpy - chin
    ] : null;
    hatBehind(p, o, H, 300, hc, light, thick, ow, false);
    const hp = blobPts(300, hc, H);
    p.shadedFill(hp, skin, mul(skin, SH_SKIN), light, H.a);
    p.inkRing(hp, ow, thick);
    hatOn(p, o, hp, H, 300, hc, light, seed, facing, false);
    const brim = !!o.hat && o.hat !== "hair" && o.hat !== "bonnet" && o.hat !== "cap";
    faceFront(p, 300, hc, W, expr, facing, look, lid, brim, skin, o.moustache, o.build === "stout");
    p.rot = null;
};
const ik = (hip, ank, l1, l2)=>{
    const dx = ank[0] - hip[0], dy = ank[1] - hip[1], d = clamp(Math.hypot(dx, dy), 1, l1 + l2 - 0.01);
    const A = Math.acos(clamp((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1)), k = Math.atan2(dy, dx) - A;
    return [
        hip[0] + l1 * Math.cos(k),
        hip[1] + l1 * Math.sin(k)
    ];
};
const SWING_HIP = 733;
export const bodySide = (p, o, opts)=>{
    const { phase = 0, expr = "neutral", mode = "march", blink = false, stomp = 1, pose = 0, stride = 1, light = DEF_LIGHT, seed = 1 } = opts;
    const Bd = BUILD[o.build ?? "adult"], skin = o.skin ?? SKIN, two = Math.PI * 2, lid = lidOf(blink);
    const H = {
        ...headBlob(seed, Bd.a, 1),
        asym: 0.12,
        rot: rad(3 + 3 * (rnd(seed, 7) - 0.5))
    };
    const W = 2 * H.a, HH = 2 * H.b, u = W / 100, sole = 975, ankY = sole - 4 * u;
    const thick = thickAngle(light), ow = 5 * u;
    const legLen = (Bd.legs + 0.12) * HH - 4 * u, l1 = legLen / 2, l2 = legLen / 2;
    const nearCol = mix(o.pants, INK, 0.55), farCol = mix(o.pants, INK, 0.75), footCol = o.boots;
    const legs = [];
    let hipY = ankY - legLen * 0.995, lean = 0, nearFwd = 0;
    if (mode === "march") {
        const S = 370 * stride, liftH = Math.max(22, 40 + 70 * (stomp - 1));
        const st = (ph)=>{
            const c = ((phase + ph) % 1 + 1) % 1;
            if (c < 0.5) {
                const s = c / 0.5;
                return {
                    x: S / 2 - S * s,
                    h: 0,
                    stance: true,
                    s
                };
            }
            const s = (c - 0.5) / 0.5;
            return {
                x: -S / 2 + S * s - S / Math.PI * Math.sin(2 * Math.PI * s),
                h: liftH * Math.sin(Math.PI * s),
                stance: false,
                s
            };
        };
        const nL = st(0), fL = st(0.5), stance = nL.stance ? nL : fL;
        const Leff = legLen * (1 - 0.035 * Math.sin(Math.PI * stance.s));
        hipY = ankY - Math.sqrt(Math.max(1, Leff * Leff - stance.x * stance.x));
        for (const [L, near] of [
            [
                fL,
                false
            ],
            [
                nL,
                true
            ]
        ])legs.push({
            ank: [
                300 + L.x,
                ankY - L.h
            ],
            pitch: L.stance ? 0 : rad(35 * Math.sin(Math.PI * L.s) * (1 - 1.6 * L.s)),
            near
        });
        lean = 4 + 3 * Math.cos(2 * two * phase);
        nearFwd = nL.x / (S / 2);
    } else if (mode === "push") {
        hipY = ankY - 0.87 * legLen;
        legs.push({
            ank: [
                300 - 0.5 * legLen,
                ankY
            ],
            pitch: rad(-8),
            near: false
        }, {
            ank: [
                300 + 0.32 * legLen,
                ankY
            ],
            pitch: 0,
            near: true
        });
        lean = 14 * pose;
    } else if (mode === "swing") {
        hipY = SWING_HIP;
        const a = rad(60 * pose);
        for (const [dx, near] of [
            [
                -6,
                false
            ],
            [
                0,
                true
            ]
        ]){
            const knee = [
                300 + l1 * 0.98 + dx * u,
                hipY + 6 * u
            ];
            legs.push({
                ank: [
                    knee[0] + l2 * Math.sin(a),
                    knee[1] + l2 * Math.cos(a)
                ],
                pitch: -a * 0.5,
                near
            });
        }
    } else {
        legs.push({
            ank: [
                300 - 4 * u,
                ankY
            ],
            pitch: 0,
            near: false
        }, {
            ank: [
                300 + 4 * u,
                ankY
            ],
            pitch: 0,
            near: true
        });
    }
    const torsoBot = hipY + 0.12 * HH, chin = torsoBot - Bd.torso * HH, hc = chin - H.b, crown = hc - H.b, hip = [
        300,
        hipY
    ];
    p.rot = null;
    for (const L of legs){
        const knee = mode === "swing" ? [
            300 + l1 * 0.98 + (L.near ? 0 : -6 * u),
            hipY + 6 * u
        ] : ik(hip, L.ank, l1, l2);
        const hp0 = [
            300 + (L.near ? 0 : -5 * u),
            hipY
        ];
        p.stroke([
            hp0,
            knee,
            L.ank
        ], 5.8 * u, L.near ? nearCol : farCol);
        const c = Math.cos(L.pitch), s = Math.sin(L.pitch);
        footStroke(p, [
            L.ank[0] - 3 * u * c,
            L.ank[1] - 3 * u * s
        ], [
            L.ank[0] + 13 * u * c,
            L.ank[1] + 13 * u * s + 0.5 * u
        ], 7.5 * u, L.near ? footCol : footCol === INK ? INK : shade(footCol, 0.82));
    }
    p.rot = lean ? [
        rad(lean),
        300,
        hipY
    ] : null;
    const T = {
        a: (o.build === "stout" ? 0.36 : 0.31) * W,
        b: 0.5 * (torsoBot - (chin - 0.25 * HH)),
        nTop: 2.2,
        nBot: 2.5,
        egg: 0.1,
        asym: 0.06,
        rot: 0,
        noise: 0.006,
        seed: seed + 7
    };
    const tcx = 300 + 2 * u, tcy = torsoBot - T.b, tp = blobPts(tcx, tcy, T);
    const armCol = mix(o.jacket, INK, 0.5), farArm = mix(o.jacket, INK, 0.68);
    const S = [
        tcx + 0.05 * T.a,
        chin + 0.14 * HH
    ], aLen = 0.95 * HH;
    const swingArm = (ang)=>{
        const e = [
            S[0] + Math.sin(ang) * aLen * 0.5,
            S[1] + Math.cos(ang) * aLen * 0.5
        ], a2 = ang + rad(16) * Math.sign(ang || 1);
        return [
            S,
            e,
            [
                e[0] + Math.sin(a2) * aLen * 0.5,
                e[1] + Math.cos(a2) * aLen * 0.5
            ]
        ];
    };
    const rifle = !!o.rifle && (mode === "march" || mode === "stand");
    const B0 = [
        tcx + 0.72 * T.a,
        chin + 0.58 * HH
    ], B1 = [
        tcx - 0.95 * T.a - 22 * u,
        crown - 0.4 * HH
    ];
    let near, far;
    if (mode === "swing") {
        near = [
            S,
            [
                S[0] + 12 * u,
                S[1] - 0.16 * HH
            ],
            [
                300 + 6 * u,
                chin - 0.3 * HH
            ]
        ];
        far = [
            S,
            [
                S[0] + 8 * u,
                S[1] - 0.18 * HH
            ],
            [
                300 + 2 * u,
                chin - 0.36 * HH
            ]
        ];
    } else if (mode === "push") {
        const reach = 0.55 * HH + 0.45 * HH * pose;
        let hN = [
            S[0] + reach,
            S[1] + 0.06 * HH
        ];
        if (opts.hand) {
            const th = -rad(lean), dx = opts.hand[0] - 300, dy = opts.hand[1] - hipY;
            const tg = [
                300 + dx * Math.cos(th) - dy * Math.sin(th),
                hipY + dx * Math.sin(th) + dy * Math.cos(th)
            ];
            hN = [
                hN[0] + (tg[0] - hN[0]) * pose,
                hN[1] + (tg[1] - hN[1]) * pose
            ];
        }
        near = [
            S,
            [
                (S[0] + hN[0]) / 2,
                (S[1] + hN[1]) / 2 + 0.06 * HH
            ],
            hN
        ];
        far = [
            S,
            [
                (S[0] + hN[0]) / 2 - 4 * u,
                (S[1] + hN[1]) / 2 - 0.02 * HH
            ],
            [
                hN[0] - 6 * u,
                hN[1] - 0.08 * HH
            ]
        ];
    } else if (rifle) {
        near = [
            S,
            [
                S[0] - 4 * u,
                S[1] + 0.42 * HH
            ],
            B0
        ];
        far = mode === "march" ? swingArm(rad(30) * nearFwd) : swingArm(0);
    } else {
        near = swingArm(rad(-30) * nearFwd);
        far = mode === "march" ? swingArm(rad(30) * nearFwd) : null;
    }
    if (far) {
        p.stroke(curve(far[0], far[1], far[2]), 5.2 * u, farArm);
        p.dot(far[2][0], far[2][1], 5.5 * u);
    }
    p.gradFill(tp, o.jacket, mul(o.jacket, SH_CLOTH), light);
    p.clip(tp, ()=>{
        if (o.belt) p.band([
            [
                tcx - 0.65 * T.a,
                chin - 0.05 * HH
            ],
            [
                tcx + 0.75 * T.a,
                torsoBot - 0.1 * HH
            ]
        ], o.belt, 5.5 * u, 1.8 * u);
        if (o.sash) p.band([
            [
                tcx - 1.3 * T.a,
                torsoBot - 0.32 * HH
            ],
            [
                tcx + 1.3 * T.a,
                torsoBot - 0.32 * HH
            ]
        ], o.sash, 0.13 * HH, 1.8 * u);
        if (!o.dress) for(let i = 0; i < 3; i++){
            const y = chin + 0.16 * HH + i * 0.24 * HH;
            p.dot(tcx + 0.8 * T.a, y, 3 * u, INK);
            p.dot(tcx + 0.8 * T.a, y, 2.2 * u, o.buttons ?? shade(o.jacket, 0.7));
        }
    });
    p.inkRing(tp, ow, thick);
    if (rifle) {
        p.band([
            B0,
            B1
        ], "#7a4b2a", 5 * u, 1.5 * u, "round");
        p.band([
            lerp2(B0, B1, 0.6),
            B1
        ], "#8d949c", 2.4 * u, 1.2 * u, "round");
    }
    p.stroke(curve(near[0], near[1], near[2]), 5.2 * u, armCol);
    p.dot(near[2][0], near[2][1], 5.5 * u);
    const hx = 300 + 4 * u;
    hatBehind(p, o, H, hx, hc, light, thick, ow, true);
    const hp = blobPts(hx, hc, H);
    p.shadedFill(hp, skin, mul(skin, SH_SKIN), light, H.a);
    p.inkRing(hp, ow, thick);
    hatOn(p, o, hp, H, hx, hc, light, seed, 1, true);
    const brim = !!o.hat && o.hat !== "hair" && o.hat !== "bonnet" && o.hat !== "cap";
    faceSide(p, hx, hc, W, expr, lid, brim, skin, o.moustache, o.build === "stout");
    p.rot = null;
};
export const swingKid = (p, o, kick, expr, light = DEF_LIGHT, blink = 0)=>{
    const rope = 1830, k = 1.1, HH = 2 * headBlob(5, BUILD[o.build ?? "adult"].a, 1).b;
    const seat = rope + 18, x0 = 150, x1 = 550;
    p.line([
        [
            350,
            20
        ],
        [
            x0 + 16,
            seat + 4
        ]
    ], "#a07a4c", 10);
    p.poly(rrect(x0, seat, x1, seat + 36, 10), "#b5653f", 9);
    const g = p.g;
    g.save();
    g.translate(350 - 300 * k, rope + 18 - (SWING_HIP + 0.12 * HH) * k);
    g.scale(k, k);
    bodySide(new Pen(g), o, {
        expr,
        mode: "swing",
        pose: kick,
        light,
        seed: 5,
        blink
    });
    g.restore();
    p.line([
        [
            350,
            20
        ],
        [
            x1 - 16,
            seat + 4
        ]
    ], "#a07a4c", 10);
};
export const fxNote = (p, kind, col = "#1f2a44")=>{
    p.ell(70, 200, 46, 34, col, 8, 0, 360, -20);
    p.stroke([
        [
            110,
            190
        ],
        [
            110,
            40
        ]
    ], 14);
    if (kind === 0) p.poly([
        [
            110,
            40
        ],
        [
            170,
            70
        ],
        [
            170,
            110
        ],
        [
            110,
            82
        ]
    ], col, 8);
    else {
        p.ell(150, 170, 40, 30, col, 8, 0, 360, -20);
        p.stroke([
            [
                186,
                160
            ],
            [
                186,
                20
            ]
        ], 14);
        p.poly([
            [
                110,
                40
            ],
            [
                186,
                20
            ],
            [
                186,
                50
            ],
            [
                110,
                70
            ]
        ], col, 8);
    }
};
export const fxBurst = (p, t, col = "#fff3b0", rays = 10, r0 = 40, r1 = 230)=>{
    const c = 250, e = 1 - (1 - t) ** 3;
    for(let i = 0; i < rays; i++){
        const a = rad(i * 360 / rays + 7 * (i % 2)), ra = r0 + (r1 - r0) * e * (0.75 + 0.25 * (i % 2));
        p.poly([
            [
                c + r0 * 0.5 * Math.cos(a + 0.18),
                c + r0 * 0.5 * Math.sin(a + 0.18)
            ],
            [
                c + ra * Math.cos(a),
                c + ra * Math.sin(a)
            ],
            [
                c + r0 * 0.5 * Math.cos(a - 0.18),
                c + r0 * 0.5 * Math.sin(a - 0.18)
            ]
        ], col, Math.max(3, 8 * (1 - t)));
    }
    if (t < 0.5) p.ell(c, c, r0 * (1.4 - t), r0 * (1.4 - t), WHITE, 8);
};
export const fxSplash = (p, t)=>{
    const c = 400, size = 800, rise = Math.sin(Math.min(1, t * 1.3) * Math.PI);
    const blue = "#bfe8ff", deep = "#6cc0f0";
    if (rise > 0.02) {
        const pts = [];
        for(let i = 0; i < 19; i++){
            const h = (i % 2 ? 260 : 130) * rise * (0.7 + 0.3 * Math.sin(i * 1.7));
            pts.push([
                c - 330 + 660 * i / 18,
                size - 120 - h
            ]);
        }
        p.poly([
            ...pts,
            [
                c + 330,
                size - 90
            ],
            [
                c - 330,
                size - 90
            ]
        ], blue, 10);
        p.ell(c, size - 100, 360, 46, deep, 10);
    }
    for(let i = 0; i < 8; i++){
        const a = rad(200 + i * 18), d = 120 + 380 * t, y = size - 160 + d * Math.sin(a) + 520 * t * t, r = 26 * (1 - t) + 6;
        if (t > 0.08 && y < size - 40) p.ell(c + d * Math.cos(a), y, r, r * 1.25, blue, 7);
    }
};
export const fxPuff = (p, t)=>{
    for(let i = 0; i < 5; i++){
        const a = rad(160 + i * 55), d = 40 + 70 * t, r = (34 + 20 * (i % 2)) * (1 - 0.6 * t);
        p.ell(150 + d * Math.cos(a), 180 + d * 0.45 * Math.sin(a), r, r * 0.8, `rgba(238,225,205,${(1 - t).toFixed(3)})`, 0);
    }
};
export const fxStars = (p, t)=>{
    for(let i = 0; i < 4; i++){
        const a = t * Math.PI * 2 + i * Math.PI / 2, x = 210 + 150 * Math.cos(a), y = 110 + 40 * Math.sin(a), pts = [];
        for(let k = 0; k < 10; k++){
            const r = k % 2 ? 14 : 34, b = rad(k * 36 - 90);
            pts.push([
                x + r * Math.cos(b),
                y + r * Math.sin(b)
            ]);
        }
        p.poly(pts, "#ffd84a", 6);
    }
};
export const fxCreak = (p, t)=>{
    const j = 6 * Math.sin(t * 40);
    for (const a of [
        -30,
        0,
        30
    ]){
        const b = rad(a - 90);
        p.stroke([
            [
                150 + 70 * Math.cos(b) + j,
                230 + 70 * Math.sin(b)
            ],
            [
                150 + 100 * Math.cos(b) + 10 + j,
                230 + 100 * Math.sin(b)
            ],
            [
                150 + 130 * Math.cos(b) + j,
                230 + 130 * Math.sin(b)
            ]
        ], 10);
    }
};
export const fxRing = (p, t)=>{
    const g = p.g;
    for(let k = 0; k < 3; k++){
        const u = t - k * 0.22;
        if (u <= 0 || u >= 1) continue;
        g.beginPath();
        g.ellipse(300, 300, 60 + 230 * u, 60 + 230 * u, 0, 0, Math.PI * 2);
        g.strokeStyle = k === 0 ? "#f6fcff" : "#cfe8fa";
        g.lineWidth = 9 * (1 - u) + 3;
        g.stroke();
    }
};
export const fxSign = (p)=>{
    const g = p.g, RED = "#d42f2f";
    p.poly(rrect(14, 14, 686, 506, 40), "#f6ecd2", 0);
    p.poly(rrect(14, 14, 686, 506, 40), null, 14);
    p.poly(rrect(70, 352, 630, 384, 8), "#8a5a3a", 9);
    g.beginPath();
    g.moveTo(112, 470);
    g.quadraticCurveTo(350, 300, 588, 470);
    g.strokeStyle = INK;
    g.lineWidth = 16;
    g.lineCap = "round";
    g.stroke();
    for (const x of [
        88,
        612
    ])p.poly(rrect(x - 16, 384, x + 16, 470, 4), "#8a5a3a", 9);
    for (const x of [
        150,
        278,
        406,
        534
    ]){
        p.poly(rrect(x - 30, 150, x + 30, 214, 14), "#357650", 9);
        p.stroke([
            [
                x - 8,
                210
            ],
            [
                x + 34,
                262
            ],
            [
                x + 46,
                338
            ]
        ], 15, INK);
        p.stroke([
            [
                x + 6,
                210
            ],
            [
                x - 12,
                274
            ],
            [
                x - 36,
                336
            ]
        ], 15, INK);
        p.poly(rrect(x + 30, 330, x + 74, 350, 9), INK, 0);
        p.poly(rrect(x - 52, 328, x - 8, 348, 9), INK, 0);
    }
    for (const [a, b] of [
        [
            [
                96,
                70
            ],
            [
                604,
                452
            ]
        ],
        [
            [
                604,
                70
            ],
            [
                96,
                452
            ]
        ]
    ]){
        p.stroke([
            a,
            b
        ], 58, "#ffffff");
        p.stroke([
            a,
            b
        ], 42, RED);
    }
};
export const fxCloud = (p, seed)=>{
    const blobs = [
        [
            150,
            190,
            80
        ],
        [
            250,
            150,
            105
        ],
        [
            360,
            160,
            95
        ],
        [
            450,
            195,
            70
        ],
        [
            300,
            210,
            90
        ]
    ];
    for (const [x, y, r] of blobs)p.ell(x + seed * 37 % 20 - 10, y, r, r * 0.8, "#ffffff", 0);
    p.ell(300, 235, 230, 40, "#ffffff", 0);
};
export const fxShadow = (p, col)=>{
    const g = p.g;
    g.fillStyle = WHITE;
    g.fillRect(0, 0, 128, 256);
    g.save();
    g.filter = "blur(9px)";
    const lg = g.createLinearGradient(0, 205, 0, 22);
    lg.addColorStop(0, mix(col, WHITE, 0.08));
    lg.addColorStop(0.55, mix(col, WHITE, 0.3));
    lg.addColorStop(1, mix(col, WHITE, 0.85));
    g.fillStyle = lg;
    g.beginPath();
    g.moveTo(40, 205);
    g.bezierCurveTo(36, 120, 46, 50, 64, 30);
    g.bezierCurveTo(82, 50, 92, 120, 88, 205);
    g.closePath();
    g.fill();
    g.fillStyle = col;
    g.beginPath();
    g.ellipse(64, 205, 30, 17, 0, 0, Math.PI * 2);
    g.fill();
    g.restore();
};
export const fxContact = (p, col)=>{
    const g = p.g;
    g.fillStyle = WHITE;
    g.fillRect(0, 0, 128, 128);
    const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    for (const [r, k] of [
        [
            0,
            0
        ],
        [
            0.32,
            0.02
        ],
        [
            0.5,
            0.22
        ],
        [
            0.66,
            0.58
        ],
        [
            0.82,
            0.88
        ],
        [
            1,
            1
        ]
    ])gr.addColorStop(r, mix(col, WHITE, k));
    g.fillStyle = gr;
    g.fillRect(0, 0, 128, 128);
};
export const fxPlank = (p)=>{
    p.poly(rrect(14, 30, 306, 78, 10), "#a8744a", 9);
    p.line([
        [
            40,
            46
        ],
        [
            150,
            44
        ],
        [
            270,
            50
        ]
    ], "#7d5234", 4);
    p.line([
        [
            60,
            62
        ],
        [
            200,
            64
        ],
        [
            284,
            60
        ]
    ], "#7d5234", 4);
    p.dot(36, 54, 5, INK);
    p.dot(284, 54, 5, INK);
};
export const fxDrum = (p)=>{
    p.poly(rrect(40, 70, 220, 190, 16), "#f1ece0", 9);
    p.poly(rrect(32, 58, 228, 86, 12), "#c9373a", 8);
    p.poly(rrect(32, 176, 228, 204, 12), "#c9373a", 8);
    p.line([
        [
            52,
            88
        ],
        [
            82,
            172
        ],
        [
            112,
            88
        ],
        [
            142,
            172
        ],
        [
            172,
            88
        ],
        [
            202,
            172
        ]
    ], INK, 6);
    p.ell(130, 58, 98, 18, "#f7f3ea", 8);
};
export const fxBlob = (p, col)=>{
    const g = p.g;
    g.fillStyle = WHITE;
    g.fillRect(0, 0, 128, 128);
    const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    for (const [r, k] of [
        [
            0,
            0
        ],
        [
            0.5,
            0.04
        ],
        [
            0.64,
            0.18
        ],
        [
            0.76,
            0.42
        ],
        [
            0.87,
            0.72
        ],
        [
            0.95,
            0.92
        ],
        [
            1,
            1
        ]
    ])gr.addColorStop(r, mix(col, WHITE, k));
    g.fillStyle = gr;
    g.fillRect(0, 0, 128, 128);
};

// ======================================================================================================
// rig.js — appended to toonbase.js (same module scope) to make toon.js. Bean-head characters for ANY story
// (any era, job, clothes) with a continuous 2-bone rig: shoulder/elbow, hip/knee. Every limb angle is a number,
// so poses blend smoothly frame by frame instead of snapping between drawings.
// Design canvas 600x1000, soles at y=975, card = 2.25 m tall.
// ======================================================================================================
const dg = (d) => (d * Math.PI) / 180;
const lerpN = (a, b, t) => a + (b - a) * t;
const sstep = (t) => { t = Math.max(0, Math.min(1, t)); return t * t * t * (t * (t * 6 - 15) + 10); };
const tintShadow = (c, tint, k = 0.3) => mix(mul(c, [0.66, 0.68, 0.76]), tint, k);

// ---------- character definition ----------
/** makeChar({ seed, build, skin, hair:{style,color}, top:{kind,color,color2}, bottom:{kind,color}, shoes, hat:{kind,color}, glasses, beard, moustache, apron, tie })
 *  build: adult | slim | stout | kid | old     hair.style: short | long | bun | ponytail | curly | spiky | bald | bob | hijab
 *  top.kind: tee | shirt | jacket | suit | dress | chef | coat | uniform | hoodie | kebaya     bottom.kind: pants | shorts | skirt | sarong
 *  hat.kind: chef | cap | beanie | fedora | peci | helmet | crown | none */
export const makeChar = (o = {}) => ({ id: o.id || 'c' + (o.seed ?? 1), seed: o.seed ?? 1, build: o.build || 'adult', skin: o.skin || SKIN,
  hair: { style: 'short', color: '#3a2618', ...(o.hair || {}) }, top: { kind: 'tee', color: '#3b6fd1', color2: '#f2efe6', ...(o.top || {}) },
  bottom: { kind: 'pants', color: '#2e3a52', ...(o.bottom || {}) }, shoes: o.shoes || '#2a2420', hat: o.hat || null, glasses: o.glasses || null,
  beard: o.beard || null, moustache: o.moustache || null, apron: o.apron || null, tie: o.tie || null, blush: o.blush ?? false });

const BODY = {
  adult: { a: 118, torso: 1.08, legs: 1.3, tw: 1.0, arm: 1.0 }, slim: { a: 112, torso: 1.1, legs: 1.45, tw: 0.86, arm: 1.0 },
  stout: { a: 120, torso: 1.12, legs: 1.28, tw: 1.18, arm: 0.98 }, kid: { a: 116, torso: 0.82, legs: 0.98, tw: 0.86, arm: 0.82 },
  old: { a: 116, torso: 1.06, legs: 1.3, tw: 1.02, arm: 0.95 },
};

// ---------- poses ----------
// arm: sh = shoulder angle (0 = hanging, 90 = straight out, 170 = up), el = forearm angle relative to the upper arm
//      (negative = folds toward the body), fwd 0..1 = reaches toward the camera (shorter + drawn in front of the torso)
// leg: hip = outward angle, knee = bend (deg), lift = foot raised (design px)
const A = (sh, el = 0, fwd = 0) => ({ sh, el, fwd });
export const POSES = {
  rest: { armL: A(8, -6), armR: A(8, -6) },
  relaxed: { armL: A(12, -18), armR: A(10, -12) },
  hips: { armL: A(48, -96), armR: A(48, -96) },
  hipR: { armL: A(8, -6), armR: A(48, -96) },
  wave: { armL: A(10, -8), armR: A(128, 32), handR: 'open' },
  waveBoth: { armL: A(128, 32), armR: A(128, 32), handL: 'open', handR: 'open' },
  point: { armL: A(10, -8), armR: A(84, 6), handR: 'point' },
  pointUp: { armL: A(10, -8), armR: A(150, 10), handR: 'point' },
  shrug: { armL: A(48, 78), armR: A(48, 78), handL: 'open', handR: 'open', lean: 0, headTilt: 6 },
  cheer: { armL: A(150, 14), armR: A(150, 14), handL: 'fist', handR: 'fist' },
  think: { armL: A(28, -112, 0.4), armR: A(18, -165, 0.3), handR: 'fist', headTilt: -6 },
  cross: { armL: A(30, -128, 0.6), armR: A(30, -128, 0.6), front: true },
  hold: { armL: A(14, -70, 0.55), armR: A(14, -70, 0.55), front: true },
  holdR: { armL: A(8, -6), armR: A(16, -80, 0.55), front: true },
  present: { armL: A(40, 40), armR: A(40, 40), handL: 'open', handR: 'open' },
  presentR: { armL: A(8, -6), armR: A(62, 30), handR: 'open' },
  facepalm: { armL: A(8, -6), armR: A(22, -168, 0.5), handR: 'open', headTilt: 8, front: true },
  shock: { armL: A(52, 96), armR: A(52, 96), handL: 'open', handR: 'open', lean: -3 },
  cover: { armL: A(24, -162, 0.5), armR: A(24, -162, 0.5), handL: 'open', handR: 'open', front: true },
  sprinkle: { armL: A(14, -40, 0.3), armR: A(96, 46, 0.2), handR: 'pinch' },
  reach: { armL: A(10, -8), armR: A(70, 4, 0.7), handR: 'open' },
  reachBoth: { armL: A(66, 4, 0.7), armR: A(66, 4, 0.7), handL: 'open', handR: 'open', lean: 4 },
  talkA: { armL: A(14, -40, 0.3), armR: A(30, 38), handR: 'open' },
  talkB: { armL: A(34, 40), armR: A(14, -40, 0.3), handL: 'open' },
  clap: { armL: A(26, -108, 0.6), armR: A(26, -108, 0.6), handL: 'open', handR: 'open', front: true },
  phone: { armL: A(8, -6), armR: A(18, -150, 0.45), handR: 'hold', front: true },
  write: { armL: A(14, -76, 0.6), armR: A(18, -70, 0.6), front: true },
  run: { armL: A(22, -70), armR: A(22, -70), lean: 6 },
  sit: { legL: { hip: 16, knee: 80 }, legR: { hip: 16, knee: 80 }, sit: 1 },
};
const ARM0 = A(8, -6), LEG0 = { hip: 0, knee: 0, lift: 0, fwd: 0 };
export const POSE0 = { expr: 'neutral', talk: 0, blink: 0, look: 0, facing: 0, lean: 0, headTilt: 0, bob: 0, breathe: 0, crouch: 0, sit: 0,
  armL: ARM0, armR: ARM0, legL: LEG0, legR: LEG0, handL: 'fist', handR: 'fist', propL: null, propR: null, front: false, sweat: 0 };
/** full pose from a preset name (or object) + overrides */
export const pose = (name = 'rest', extra = {}) => {
  const base = typeof name === 'string' ? (POSES[name] || (console.warn('unknown pose ' + name), POSES.rest)) : name;
  const p = { ...POSE0, ...base, ...extra };
  for (const k of ['armL', 'armR']) p[k] = { ...ARM0, ...(base[k] || {}), ...(extra[k] || {}) };
  for (const k of ['legL', 'legR']) p[k] = { ...LEG0, ...(base[k] || {}), ...(extra[k] || {}) };
  return p;
};
const NUM = ['talk', 'blink', 'look', 'lean', 'headTilt', 'bob', 'crouch', 'sit', 'sweat', 'breathe'];
/** smooth blend of two poses (angles interpolate; discrete things like expression/hand shape switch at the middle) */
export const blend = (a, b, t) => {
  const o = { ...(t < 0.5 ? a : b) };
  for (const k of NUM) o[k] = lerpN(a[k] ?? 0, b[k] ?? 0, t);
  o.facing = lerpN(a.facing ?? 0, b.facing ?? 0, t);
  for (const k of ['armL', 'armR']) o[k] = { sh: lerpN(a[k].sh, b[k].sh, t), el: lerpN(a[k].el, b[k].el, t), fwd: lerpN(a[k].fwd || 0, b[k].fwd || 0, t) };
  for (const k of ['legL', 'legR']) o[k] = { hip: lerpN(a[k].hip, b[k].hip, t), knee: lerpN(a[k].knee, b[k].knee, t), lift: lerpN(a[k].lift || 0, b[k].lift || 0, t), fwd: lerpN(a[k].fwd || 0, b[k].fwd || 0, t) };
  o.front = t < 0.5 ? a.front : b.front;
  return o;
};

// ---------- drawing ----------
const handShape = (p, kind, x, y, dir, u, skin, ink = true) => {
  const r = 5.6 * u;
  if (ink) p.dot(x, y, r + 2.2 * u, INK);
  p.dot(x, y, r, skin);
  const dx = Math.cos(dir), dy = Math.sin(dir);
  if (kind === 'open') for (let i = -1; i <= 1; i++) { const a = dir + i * 0.42; p.stroke([[x, y], [x + Math.cos(a) * 9 * u, y + Math.sin(a) * 9 * u]], 3.2 * u, INK); p.stroke([[x, y], [x + Math.cos(a) * 8.6 * u, y + Math.sin(a) * 8.6 * u]], 1.6 * u, skin); }
  if (kind === 'point') { p.stroke([[x, y], [x + dx * 13 * u, y + dy * 13 * u]], 4 * u, INK); p.stroke([[x, y], [x + dx * 12.4 * u, y + dy * 12.4 * u]], 2 * u, skin); }
  if (kind === 'pinch') { // thumb + index finger meeting at a tip (reads as "a pinch of something")
    const px = -dy, py = dx, tx = x + dx * 10.5 * u, ty = y + dy * 10.5 * u;
    for (const sd of [1, -1]) { const bx = x + dx * 3 * u + px * sd * 3.4 * u, by = y + dy * 3 * u + py * sd * 3.4 * u, mx = (bx + tx) / 2 + px * sd * 1.6 * u, my = (by + ty) / 2 + py * sd * 1.6 * u;
      p.stroke([[bx, by], [mx, my], [tx + px * sd * 0.7 * u, ty + py * sd * 0.7 * u]], 4.6 * u, INK); p.stroke([[bx, by], [mx, my], [tx + px * sd * 0.7 * u, ty + py * sd * 0.7 * u]], 2.4 * u, skin); }
    p.dot(x, y, r, skin); }
};
const limb = (p, pts, w, col, ink = true) => { const c = curve(pts[0], pts[1], pts[2], 12); if (ink) p.stroke(c, w + 3.2, INK); p.stroke(c, w, col); };

const hairCap = (p, ch, cx, hc, H, light, thick, ow, tint) => {
  const s = ch.hair.style, col = ch.hair.color; if (s === 'bald' || s === 'hijab') return;
  const a = H.a * 1.05, b = H.b * 1.06, fy = hc - H.b * (s === 'bob' || s === 'long' ? 0.34 : 0.4);
  const top = ellPts(cx, hc - H.b * 0.02, a, b, 180, 360, 0, 40), pts = [...top];
  const n = 7; for (let i = 0; i <= n; i++) { const x = cx + a * (1 - 2 * i / n) * 0.97, wob = (i % 2 ? 1 : -1) * (s === 'spiky' ? 14 : 4) * (H.a / 100); pts.push([x, fy + wob + (Math.abs(i - n / 2) / (n / 2)) * H.b * 0.28]); }
  if (s === 'curly') { for (let i = 0; i < 11; i++) { const t = Math.PI + (i / 10) * Math.PI; p.dot(cx + Math.cos(t) * a * 1.02, hc + Math.sin(t) * b * 1.02, H.a * 0.2 + 2.4, INK); } }
  p.shadedFill(pts, col, tintShadow(col, tint, 0.2), light, H.a * 1.1); p.inkRing(pts, ow * 0.9, thick);
  if (s === 'curly') for (let i = 0; i < 11; i++) { const t = Math.PI + (i / 10) * Math.PI; p.dot(cx + Math.cos(t) * a * 1.02, hc + Math.sin(t) * b * 1.02, H.a * 0.2, col); }
  if (s === 'spiky') for (let i = 0; i < 6; i++) { const x0 = cx - a * 0.8 + i * a * 0.32, y0 = hc - b * 0.82 + Math.abs(i - 2.5) * 8; p.poly([[x0 - 14, y0 + 10], [x0 + 4, y0 - 34], [x0 + 18, y0 + 8]], col, ow * 0.7); }
  if (s === 'bun') { p.ell(cx, hc - b * 1.05, H.a * 0.34, H.a * 0.28, col, ow * 0.8); }
  // sheen
  p.arc(cx - a * 0.25, hc - b * 0.6, a * 0.35, b * 0.2, 200, 280, 3.2, mix(col, '#ffffff', 0.35));
};
const hairBack = (p, ch, cx, hc, H, chin, ow, thick, tint, light) => {
  const s = ch.hair.style, col = ch.hair.color;
  if (s === 'long' || s === 'bob') { const bot = s === 'long' ? chin + H.b * 1.25 : chin + H.b * 0.1; const pts = [...ellPts(cx, hc, H.a * 1.12, H.b * 1.08, 180, 360, 0, 30), [cx + H.a * 1.14, bot], [cx - H.a * 1.14, bot]];
    p.shadedFill(pts, mul(col, [0.85, 0.85, 0.88]), tintShadow(col, tint, 0.25), light, H.a * 1.3); p.inkRing(pts, ow * 0.9, thick); }
  if (s === 'ponytail') { const pts = blobPts(cx + H.a * 1.0, hc + H.b * 0.3, { a: H.a * 0.32, b: H.b * 0.75, nTop: 2, nBot: 2, egg: 0.3, asym: 0, rot: 0.4, noise: 0, seed: 3 }); p.poly(pts, col, ow * 0.9); }
  if (s === 'hijab') { const c2 = ch.hair.color; const pts = [...ellPts(cx, hc - H.b * 0.04, H.a * 1.2, H.b * 1.18, 160, 380, 0, 36), [cx + H.a * 1.45, chin + H.b * 0.95], [cx, chin + H.b * 1.15], [cx - H.a * 1.45, chin + H.b * 0.95]];
    p.shadedFill(pts, c2, tintShadow(c2, tint, 0.25), light, H.a * 1.5); p.inkRing(pts, ow, thick); }
};
const hat = (p, ch, cx, hc, H, light, thick, ow, tint) => {
  const h = ch.hat; if (!h || h.kind === 'none') return; const col = h.color || '#f6f4ef', top = hc - H.b * (h.kind === 'chef' ? 0.62 : 1);
  if (h.kind === 'chef') { const band = rrect(cx - H.a * 0.82, top - H.b * 0.28, cx + H.a * 0.82, top + H.b * 0.12, 10);
    const puff = []; for (let i = 0; i <= 24; i++) { const t = i / 24, x = cx - H.a * 0.95 + t * H.a * 1.9, y = top - H.b * 0.3 - Math.sin(t * Math.PI) * H.b * 0.95 - Math.abs(Math.sin(t * Math.PI * 3)) * H.b * 0.14; puff.push([x, y]); }
    const body = [[cx - H.a * 0.8, top - H.b * 0.2], ...puff, [cx + H.a * 0.8, top - H.b * 0.2]];
    p.shadedFill(body, col, tintShadow(col, tint, 0.15), light, H.a * 1.2); p.inkRing(body, ow * 0.9, thick); p.shadedFill(band, col, tintShadow(col, tint, 0.2), light, H.a); p.inkRing(band, ow * 0.9, thick);
    for (const k of [-0.35, 0, 0.35]) p.arc(cx + k * H.a * 1.6, top - H.b * 0.55, H.a * 0.12, H.b * 0.28, 200, 340, 2.2, mul(col, [0.8, 0.8, 0.85])); return; }
  if (h.kind === 'cap') { const dome = ellPts(cx, top + H.b * 0.32, H.a * 1.02, H.b * 0.62, 180, 360, 0, 30); p.shadedFill(dome, col, tintShadow(col, tint), light, H.a); p.inkRing(dome, ow * 0.9, thick);
    p.poly([[cx - H.a * 0.2, top + H.b * 0.3], [cx + H.a * 1.25, top + H.b * 0.36], [cx + H.a * 1.2, top + H.b * 0.48], [cx - H.a * 0.2, top + H.b * 0.42]], mul(col, [0.8, 0.8, 0.8]), ow * 0.8); return; }
  if (h.kind === 'beanie') { const dome = [...ellPts(cx, top + H.b * 0.36, H.a * 1.04, H.b * 0.72, 180, 360, 0, 30)]; p.shadedFill(dome, col, tintShadow(col, tint), light, H.a); p.inkRing(dome, ow * 0.9, thick);
    p.poly(rrect(cx - H.a * 1.06, top + H.b * 0.24, cx + H.a * 1.06, top + H.b * 0.46, 8), mul(col, [0.85, 0.85, 0.85]), ow * 0.8); return; }
  if (h.kind === 'peci') { const pts = rrect(cx - H.a * 0.78, top - H.b * 0.32, cx + H.a * 0.78, top + H.b * 0.2, 12); p.shadedFill(pts, col || '#151515', '#000', light, H.a); p.inkRing(pts, ow * 0.8, thick); return; }
  if (h.kind === 'fedora') { p.poly(ellPts(cx, top + H.b * 0.3, H.a * 1.45, H.b * 0.16), mul(col, [0.85, 0.85, 0.85]), ow * 0.8); const c = rrect(cx - H.a * 0.75, top - H.b * 0.42, cx + H.a * 0.75, top + H.b * 0.3, 18); p.shadedFill(c, col, tintShadow(col, tint), light, H.a); p.inkRing(c, ow * 0.8, thick);
    p.poly(rrect(cx - H.a * 0.76, top + H.b * 0.08, cx + H.a * 0.76, top + H.b * 0.24, 4), h.band || '#1a1a1a', 0); return; }
  if (h.kind === 'helmet') { const d = ellPts(cx, top + H.b * 0.45, H.a * 1.15, H.b * 0.85, 180, 360, 0, 30); p.shadedFill(d, col, tintShadow(col, tint), light, H.a); p.inkRing(d, ow, thick); return; }
  if (h.kind === 'crown') { const pts = [[cx - H.a * 0.7, top + H.b * 0.15], [cx - H.a * 0.75, top - H.b * 0.45], [cx - H.a * 0.35, top - H.b * 0.12], [cx, top - H.b * 0.55], [cx + H.a * 0.35, top - H.b * 0.12], [cx + H.a * 0.75, top - H.b * 0.45], [cx + H.a * 0.7, top + H.b * 0.15]];
    p.shadedFill(pts, '#f2c43a', '#b07a1a', light, H.a); p.inkRing(pts, ow * 0.8, thick); }
};

/** draw a character on a card. light = canvas angle the key light comes FROM; tint = colour of the shadow side (scene ambient) */
export const drawChar = (p, ch, P, light = dg(-120), tint = '#5a5f86') => {
  const B = BODY[ch.build] || BODY.adult, seed = ch.seed, skin = ch.skin, facing = Math.max(-1, Math.min(1, P.facing || 0));
  const H = headBlob(seed, B.a, Math.round(facing)), W = 2 * H.a, HH = 2 * H.b, u = W / 100, sole = 975, cx = 300;
  const thick = thickAngle(light), ow = 5 * u, sitK = P.sit || 0, crouch = P.crouch || 0;
  const legLen = B.legs * HH * (1 - 0.12 * crouch), breathe = Math.sin(P.breathe || 0) * 0.012 * HH;
  const hipY = sole - legLen * (1 - sitK * 0.42) - (P.bob || 0) * HH + crouch * 0.18 * HH, torsoBot = hipY + 0.1 * HH;
  const chin = torsoBot - B.torso * HH - breathe, hc0 = chin - H.b;
  const topC = ch.top.color, legCol = ch.bottom.kind === 'pants' || ch.bottom.kind === 'sarong' ? mix(ch.bottom.color, INK, 0.25) : skin;
  const lean = dg(P.lean || 0);
  // ---- legs (hip -> knee -> ankle), knees bend outward in front view, toward `facing` in 3/4 ----
  p.rot = null;
  const legs = [];
  for (const [side, L] of [[-1, P.legL], [1, P.legR]]) {
    const hip = [cx + side * 15 * u * B.tw, hipY], up = legLen * 0.5, lo = legLen * 0.5;
    const outA = dg(L.hip || 0) * side, kneeA = dg(L.knee || 0), fx = (L.fwd || 0) * facing * 26 * u;
    const kneeDir = facing ? facing : side;
    const knee = [hip[0] + Math.sin(outA) * up + kneeDir * Math.sin(kneeA) * up * 0.55 + fx * 0.5, hip[1] + Math.cos(outA) * up * Math.cos(kneeA * 0.55) - (L.lift || 0) * 0.5];
    let ank = [knee[0] + Math.sin(outA) * lo * 0.6 + fx * 0.5 - kneeDir * Math.sin(kneeA) * lo * 0.25, knee[1] + lo * Math.cos(kneeA * 0.45) - (L.lift || 0) * 0.5];
    if (sitK > 0.5) { ank = [knee[0] + side * 4 * u, sole - 6 * u]; }
    legs.push({ side, hip, knee, ank });
  }
  const skirt = ch.bottom.kind === 'skirt' || ch.top.kind === 'dress' || ch.bottom.kind === 'sarong';
  for (const g of legs) {
    const lc = ch.bottom.kind === 'shorts' ? skin : (skirt ? skin : legCol);
    limb(p, [g.hip, g.knee, g.ank], 7 * u, ch.bottom.kind === 'shorts' ? mix(skin, INK, 0.05) : lc);
    if (ch.bottom.kind === 'shorts') limb(p, [g.hip, [lerpN(g.hip[0], g.knee[0], 0.5), lerpN(g.hip[1], g.knee[1], 0.5)], g.knee], 9 * u, mix(ch.bottom.color, INK, 0.1));
    const fd = facing ? facing : g.side, f0 = [g.ank[0] - fd * 3 * u, g.ank[1] + 2 * u], f1 = [g.ank[0] + fd * 13 * u, g.ank[1] + 3 * u];
    p.stroke([f0, f1], 8.4 * u + 3.2, INK); p.stroke([f0, f1], 8.4 * u, ch.shoes);
  }
  // ---- torso frame ----
  p.rot = lean ? [lean, cx, hipY] : null;
  const T = { a: 0.4 * W / 1.06 * B.tw, b: 0.5 * (torsoBot - (chin - 0.25 * HH)), nTop: 2.2, nBot: 2.6, egg: ch.build === 'stout' ? 0.18 : 0.12, asym: 0.04 * facing, rot: 0, noise: 0.006, seed: seed + 7 };
  const tcx = cx + 3 * u * facing, tcy = torsoBot - T.b, tp = blobPts(tcx, tcy, T);
  const shoulder = (side) => [tcx + side * 0.8 * T.a, chin + 0.14 * HH];
  // arms: shoulder -> elbow -> wrist
  const arms = [];
  for (const [side, Aa, hand] of [[-1, P.armL, P.handL], [1, P.armR, P.handR]]) {
    const S = shoulder(side), Lu = 0.46 * HH * B.arm * (1 - 0.4 * (Aa.fwd || 0)), Lf = 0.44 * HH * B.arm * (1 - 0.45 * (Aa.fwd || 0));
    const a1 = dg(Aa.sh), a2 = dg(Aa.sh + Aa.el);
    const E = [S[0] + side * Math.sin(a1) * Lu, S[1] + Math.cos(a1) * Lu], Hh = [E[0] + side * Math.sin(a2) * Lf, E[1] + Math.cos(a2) * Lf];
    const dir = Math.atan2(Hh[1] - E[1], Hh[0] - E[0]);
    const inside = Math.abs(Hh[0] - tcx) < T.a * 0.9 && Hh[1] > chin && Hh[1] < torsoBot;
    arms.push({ side, S, E, Hh, dir, hand: hand || 'fist', front: P.front || (Aa.fwd || 0) > 0.35 || inside, prop: side < 0 ? P.propL : P.propR });
  }
  const sleeve = ch.top.kind === 'tee' || ch.top.kind === 'dress' ? 'short' : 'long';
  const sleeveCol = ch.top.kind === 'chef' ? ch.top.color : (ch.top.kind === 'suit' || ch.top.kind === 'jacket' || ch.top.kind === 'coat' || ch.top.kind === 'hoodie' ? ch.top.color : ch.top.color);
  const drawArm = (a) => {
    const col = mix(sleeveCol, INK, 0.12);
    if (sleeve === 'long') limb(p, [a.S, a.E, a.Hh], 8 * u, col);
    else { limb(p, [a.S, a.E, a.Hh], 5.4 * u, skin); limb(p, [a.S, [lerpN(a.S[0], a.E[0], 0.5), lerpN(a.S[1], a.E[1], 0.5)], [lerpN(a.S[0], a.E[0], 0.85), lerpN(a.S[1], a.E[1], 0.85)]], 9.5 * u, col); }
    handShape(p, a.hand, a.Hh[0], a.Hh[1], a.dir, u, skin);
    if (a.prop) a.prop(p, a.Hh[0], a.Hh[1], a.dir, u);
    const tip = a.hand === 'pinch' || a.hand === 'point' ? (a.hand === 'pinch' ? 10.5 : 12.4) * u : 0; // report the fingertip for pinch/point
    out[a.side < 0 ? 'L' : 'R'] = p.P(a.Hh[0] + Math.cos(a.dir) * tip, a.Hh[1] + Math.sin(a.dir) * tip);
  };
  const out = {};
  for (const a of arms) if (!a.front) drawArm(a);
  // ---- torso / clothes ----
  const shTop = tintShadow(topC, tint);
  if (skirt) { const sc = ch.top.kind === 'dress' ? topC : ch.bottom.color, hemY = ch.top.kind === 'dress' ? hipY + legLen * 0.55 : hipY + legLen * 0.42;
    const sk = [[tcx - T.a * 0.85, hipY - 0.12 * HH], [tcx + T.a * 0.85, hipY - 0.12 * HH], [tcx + T.a * 1.25, hemY], [tcx - T.a * 1.25, hemY]];
    p.gradFill(sk, sc, tintShadow(sc, tint), light); p.inkRing(sk, ow * 0.85, thick); }
  p.gradFill(tp, topC, shTop, light); p.inkRing(tp, ow, thick);
  const neckY = chin + 0.06 * HH;
  const k = ch.top.kind, c2 = ch.top.color2 || '#f2efe6';
  if (k === 'tee' || k === 'dress') p.arc(tcx, neckY - 2 * u, 12 * u, 6 * u, 10, 170, 2.6 * u, mul(topC, [0.7, 0.7, 0.7]));
  if (k === 'shirt' || k === 'uniform') { p.poly([[tcx - 13 * u, neckY - 4 * u], [tcx, neckY + 9 * u], [tcx - 3 * u, neckY - 6 * u]], c2, 2.2 * u); p.poly([[tcx + 13 * u, neckY - 4 * u], [tcx, neckY + 9 * u], [tcx + 3 * u, neckY - 6 * u]], c2, 2.2 * u);
    for (let i = 0; i < 4; i++) p.dot(tcx, neckY + 16 * u + i * 0.17 * HH, 1.8 * u, mul(topC, [0.55, 0.55, 0.55])); }
  if (k === 'suit' || k === 'jacket' || k === 'coat') { const v = [[tcx - 9 * u, neckY - 4 * u], [tcx + 9 * u, neckY - 4 * u], [tcx, neckY + 0.42 * HH]]; p.poly(v, c2, 2 * u);
    if (ch.tie || k === 'suit') { const tc = ch.tie || '#a3242b'; p.poly([[tcx - 3 * u, neckY], [tcx + 3 * u, neckY], [tcx + 4 * u, neckY + 0.34 * HH], [tcx, neckY + 0.4 * HH], [tcx - 4 * u, neckY + 0.34 * HH]], tc, 1.6 * u); }
    p.stroke([[tcx - 9 * u, neckY - 4 * u], [tcx - 3 * u, neckY + 0.44 * HH]], 2.4 * u, mul(topC, [0.6, 0.6, 0.6])); p.stroke([[tcx + 9 * u, neckY - 4 * u], [tcx + 3 * u, neckY + 0.44 * HH]], 2.4 * u, mul(topC, [0.6, 0.6, 0.6])); }
  if (k === 'chef') { for (const s of [-1, 1]) for (let i = 0; i < 3; i++) p.dot(tcx + s * 9 * u, neckY + 14 * u + i * 0.18 * HH, 2.4 * u, '#c9c4b8');
    p.poly(rrect(tcx - 16 * u, neckY - 6 * u, tcx + 16 * u, neckY + 3 * u, 3), mul(topC, [0.92, 0.92, 0.95]), 2 * u); if (ch.top.color2) p.poly(rrect(tcx - 15 * u, neckY - 4 * u, tcx + 15 * u, neckY + 1 * u, 2), ch.top.color2, 0); }
  if (k === 'hoodie') { p.arc(tcx, neckY, 20 * u, 10 * u, 0, 180, 4 * u, mul(topC, [0.75, 0.75, 0.75])); p.stroke([[tcx - 5 * u, neckY + 6 * u], [tcx - 6 * u, neckY + 26 * u]], 1.6 * u, '#f2efe6'); p.stroke([[tcx + 5 * u, neckY + 6 * u], [tcx + 6 * u, neckY + 26 * u]], 1.6 * u, '#f2efe6'); }
  if (k === 'kebaya') { for (let i = 0; i < 4; i++) p.dot(tcx, neckY + 14 * u + i * 0.15 * HH, 2 * u, '#e8c45a'); p.arc(tcx, neckY + 4 * u, 14 * u, 22 * u, 20, 160, 2.2 * u, mul(topC, [0.7, 0.7, 0.7])); }
  if (ch.apron) { const ac = ch.apron.color || '#f4f1ea'; const ap = [[tcx - T.a * 0.6, chin + 0.42 * HH], [tcx + T.a * 0.6, chin + 0.42 * HH], [tcx + T.a * 0.75, torsoBot + 0.25 * HH], [tcx - T.a * 0.75, torsoBot + 0.25 * HH]];
    p.gradFill(ap, ac, tintShadow(ac, tint, 0.15), light); p.inkRing(ap, ow * 0.7, thick); p.stroke([[tcx - T.a * 0.55, chin + 0.42 * HH], [tcx - 10 * u, neckY]], 2.4 * u, mul(ac, [0.8, 0.8, 0.8])); p.stroke([[tcx + T.a * 0.55, chin + 0.42 * HH], [tcx + 10 * u, neckY]], 2.4 * u, mul(ac, [0.8, 0.8, 0.8])); }
  if (P.sweat > 0.05) for (let i = 0; i < 2; i++) p.ell(tcx + (i ? 1 : -1) * T.a * 0.7, chin + 0.3 * HH, 3 * u, 4.5 * u, '#9fd4ff', 1.5 * u);
  // ---- head ----
  const ht = dg(P.headTilt || 0), hc = hc0;
  const prevRot = lean ? [lean, cx, hipY] : null;
  { p.rot = prevRot; const piv = p.P(cx, chin); p.rot = (lean || ht) ? [lean + ht, cx, chin, piv[0] - cx, piv[1] - chin] : null; }
  hairBack(p, ch, cx, hc, H, chin, ow, thick, tint, light);
  const hp = blobPts(cx, hc, H);
  p.shadedFill(hp, skin, tintShadow(skin, tint, 0.18), light, H.a); p.inkRing(hp, ow, thick);
  if (ch.hair.style === 'hijab') { const face = blobPts(cx + facing * 4 * u, hc + H.b * 0.08, { ...H, a: H.a * 0.86, b: H.b * 0.86, seed: seed + 2 }); const c2h = ch.hair.color;
    const outer = ellPts(cx, hc - H.b * 0.04, H.a * 1.2, H.b * 1.18, 0, 360, 0, 48), g = p.g; g.save(); g.beginPath();
    for (const ring of [outer, face]) ring.forEach((q, i) => { const [x, y] = p.P(q[0], q[1]); if (i) g.lineTo(x, y); else g.moveTo(x, y); }), g.closePath();
    g.fillStyle = c2h; g.fill('evenodd'); g.restore(); p.inkRing(face, ow * 0.6, thick); }
  if (ch.blush) for (const s of [-1, 1]) p.ell(cx + s * 26 * u + facing * 7 * u, hc + 10 * u, 7 * u, 4 * u, 'rgba(240,120,120,.35)', 0);
  // face (mouth flaps while talking)
  let expr = FACE[P.expr] ? P.expr : 'neutral';
  if ((P.talk || 0) > 0.08) { const happy = ['grin', 'laugh', 'relief', 'relief_open', 'smile', 'smile_closed'].includes(expr); const lv = P.talk < 0.4 ? 0 : P.talk < 0.75 ? 1 : 2;
    const mk = (happy ? ['smile', 'grin', 'laugh'] : ['dash', 'o', 'O'])[lv], key = '_t_' + expr + '_' + mk; if (!FACE[key]) FACE[key] = { ...FACE[expr], mouth: lv === 0 && !happy ? 'smirk' : mk }; expr = key; }
  faceFront(p, cx, hc, W, expr, Math.round(facing), P.look || 0, P.blink || 0, !!(ch.hat && ['cap', 'fedora'].includes(ch.hat.kind)), skin, ch.moustache, ch.build === 'stout');
  if (ch.beard) { const bp = [...ellPts(cx + facing * 6 * u, hc + H.b * 0.2, H.a * 0.92, H.b * 0.86, 0, 180, 0, 24), [cx + facing * 6 * u + H.a * 0.5, hc + H.b * 0.35]]; p.g.globalAlpha = 0.92; p.poly(bp.slice(2, 23), ch.beard, ow * 0.6); p.g.globalAlpha = 1; faceFront(p, cx, hc, W, expr, Math.round(facing), P.look || 0, P.blink || 0, false, skin, ch.moustache, false); }
  if (ch.glasses) { const gx = cx + 7 * u * Math.round(facing); for (const s of [-1, 1]) p.poly(rrect(gx + s * 13 * u - 10 * u, hc - 8 * u, gx + s * 13 * u + 10 * u, hc + 8 * u, 5 * u), 'rgba(200,230,255,.18)', 2.6 * u); p.stroke([[gx - 3 * u, hc - 2 * u], [gx + 3 * u, hc - 2 * u]], 2.4 * u); }
  hairCap(p, ch, cx, hc, H, light, thick, ow, tint);
  hat(p, ch, cx, hc, H, light, thick, ow, tint);
  p.rot = prevRot;
  for (const a of arms) if (a.front) drawArm(a);
  p.rot = null;
  out.head = [cx, hc]; return out;
};
// a do-nothing canvas, so the same drawing code can report where the hands are without painting
const NULLG = new Proxy({}, { get: (t, k) => (k in t ? t[k] : () => NULLG), set: (t, k, v) => { t[k] = v; return true; } });
/** design-canvas positions (600x1000, soles y=975) of the hands {L:[x,y], R:[x,y], head:[x,y]} for a pose */
export const handsOf = (ch, P) => drawChar(new Pen(NULLG), ch, P);
const qd = (x, n = 1) => Math.round((x || 0) * n) / n;
/** redraw key: the card canvas is repainted only when something visible changed */
export const charKey = (ch, P, light, tint) => [ch.id, P.expr, qd(P.talk, 4), qd(P.blink, 2), qd(P.look, 10), qd(P.facing, 10), qd(P.lean, 2), qd(P.headTilt, 2), qd(P.bob, 200), qd(Math.sin(P.breathe || 0), 20),
  qd(P.crouch, 20), qd(P.sit, 10), P.handL, P.handR, P.front ? 1 : 0, qd(P.sweat, 4), P.propL ? P.propL.key || 1 : 0, P.propR ? P.propR.key || 1 : 0,
  ...[P.armL, P.armR].flatMap((a) => [qd(a.sh, 2), qd(a.el, 2), qd(a.fwd, 20)]), ...[P.legL, P.legR].flatMap((l) => [qd(l.hip, 2), qd(l.knee, 2), qd(l.lift, 1), qd(l.fwd, 20)]),
  qd(light, 8), tint].join('|');

// ---------- hand props (pass as pose.propR / propL) ----------
export const PROPS = {
  cup: Object.assign((p, x, y, d, u) => { p.poly(rrect(x - 8 * u, y - 14 * u, x + 8 * u, y + 2 * u, 3 * u), '#f4f1ea', 2.2 * u); p.arc(x + 9 * u, y - 7 * u, 4 * u, 4 * u, -90, 90, 2 * u); p.poly(rrect(x - 7 * u, y - 14 * u, x + 7 * u, y - 11 * u, 1), '#3a1f12', 0); }, { key: 'cup' }),
  phone: Object.assign((p, x, y, d, u) => { p.poly(rrect(x - 6 * u, y - 18 * u, x + 6 * u, y + 4 * u, 2 * u), '#1c1f26', 2 * u); p.poly(rrect(x - 4.5 * u, y - 16 * u, x + 4.5 * u, y + 2 * u, 1 * u), '#7fb8ff', 0); }, { key: 'phone' }),
  paper: Object.assign((p, x, y, d, u) => { p.poly([[x - 12 * u, y - 22 * u], [x + 10 * u, y - 24 * u], [x + 12 * u, y + 6 * u], [x - 10 * u, y + 8 * u]], '#fbfaf5', 2 * u); for (let i = 0; i < 4; i++) p.stroke([[x - 7 * u, y - 16 * u + i * 6 * u], [x + 7 * u, y - 17 * u + i * 6 * u]], 1.2 * u, '#9aa'); }, { key: 'paper' }),
  spoon: Object.assign((p, x, y, d, u) => { p.stroke([[x, y], [x + Math.cos(d) * 26 * u, y + Math.sin(d) * 26 * u]], 2.6 * u, '#c9ccd2'); p.ell(x + Math.cos(d) * 30 * u, y + Math.sin(d) * 30 * u, 5 * u, 3.5 * u, '#d8dbe0', 1.6 * u); }, { key: 'spoon' }),
  wine: Object.assign((p, x, y, d, u) => { p.poly([[x - 7 * u, y - 30 * u], [x + 7 * u, y - 30 * u], [x + 5 * u, y - 16 * u], [x - 5 * u, y - 16 * u]], 'rgba(220,235,245,.55)', 1.6 * u); p.poly([[x - 6 * u, y - 25 * u], [x + 6 * u, y - 25 * u], [x + 5 * u, y - 17 * u], [x - 5 * u, y - 17 * u]], '#7a1424', 0); p.stroke([[x, y - 16 * u], [x, y - 2 * u]], 1.6 * u, '#9ab'); }, { key: 'wine' }),
  tray: Object.assign((p, x, y, d, u) => { p.poly(rrect(x - 34 * u, y - 4 * u, x + 34 * u, y + 2 * u, 2 * u), '#c9ccd2', 2 * u); p.poly(rrect(x - 20 * u, y - 18 * u, x - 8 * u, y - 4 * u, 2 * u), '#f4f1ea', 1.6 * u); p.poly(rrect(x + 6 * u, y - 22 * u, x + 16 * u, y - 4 * u, 2 * u), 'rgba(220,235,245,.6)', 1.6 * u); }, { key: 'tray' }),
  mic: Object.assign((p, x, y, d, u) => { p.stroke([[x, y + 4 * u], [x, y - 16 * u]], 5 * u, '#222'); p.ell(x, y - 20 * u, 6 * u, 7 * u, '#666', 2 * u); }, { key: 'mic' }),
};
