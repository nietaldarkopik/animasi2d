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
    const u = W / 100, F = FACE[expr], fx = cx + 7 * u * facing;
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
    const u = W / 100, F = FACE[expr], ex = hx + 27 * u, ey = hy;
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
FACE.snore = { eye: ["dash", "dash"], brow: [0, -1], mouth: "o" };
FACE.stubborn = { eye: ["lid", "lid"], brow: [4, -3], mouth: "frown" };
FACE.squint = { eye: ["slit", "slit"], brow: [3, -2], mouth: "dash" };
FACE.sad = { eye: ["small", "small"], brow: [-5, 3], mouth: "frown" };
FACE.cry = { eye: ["squeeze", "squeeze"], brow: [-6, 3], mouth: "wave" };
FACE.worried = { eye: ["dot", "dot"], brow: [-5, 2], mouth: "wave" };
FACE.blank = { eye: ["dot", "dot"], brow: [0, 0], mouth: "dash" };
FACE.strain = { eye: ["squeeze", "squeeze"], brow: [4, -3], mouth: "grin" };
FACE.talk = { eye: ["lid", "lid"], brow: [-1, -1], mouth: "o" };
FACE.wise = { eye: ["happy", "happy"], brow: [-2, -2], mouth: "smile" };

// ---------------- "Nenek vs Dunia Tanpa AI" cast (original designs) ----------------
export const OUTFITS = {
  // Raka: SMP boy, plain blue kaos, dark shorts, bare arms
  raka: { tunic: "#3f7fc4", skin: "#c98d62", hair: "#1e1714", shorts: "#3d4049", bareArms: true, noBelt: true },
  // Nenek: cream kebaya, brown batik kain, grey hair bun (konde), glasses, age lines
  nenek: { tunic: "#e6d3ad", dress: "#7a4a2e", batik: "#d8b070", skin: "#cf9a72", hair: "#d9d6cf", bun: true, glasses: true, old: true, noBelt: true, brooch: true },
  // young Nenek (sepia memories): SMP girl 1970s, white blouse, navy skirt, braids
  nenekMuda: { tunic: "#f3f0e6", dress: "#2f3e6a", skin: "#d9a47c", hair: "#1e1714", braid: true, ribbon: "#c23a3a", noBelt: true },
  // Ayah: light-blue kemeja, dark trousers, moustache
  ayah: { tunic: "#9cc3e6", pants: "#363b47", skin: "#c48a5e", hair: "#1e1714", moustache: "#2a1e18", belt: "#3a2a20", buttons: true },
  // Ibu: hijab + long dress
  ibu: { tunic: "#c9587a", dress: "#a8465f", skin: "#d9a47c", hijab: "#e8b64a", noBelt: true },
  murid: { tunic: "#f3f0e6", shorts: "#2f3e6a", skin: "#c98d62", hair: "#1e1714", bareArms: false, noBelt: true },
  murid2: { tunic: "#f3f0e6", dress: "#2f3e6a", skin: "#d9a47c", hair: "#2a1a14", noBelt: true },
  // ---- Seblak Bu Eha cast ----
  buEha: { tunic: "#c8563a", dress: "#5a3346", skin: "#cf9a72", hijab: "#7a2e3a", apron: "#f3e7c9", old: true, noBelt: true },
  tina: { tunic: "#4fa89a", pants: "#3b4466", skin: "#d9a47c", hair: "#1e1714", pony: true, noBelt: true },
  pakHaji: { tunic: "#f4f1e8", dress: "#2f5a7a", sarung: "#7fa8c8", skin: "#c48a5e", kopiah: "#f7f5ee", beard: "#d9d6cf", old: true, buttons: true, noBelt: true },
  pembeli1: { tunic: "#f3f0e6", dress: "#8a8f99", skin: "#d9a47c", hijab: "#f3f0e6", noBelt: true },
  pembeli2: { tunic: "#e0873a", shorts: "#3d4049", skin: "#b97f55", hair: "#1e1714", bareArms: true, noBelt: true },
  pembeli3: { tunic: "#6a7fc8", dress: "#3a3f5a", skin: "#d9a47c", hijab: "#3f62a8", noBelt: true },
  // ---- Asep vs Pak Sultan (kebun) ----
  asep: { tunic: "#5f8f4a", shorts: "#6b5a44", skin: "#b97f55", hair: "#1e1714", caping: "#dcb768", towel: "#f2efe4", bareArms: true, noBelt: true },
  sultan: { tunic: "#c8962a", motif: "#6a3a12", pants: "#2e2a36", skin: "#e2b088", hair: "#1e1714", moustache: "#241712", shades: true, stout: true, buttons: true, noBelt: true },
};

/** front-facing character. opts: expr, blink, look, facing, seed, L/R arm poses, tilt, headTilt, bob, light, step, hold, screen */
export const romanFront = (p, key, opts = {}) => {
  const O = typeof key === "string" ? OUTFITS[key] : key;
  const { expr = "neutral", blink = 0, look = 0, facing = 0, seed = 3, L = "hang", R = "hang", tilt = 0, headTilt = 0,
    bob = 0, light = rad(-120), step = 0 } = opts;
  const lid = lidOf(blink), skin = O.skin ?? SKIN;
  const H = headBlob(seed, 118, facing), W = 2 * H.a, HH = 2 * H.b, u = W / 100;
  const torsoL = O.stout ? 1.12 : 1.08, legsL = 1.38, sole = 975;
  const torsoBot = sole - legsL * HH - bob * HH, chin = torsoBot - torsoL * HH, hc = chin - H.b, hipY = torsoBot - 0.12 * HH;
  const thick = thickAngle(light), ow = 5 * u, cx = 300;
  const legCol = O.pants ? O.pants : O.shorts || O.dress ? mix(skin, INK, 0.18) : mix(O.tunic, INK, 0.62);
  const armCol = O.bareArms ? mix(skin, INK, 0.08) : mix(O.tunic, INK, 0.28);
  p.rot = null;
  // ---- legs ----
  for (const side of [-1, 1]) {
    const up = Math.max(0, Math.sin(Math.PI * 2 * (step + (side > 0 ? 0.5 : 0)))) * 30 * (step ? 1 : 0);
    const hx = cx + side * 16 * u, fx = cx + side * 22 * u, fy = sole - 4 * u - up;
    p.stroke(curve([hx, hipY], [(hx + fx) / 2 + side * 2 * u, (hipY + fy) / 2], [fx, fy]), (O.pants ? 7.2 : 5.8) * u, legCol);
    const shoe = O.pants ? "#2a2220" : "#5a3b2a";
    p.stroke([[fx - side * 3 * u, fy], [fx + side * 13 * u, fy + 0.5 * u]], 7.5 * u + 3, INK);
    p.stroke([[fx - side * 3 * u, fy], [fx + side * 13 * u, fy + 0.5 * u]], 7.5 * u, shoe);
  }
  // ---- upper body ----
  p.rot = tilt ? [rad(tilt), cx, hipY] : null;
  const T = { a: (0.4 * W) / 1.06 * (O.stout ? 1.12 : 1), b: 0.5 * (torsoBot - (chin - 0.25 * HH)), nTop: 2.2, nBot: 2.6, egg: O.stout ? 0.17 : 0.12, asym: 0.04 * facing, rot: 0, noise: 0.006, seed: seed + 7 };
  const tcx = cx + 3 * u * facing, tcy = torsoBot - T.b, tp = blobPts(tcx, tcy, T);
  const S = (side) => [tcx + side * 0.85 * T.a, chin + 0.12 * HH];
  const arm = (side, pose) => {
    const s = S(side), X = (k) => tcx + side * (T.a * 1.1 + k * u);
    switch (pose) {
      case "point": return { pts: [s, [X(28), s[1] - 0.02 * HH], [X(62), s[1] - 0.1 * HH]], front: false, finger: true };
      case "up": return { pts: [s, [X(14), s[1] - 0.3 * HH], [X(22), s[1] - 0.75 * HH]], front: false };
      case "wave": return { pts: [s, [X(16), s[1] - 0.2 * HH], [X(30 + 10 * Math.sin(opts.wv || 0)), s[1] - 0.62 * HH]], front: false };
      case "hip": return { pts: [s, [X(22), s[1] + 0.3 * HH], [tcx + side * T.a * 0.95, torsoBot - 0.3 * HH]], front: false };
      case "belly": return { pts: [s, [X(8), s[1] + 0.45 * HH], [tcx + side * 0.25 * T.a, torsoBot - 0.35 * HH]], front: true };
      case "hold": return { pts: [s, [X(10), s[1] + 0.42 * HH], [tcx + side * 0.42 * T.a, s[1] + 0.2 * HH]], front: true };
      case "chest": return { pts: [s, [X(8), s[1] + 0.4 * HH], [tcx + side * 0.18 * T.a, s[1] + 0.05 * HH]], front: true };
      case "lid": return { pts: [s, [X(8), s[1] + 0.25 * HH], [tcx + side * 0.05 * T.a, s[1] - 0.02 * HH]], front: true };
      case "pour": return { pts: [s, [X(26), s[1] + 0.1 * HH], [X(40), s[1] - 0.05 * HH]], front: false };
      case "sip": return { pts: [s, [X(12), s[1] + 0.32 * HH], [cx + side * 0.2 * H.a, hc + 0.78 * H.b]], front: true };
      case "temple": return { pts: [s, [X(26), s[1] + 0.05 * HH], [cx + side * (H.a + 16 * u), hc - 0.1 * HH]], front: false };
      case "lift": return { pts: [s, [X(20), s[1] - 0.25 * HH], [X(4), s[1] - 0.82 * HH]], front: false };
      case "cross": return { pts: [s, [X(2), s[1] + 0.38 * HH], [tcx - side * 0.45 * T.a, s[1] + 0.32 * HH]], front: true };
      case "cheek": return { pts: [s, [X(16), s[1] + 0.05 * HH], [cx + side * (H.a + 2 * u), hc + 0.25 * H.b]], front: false };
      case "thumb": return { pts: [s, [X(20), s[1] + 0.12 * HH], [X(44), s[1] - 0.12 * HH]], front: false, thumb: true };
      case "spray": return { pts: [s, [X(24), s[1] + 0.2 * HH], [X(36), s[1] + 0.12 * HH]], front: false };
      case "shrug": return { pts: [s, [X(22), s[1] + 0.12 * HH], [X(34), s[1] - 0.12 * HH]], front: false };
      default: return { pts: [s, [X(4), s[1] + 0.48 * HH], [X(3), chin + 1.04 * HH]], front: false };
    }
  };
  const arms = [arm(-1, L), arm(1, R)];
  const drawArm = (a) => {
    p.stroke(curve(a.pts[0], a.pts[1], a.pts[2]), 5.2 * u, armCol);
    const [hx, hy] = a.pts[2];
    p.dot(hx, hy, 5.5 * u); if (opts.glove) p.dot(hx, hy, 4 * u, opts.glove);
    if (a.finger) { const dx = a.pts[2][0] - a.pts[1][0], dy = a.pts[2][1] - a.pts[1][1], l = Math.hypot(dx, dy); p.stroke([[hx, hy], [hx + dx / l * 14 * u, hy + dy / l * 14 * u]], 2.6 * u); }
    if (a.thumb) p.stroke([[hx, hy], [hx + Math.sign(hx - cx) * 6 * u, hy - 12 * u]], 2.6 * u);
  };
  // braids behind the shoulders
  if (O.braid) for (const s of [-1, 1]) {
    for (let i = 0; i < 7; i++) { const t = i / 6, x = cx + s * (0.86 * H.a + (i % 2 ? 2 : -2) * u), y = hc + 0.35 * H.b + t * (chin + 0.62 * HH - hc - 0.35 * H.b); p.ell(x, y, 7 * u, 9 * u, O.hair, 1.6 * u); }
    const by = chin + 0.66 * HH, bx = cx + s * 0.86 * H.a;
    p.poly([[bx, by], [bx - 9 * u, by - 6 * u], [bx - 9 * u, by + 6 * u]], O.ribbon, 1.4 * u); p.poly([[bx, by], [bx + 9 * u, by - 6 * u], [bx + 9 * u, by + 6 * u]], O.ribbon, 1.4 * u);
  }
  if (O.pony) { const px = cx + 0.78 * H.a, py = hc - 0.25 * H.b; p.ell(px + 6 * u, py + 26 * u, 13 * u, 30 * u, O.hair, ow * 0.8); }
  if (opts.tank) { const tk = rrect(tcx - 1.22 * T.a, chin - 0.16 * HH, tcx + 1.22 * T.a, torsoBot - 0.12 * HH, 18 * u);
    p.gradFill(tk, opts.tank, mul(opts.tank, SH_CLOTH), light); p.inkRing(tk, ow * 0.8, thick);
    p.poly(rrect(tcx - 0.4 * T.a, chin - 0.26 * HH, tcx + 0.4 * T.a, chin - 0.12 * HH, 4 * u), mul(opts.tank, [0.65, 0.65, 0.65]), 1.8 * u);
    p.stroke([[tcx + 0.95 * T.a, chin - 0.05 * HH], [tcx + 1.4 * T.a, chin - 0.3 * HH]], 3 * u, "#2a2a30"); p.dot(tcx + 1.4 * T.a, chin - 0.3 * HH, 5 * u, "#d42f2f"); }
  for (const a of arms) if (!a.front) drawArm(a);
  // ---- lower garment ----
  const dress = !!O.dress;
  if (dress) {
    const D = { a: 0.5 * W * 0.98, b: 0.5 * ((sole - 0.35 * HH) - (chin - 0.2 * HH)), nTop: 2.0, nBot: 3.0, egg: 0.35, asym: 0, rot: 0, noise: 0.006, seed: seed + 9 };
    const dp = blobPts(cx, sole - 0.35 * HH - D.b, D);
    p.gradFill(dp, O.dress, mul(O.dress, SH_CLOTH), light);
    if (O.sarung) p.clip(dp, () => { for (let k = -8; k <= 8; k++) p.stroke([[cx + k * 14 * u, chin], [cx + k * 14 * u, sole]], 3 * u, O.sarung + "aa"); for (let y = torsoBot; y < sole; y += 16 * u) p.stroke([[cx - 70 * u, y], [cx + 70 * u, y]], 3 * u, O.sarung + "aa"); });
    if (O.batik) p.clip(dp, () => { // simple kawung-ish dots + parang stripes
      for (let y = torsoBot - 0.1 * HH; y < sole; y += 15 * u) for (let x = cx - 60 * u; x < cx + 60 * u; x += 15 * u) {
        const ox = ((y / (15 * u)) | 0) % 2 ? 7.5 * u : 0; p.ell(x + ox, y, 4.2 * u, 2.6 * u, O.batik, 0, 0, 360, 45); p.ell(x + ox, y, 2.6 * u, 4.2 * u, O.batik, 0, 0, 360, 45); p.dot(x + ox, y, 1.2 * u, mul(O.dress, [0.6, 0.6, 0.6]));
      }
    });
    p.inkRing(dp, ow, thick);
  } else {
    const len = O.shorts ? 0.42 : O.pants ? 0.16 : 0.3, col = O.shorts || O.pants || O.tunic;
    const sk = [[tcx - 0.92 * T.a, torsoBot - 0.2 * HH], [tcx + 0.92 * T.a, torsoBot - 0.2 * HH], [tcx + 1.0 * T.a, torsoBot + len * HH], [tcx - 1.0 * T.a, torsoBot + len * HH]];
    p.gradFill(sk, col, mul(col, SH_CLOTH), light); p.poly(sk, null, ow * 0.8);
    if (O.shorts) p.stroke([[tcx, torsoBot + 0.05 * HH], [tcx, torsoBot + len * HH]], 1.6 * u, mul(col, [0.6, 0.6, 0.6]));
  }
  // ---- torso ----
  p.gradFill(tp, O.tunic, mul(O.tunic, SH_CLOTH), light);
  p.clip(tp, () => {
    if (!O.noBelt) p.band([[tcx - 1.4 * T.a, torsoBot - 0.24 * HH], [tcx + 1.4 * T.a, torsoBot - 0.24 * HH]], O.belt || "#5a3b2a", 0.05 * HH, 1.2 * u);
    if (O.buttons) { p.stroke([[tcx, chin + 0.1 * HH], [tcx, torsoBot - 0.27 * HH]], 1.4 * u, mul(O.tunic, [0.7, 0.7, 0.75])); for (let i = 0; i < 4; i++) p.dot(tcx + 3 * u, chin + 0.16 * HH + i * 0.13 * HH, 1.6 * u, "#f4f4f4"); }
    if (O.brooch) { // kebaya front opening + three brooches
      p.stroke([[tcx - 0.25 * T.a, chin + 0.02 * HH], [tcx, chin + 0.42 * HH], [tcx - 0.05 * T.a, torsoBot]], 1.6 * u, mul(O.tunic, [0.7, 0.66, 0.6]));
      for (let i = 0; i < 3; i++) p.ell(tcx - 0.01 * T.a, chin + 0.3 * HH + i * 0.12 * HH, 3 * u, 3 * u, "#d9a845", 1.2 * u);
    }
    if (O.motif) for (let y = chin - 0.1 * HH; y < torsoBot; y += 16 * u) for (let x = tcx - 1.2 * T.a; x < tcx + 1.2 * T.a; x += 16 * u) {
      const ox = ((y / (16 * u)) | 0) % 2 ? 8 * u : 0; p.ell(x + ox, y, 5 * u, 2.6 * u, O.motif, 0, 0, 360, 45); p.ell(x + ox, y, 2.6 * u, 5 * u, O.motif, 0, 0, 360, 45); p.dot(x + ox, y, 1.3 * u, "#f3d27a"); }
    if (O.buttons && O.motif) { p.stroke([[tcx, chin + 0.1 * HH], [tcx, torsoBot]], 2 * u, mul(O.tunic, [0.6, 0.6, 0.6])); }
    if (!O.hijab) p.stroke([[tcx - 0.2 * T.a, chin + 0.02 * HH], [tcx, chin + 0.16 * HH], [tcx + 0.2 * T.a, chin + 0.02 * HH]], 2 * u);
  });
  p.inkRing(tp, ow, thick);
  if (opts.tank) for (const sd of [-1, 1]) p.band([[tcx + sd * 0.5 * T.a, chin + 0.02 * HH], [tcx + sd * 0.62 * T.a, torsoBot - 0.2 * HH]], "#2a2a30", 5 * u, 1.2 * u);
  if (O.towel) { // small towel slung around the neck, ends hanging on the chest
    p.band(curve([tcx - 0.62 * T.a, chin + 0.04 * HH], [tcx, chin + 0.2 * HH], [tcx + 0.62 * T.a, chin + 0.04 * HH]), O.towel, 9 * u, 1.6 * u, "round");
    for (const sd of [-1, 1]) { const tw = rrect(tcx + sd * 0.42 * T.a - 7 * u, chin + 0.06 * HH, tcx + sd * 0.42 * T.a + 7 * u, chin + 0.5 * HH, 3 * u); p.poly(tw, O.towel, 1.6 * u); p.stroke([[tcx + sd * 0.42 * T.a - 6 * u, chin + 0.44 * HH], [tcx + sd * 0.42 * T.a + 6 * u, chin + 0.44 * HH]], 1.4 * u, "#c9c2b0"); } }
  if (O.apron) { const ap = [[tcx - 0.5 * T.a, chin + 0.2 * HH], [tcx + 0.5 * T.a, chin + 0.2 * HH], [tcx + 0.66 * T.a, torsoBot + 0.42 * HH], [tcx - 0.66 * T.a, torsoBot + 0.42 * HH]];
    p.gradFill(ap, O.apron, mul(O.apron, SH_CLOTH), light); p.poly(ap, null, ow * 0.7);
    p.poly(rrect(tcx - 0.3 * T.a, torsoBot - 0.05 * HH, tcx + 0.3 * T.a, torsoBot + 0.17 * HH, 3 * u), mul(O.apron, [0.9, 0.86, 0.8]), 1.6 * u); }
  if (O.hijab) { // drape over the shoulders
    const dr = ellPts(cx, chin - 0.3 * HH, 0.55 * W, 0.56 * HH, 0, 180, 0, 40);
    p.gradFill(dr, O.hijab, mul(O.hijab, SH_CLOTH), light); p.inkRing(dr, ow * 0.85, thick);
  }
  for (const a of arms) if (a.front) drawArm(a);
  // ---- head ----
  const [cpx, cpy] = rotAbout([cx, chin], rad(tilt), [cx, hipY]);
  const Ah = tilt + headTilt;
  p.rot = Ah ? [rad(Ah), cx, chin, cpx - cx, cpy - chin] : null;
  if (O.hijab) {
    const hood = blobPts(cx, hc - 0.03 * HH, { ...H, a: H.a * 1.13, b: H.b * 1.12 });
    p.shadedFill(hood, O.hijab, mul(O.hijab, SH_CLOTH), light, H.a); p.inkRing(hood, ow, thick);
    const fo = ellPts(cx + 4 * u * facing, hc + 6 * u, 0.8 * H.a, 0.8 * H.b, 0, 360, 0, 48);
    p.shadedFill(fo, skin, mul(skin, SH_SKIN), light, H.a); p.inkRing(fo, ow * 0.7, thick);
  } else {
    const hp = blobPts(cx, hc, H);
    if (O.bun) p.ell(cx - 4 * u, hc - H.b * 0.92, 0.42 * H.a, 0.3 * H.b, O.hair, ow * 0.8);
    if (O.hair) { const hb = blobPts(cx, hc - 0.03 * HH, { ...H, a: H.a * 1.04, b: H.b * 1.05 }); p.poly(hb, O.hair, 0); }
    p.shadedFill(hp, skin, mul(skin, SH_SKIN), light, H.a);
    p.inkRing(hp, ow, thick);
    if (O.hair) hatOn(p, { hat: "hair", hair: O.hair, jacket: O.tunic }, hp, H, cx, hc, light, seed, facing, false);
  }
  if (O.beard) { const bd = blobPts(cx + 6 * u * facing, hc + 0.95 * H.b, { a: 0.42 * H.a, b: 0.42 * H.b, nTop: 2.4, nBot: 1.6, egg: -0.35, asym: 0, rot: 0, noise: 0.02, seed: seed + 4 });
    p.shadedFill(bd, O.beard, mul(O.beard, [0.86, 0.86, 0.92]), light, 0.6 * H.a, 0.3); p.inkRing(bd, ow * 0.8, thick); }
  faceFront(p, cx, hc, W, expr, facing, look, lid, false, skin, O.beard || O.moustache, !!O.stout);
  if (O.kopiah) { const yb = hc - 0.55 * H.b, kp = ellPts(cx, yb, 0.84 * H.a, 0.52 * H.b, 180, 360, 0, 40); kp.push([cx + 0.84 * H.a, yb + 5 * u], [cx - 0.84 * H.a, yb + 5 * u]);
    p.shadedFill(kp, O.kopiah, mul(O.kopiah, [0.82, 0.82, 0.86]), light, H.a); p.clip(kp, () => { for (let i = -4; i <= 4; i++) p.stroke([[cx + i * 9 * u, yb - 0.45 * H.b], [cx + i * 10 * u, yb + 4 * u]], 1 * u, "#c9c6bc"); }); p.inkRing(kp, ow * 0.85, thick); }
  if (O.caping && !opts.nohat) { const yb = hc - 0.5 * H.b, ya = hc - 1.62 * H.b, hw = 1.62 * H.a;
    const cp = [...ellPts(cx, yb, hw, 0.1 * H.b, 0, 180, 0, 30), [cx, ya]];
    p.gradFill(cp, O.caping, mul(O.caping, [0.72, 0.66, 0.6]), light, 0.3);
    p.clip(cp, () => { for (let i = -7; i <= 7; i++) p.stroke([[cx, ya], [cx + i * 0.16 * hw, yb + 0.1 * H.b]], 1.2 * u, mul(O.caping, [0.72, 0.64, 0.55]));
      for (let k = 1; k <= 3; k++) { const t = k / 4; p.stroke(ellPts(cx, ya + (yb - ya) * t, hw * t, 0.1 * H.b * t, 0, 180, 0, 20), 1.3 * u, mul(O.caping, [0.68, 0.6, 0.5])); } });
    p.inkRing(cp, ow, thick); p.dot(cx, ya + 2 * u, 3 * u, mul(O.caping, [0.6, 0.5, 0.4])); }
  if (O.shades) { const fx = cx + 7 * u * facing;
    for (const sd of [-1, 1]) p.poly(rrect(fx + sd * 13 * u - 11 * u, hc - 11 * u, fx + sd * 13 * u + 11 * u, hc + 7 * u, 6 * u), "#1a1620", 2.2 * u);
    p.stroke([[fx - 3 * u, hc - 6 * u], [fx + 3 * u, hc - 6 * u]], 2.4 * u); for (const sd of [-1, 1]) p.stroke([[fx + sd * 7 * u, hc - 8 * u], [fx + sd * 10 * u, hc - 4 * u]], 1.6 * u, "#ffffff88"); }
  if (opts.tears) { const k = opts.tears; for (const sd of [-1, 1]) { const ex = cx + 7 * u * facing + sd * 14 * u, ey = hc + 2 * u; p.stroke([[ex, ey], [ex + sd * 4 * u, ey + 14 * u], [ex + sd * 2 * u, ey + 28 * u + 6 * u * Math.sin(k)]], 5 * u, "#7fc8ff"); p.dot(ex + sd * 2 * u, ey + 32 * u + 10 * u * ((k * 0.7) % 1), 3.5 * u, "#7fc8ff"); } }
  if (opts.sweat) for (const i of [0, 2]) { const sx = cx + (i - 1) * 1.02 * H.a, sy = hc - 0.35 * H.b + ((opts.sweat * 0.5 + i * 0.33) % 1) * 30 * u; p.ell(sx, sy, 5 * u, 7.5 * u, "#bfe6ff", 1.6 * u); }
  if (O.old) {
    const lc = mul(skin, [0.62, 0.55, 0.55]), fx = cx + 7 * u * facing;
    for (const s of [-1, 1]) {
      p.stroke([[fx + s * 15 * u, hc + 14 * u], [fx + s * 19 * u, hc + 24 * u]], 1.6 * u, lc);
      p.stroke([[fx + s * 25 * u, hc - 4 * u], [fx + s * 30 * u, hc - 7 * u]], 1.4 * u, lc);
    }
    p.stroke([[fx - 12 * u, hc - 0.55 * H.b], [fx + 12 * u, hc - 0.55 * H.b]], 1.3 * u, lc);
    p.stroke([[fx - 9 * u, hc - 0.47 * H.b], [fx + 9 * u, hc - 0.47 * H.b]], 1.3 * u, lc);
  }
  if (O.glasses) {
    const fx = cx + 7 * u * facing;
    for (const s of [-1, 1]) p.ell(fx + s * 13 * u, hc - 3 * u, 10.5 * u, 9 * u, null, 2.4 * u);
    p.stroke([[fx - 2.5 * u, hc - 4 * u], [fx + 2.5 * u, hc - 4 * u]], 2 * u);
  }
  p.rot = null;
  // ---- held props (drawn last, over the body) ----
  const hold = opts.hold, hand = (i) => arms[i].pts[2];

  const glove = (x, y) => { p.dot(x, y, 5.5 * u); if (opts.glove) p.dot(x, y, 4 * u, opts.glove); };
  if (hold === "spray") { // hand pump spray bottle, nozzle toward +x (screen right), liquid colour opts.liquid
    const [hx, hy] = hand(1), lq = opts.liquid || "#8a5a24";
    const bt = rrect(hx - 11 * u, hy + 4 * u, hx + 11 * u, hy + 44 * u, 6 * u);
    p.poly(bt, "#e6f2f4", 2.2 * u); p.clip(bt, () => { p.poly([[hx - 14 * u, hy + 16 * u], [hx + 14 * u, hy + 14 * u], [hx + 14 * u, hy + 46 * u], [hx - 14 * u, hy + 46 * u]], lq, 0); p.stroke([[hx - 6 * u, hy + 10 * u], [hx - 6 * u, hy + 38 * u]], 2.4 * u, "#ffffff99"); });
    p.inkRing(bt, 2.2 * u, 0);
    p.poly(rrect(hx - 6 * u, hy - 12 * u, hx + 8 * u, hy + 5 * u, 3 * u), "#2f8a4a", 2 * u);
    p.poly([[hx + 6 * u, hy - 10 * u], [hx + 20 * u, hy - 8 * u], [hx + 20 * u, hy - 3 * u], [hx + 6 * u, hy - 2 * u]], "#2f8a4a", 1.8 * u);
    p.stroke([[hx + 2 * u, hy - 2 * u], [hx + 6 * u, hy + 10 * u]], 2.4 * u, "#2f8a4a");
    glove(hx, hy);
    const k = opts.spray || 0; if (k > 0) { const g = p.g; g.save(); const ph = opts.sprayPh || 0, dy = opts.sprayDy ?? 0.15;
      for (let i = 0; i < 90; i++) { const t = ((i * 0.381 + ph) % 1), a = (i * 2.399) % 1 - 0.5, d = (6 + 115 * t) * u;
        g.globalAlpha = Math.min(1, k * 1.6) * (0.95 - 0.55 * t);
        p.ell(hx + 22 * u + d, hy - 6 * u + d * (dy * t + a * 0.6), (2.2 + 5.5 * t) * u, (2.2 + 5.5 * t) * u, i % 3 ? "#ffffff" : "#e2c48e", 0); }
      g.restore(); } }
  if (hold === "lance") { // knapsack sprayer wand (tank via opts.tank), toxic mist opts.spray
    const [hx, hy] = hand(1), ex = hx + 46 * u, ey = hy + 40 * u;
    p.stroke(curve([tcx + 0.9 * T.a, torsoBot - 0.1 * HH], [hx - 10 * u, hy + 50 * u], [hx, hy + 4 * u]), 3 * u, "#2a2a30");
    p.band([[hx - 6 * u, hy - 6 * u], [ex, ey]], "#c9ced6", 4 * u, 1.4 * u, "round");
    p.poly([[ex - 3 * u, ey - 5 * u], [ex + 8 * u, ey - 2 * u], [ex + 6 * u, ey + 7 * u], [ex - 4 * u, ey + 4 * u]], "#3a3a40", 1.4 * u);
    glove(hx, hy);
    const k = opts.spray || 0; if (k > 0) { const g = p.g; g.save(); const ph = opts.sprayPh || 0;
      for (let i = 0; i < 40; i++) { const t = ((i * 0.381 + ph) % 1), a = (i * 2.399) % 1 - 0.5, d = (8 + 80 * t) * u;
        g.globalAlpha = Math.min(1, k * 1.5) * (0.6 - 0.4 * t);
        p.ell(ex + 6 * u + d * 0.7, ey + 4 * u + d * (0.5 + a * 0.8), (6 + 16 * t) * u, (5 + 13 * t) * u, i % 3 ? "#b9e05a" : "#e2f4a0", 0); }
      g.restore(); } }
  if (hold === "sawi") { const [hx, hy] = hand(1);
    for (let i = 0; i < 7; i++) { const a = -60 + i * 20; p.stroke([[hx, hy - 4 * u], [hx + Math.sin(a * Math.PI / 180) * 26 * u, hy - 30 * u]], 3.2 * u, "#e8f2d0"); }
    for (let i = 0; i < 7; i++) { const a = -66 + i * 22, r = 34 * u; p.ell(hx + Math.sin(a * Math.PI / 180) * r, hy - 34 * u - Math.cos(a * Math.PI / 180) * r * 0.9, 16 * u, 26 * u, i % 2 ? "#5fb043" : "#4a9a36", 2 * u, 0, 360, a); }
    p.ell(hx, hy - 30 * u, 13 * u, 22 * u, "#7cc95a", 2 * u); glove(hx, hy); }
  if (hold === "pest") { // expensive imported pesticide bottle held up: dark bottle, red label with a skull
    const [hx, hy] = hand(1), x = hx, y = hy - 30 * u;
    const bt = rrect(x - 16 * u, y - 26 * u, x + 16 * u, y + 30 * u, 6 * u);
    p.poly(rrect(x - 6 * u, y - 36 * u, x + 6 * u, y - 24 * u, 2 * u), "#e8c43a", 1.8 * u);
    p.gradFill(bt, "#2c3e7a", "#1a2450", light); p.inkRing(bt, 2.4 * u, 0);
    p.poly(rrect(x - 13 * u, y - 10 * u, x + 13 * u, y + 20 * u, 3 * u), "#d42f2f", 1.4 * u);
    p.ell(x, y + 1 * u, 6.5 * u, 6 * u, "#ffffff", 0); p.poly(rrect(x - 4 * u, y + 5 * u, x + 4 * u, y + 10 * u, 1 * u), "#ffffff", 0);
    p.dot(x - 2.5 * u, y + 1 * u, 1.8 * u); p.dot(x + 2.5 * u, y + 1 * u, 1.8 * u);
    p.stroke([[x - 9 * u, y + 12 * u], [x + 9 * u, y + 18 * u]], 2.2 * u, "#ffffff"); p.stroke([[x + 9 * u, y + 12 * u], [x - 9 * u, y + 18 * u]], 2.2 * u, "#ffffff");
    p.stroke([[x - 10 * u, y - 20 * u], [x - 10 * u, y + 24 * u]], 2.4 * u, "#ffffff55");
    glove(hx, hy); }
  if (hold === "tea" || hold === "cup") { const [hx, hy] = hand(1); cupAt(p, hx, hy - 6 * u, u, opts.steam ?? (hold === "tea")); p.dot(hx + 10 * u, hy, 5 * u); }
  if (hold === "phone") { const [hx, hy] = hand(1); phoneAt(p, hx, hy - 14 * u, u, opts.screen || "#111418"); p.dot(hx, hy, 5.5 * u); }
  if (hold === "phone2") { const [ax, ay] = hand(0), [bx, by] = hand(1); const mx = (ax + bx) / 2, my = (ay + by) / 2; phoneAt(p, mx, my - 16 * u, u * 1.2, opts.screen || "#111418"); p.dot(ax, ay, 5.5 * u); p.dot(bx, by, 5.5 * u); }
  if (hold === "jar") { const [ax, ay] = hand(0), [bx, by] = hand(1); const mx = (ax + bx) / 2, my = Math.max(ay, by); jarAt(p, mx, my + 6 * u, u, opts.lid ?? 0); p.dot(ax, ay + 4 * u, 5.5 * u); if (R !== "lid") p.dot(bx, by + 4 * u, 5.5 * u); }
  if (hold === "ladle") { const [hx, hy] = hand(1); p.stroke([[hx, hy], [hx + 30 * u, hy + 46 * u]], 3 * u, "#9aa2ad"); p.ell(hx + 34 * u, hy + 52 * u, 11 * u, 6 * u, "#aeb6bf", 2 * u); p.dot(hx, hy, 5.5 * u); }
  if (hold === "bowl" || hold === "bowlEat") { const [ax, ay] = hand(0); const bx = hold === "bowl" ? (ax + hand(1)[0]) / 2 : ax + 10 * u, by = hold === "bowl" ? Math.max(ay, hand(1)[1]) : ay;
    const bw = 30 * u; p.poly([[bx - bw, by - 8 * u], [bx + bw, by - 8 * u], [bx + bw * 0.62, by + 18 * u], [bx - bw * 0.62, by + 18 * u]], "#f4f1e8", 2.4 * u);
    p.ell(bx, by - 8 * u, bw, 7 * u, opts.soup || "#d8452a", 2 * u); for (let i = 0; i < 5; i++) p.ell(bx - 18 * u + i * 9 * u, by - 9 * u + (i % 2) * 2 * u, 5 * u, 2.5 * u, "#f3d9a8", 0.8 * u);
    p.stroke([[bx - bw * 0.8, by + 2 * u], [bx + bw * 0.8, by + 2 * u]], 2 * u, "#c84a3a");
    if (opts.steam) for (const sd of [-1, 0, 1]) { const pts = []; for (let i = 0; i < 9; i++) pts.push([bx + sd * 12 * u + Math.sin(i * 0.9 + sd + (opts.steam || 0)) * 3 * u, by - 14 * u - i * 4 * u]); p.stroke(pts, 2 * u, "#ffffffbb"); }
    p.dot(ax, ay, 5.5 * u); if (hold === "bowl") p.dot(hand(1)[0], hand(1)[1], 5.5 * u);
    if (hold === "bowlEat") { const [hx, hy] = hand(1); p.stroke([[hx, hy], [hx - 4 * u, hy + 22 * u]], 2.6 * u, "#c9ced6"); p.ell(hx - 4 * u, hy + 4 * u, 5 * u, 3.5 * u, "#c9ced6", 1.2 * u); p.dot(hx, hy + 8 * u, 5.5 * u); } }
  if (hold === "kerupuk") { const [hx, hy] = hand(1); const kk = opts.kenyal || 0, kx = hx + 4 * u, ky = hy - 22 * u;
    if (kk < 0.5) { p.poly(rrect(kx - 16 * u, ky - 12 * u, kx + 16 * u, ky + 12 * u, 4 * u), "#f2b8c8", 2.2 * u); p.stroke([[kx - 10 * u, ky - 4 * u], [kx + 10 * u, ky + 2 * u]], 1.4 * u, "#d88aa0"); }
    else { const pts = []; for (let i = 0; i <= 24; i++) { const a = i / 24 * Math.PI * 2; pts.push([kx + Math.cos(a) * (22 + 4 * Math.sin(a * 5)) * u, ky + 4 * u + Math.sin(a) * (14 + 3 * Math.cos(a * 4)) * u]); } p.poly(pts, "#f6dcc0", 2.2 * u); p.stroke([[kx - 12 * u, ky + 2 * u], [kx, ky + 8 * u], [kx + 12 * u, ky + 2 * u]], 1.4 * u, "#d9b48a"); }
    p.dot(hx, hy, 5.5 * u); }
  if (hold === "spoon") { const [hx, hy] = hand(1); p.stroke([[hx, hy], [hx - 3 * u, hy + 24 * u]], 2.6 * u, "#c9ced6"); p.ell(hx - 2 * u, hy + 2 * u, 6 * u, 4 * u, "#c9ced6", 1.2 * u); if (opts.rice) p.ell(hx - 2 * u, hy, 5 * u, 3 * u, "#ffffff", 0.8 * u); p.dot(hx, hy + 9 * u, 5.5 * u); }
  if (hold === "glass") { const [hx, hy] = hand(1); const x = hx, y = hy - 8 * u; p.poly([[x - 12 * u, y - 18 * u], [x + 12 * u, y - 18 * u], [x + 10 * u, y + 14 * u], [x - 10 * u, y + 14 * u]], "#e6f6fa", 2.2 * u); p.poly([[x - 11 * u, y - 6 * u], [x + 11 * u, y - 6 * u], [x + 10 * u, y + 13 * u], [x - 10 * u, y + 13 * u]], "#9fd4ff", 0); p.stroke([[x - 7 * u, y - 14 * u], [x - 6 * u, y + 8 * u]], 2 * u, "#ffffffaa"); p.dot(hx + 9 * u, hy, 5.5 * u); }
  if (hold === "kettle") { const [hx, hy] = hand(1); kettleAt(p, hx, hy, u, opts.tip || 0); p.dot(hx, hy, 5.5 * u); }
  if (hold === "book") { const [ax, ay] = hand(0), [bx, by] = hand(1); const mx = (ax + bx) / 2, my = (ay + by) / 2; p.poly(rrect(mx - 34 * u, my - 24 * u, mx + 34 * u, my + 18 * u, 3 * u), "#f4efe0", 2.4 * u); p.stroke([[mx, my - 24 * u], [mx, my + 18 * u]], 1.6 * u); for (let i = 0; i < 4; i++) for (const s of [-1, 1]) p.stroke([[mx + s * 6 * u, my - 14 * u + i * 8 * u], [mx + s * 28 * u, my - 14 * u + i * 8 * u]], 1.1 * u, "#8a90a8"); p.dot(mx - 34 * u, my + 16 * u, 5.5 * u); p.dot(mx + 34 * u, my + 16 * u, 5.5 * u); }
};

const cupAt = (p, x, y, u, steam) => {
  p.ell(x, y + 12 * u, 20 * u, 5 * u, "#f2efe6", 2 * u);
  p.poly([[x - 13 * u, y - 10 * u], [x + 13 * u, y - 10 * u], [x + 10 * u, y + 10 * u], [x - 10 * u, y + 10 * u]], "#f7f3ea", 2.2 * u);
  p.ell(x, y - 10 * u, 13 * u, 3.5 * u, "#9a5a2a", 1.6 * u);
  p.arc(x + 14 * u, y - 1 * u, 5 * u, 6 * u, -80, 80, 2.2 * u);
  p.stroke([[x - 8 * u, y - 2 * u], [x - 6 * u, y + 6 * u]], 1.6 * u, "#c84a3a");
  if (steam) for (const s of [-1, 1]) { const pts = []; for (let i = 0; i < 10; i++) pts.push([x + s * 5 * u + Math.sin(i * 0.9 + s) * 3 * u, y - 14 * u - i * 3 * u]); p.stroke(pts, 1.8 * u, "#ffffffcc"); }
};
const phoneAt = (p, x, y, u, screen) => {
  p.poly(rrect(x - 9 * u, y - 16 * u, x + 9 * u, y + 16 * u, 3 * u), "#2a2c33", 2 * u);
  p.poly(rrect(x - 7 * u, y - 13.5 * u, x + 7 * u, y + 13.5 * u, 1.5 * u), screen, 0);
};
const jarAt = (p, x, y, u, lid) => {
  const pts = rrect(x - 17 * u, y - 18 * u, x + 17 * u, y + 20 * u, 6 * u);
  p.poly(pts, "#cfe6ee", 2.4 * u);
  p.clip(pts, () => { p.poly([[x - 20 * u, y - 4 * u], [x + 20 * u, y - 8 * u], [x + 20 * u, y + 22 * u], [x - 20 * u, y + 22 * u]], "#c2301f", 0); for (let i = 0; i < 6; i++) p.dot(x - 12 * u + i * 5 * u, y + 2 * u + (i % 3) * 5 * u, 1.6 * u, "#f0a050"); p.stroke([[x - 11 * u, y - 14 * u], [x - 11 * u, y + 14 * u]], 3 * u, "#ffffff88"); });
  p.inkRing(pts, 2.4 * u, 0);
  const ly = y - 22 * u - lid * 12 * u, lr = lid * 12;
  const lp = rotPts(rrect(x - 18 * u, ly - 5 * u, x + 18 * u, ly + 5 * u, 2.5 * u), rad(lr), x, ly);
  p.poly(lp, "#d9a845", 2.2 * u);
  for (let i = -3; i <= 3; i++) p.stroke(rotPts([[x + i * 4.5 * u, ly - 4 * u], [x + i * 4.5 * u, ly + 4 * u]], rad(lr), x, ly), 1 * u, "#9a7426");
};
const kettleAt = (p, x, y, u, tip) => {
  const g = p.g; g.save(); g.translate(x, y); g.rotate(-tip * 0.6); g.translate(-x, -y);
  const by = y + 26 * u;
  p.poly([[x + 6 * u, by - 10 * u], [x + 40 * u, by - 20 * u], [x + 44 * u, by - 26 * u], [x + 12 * u, by + 2 * u]], "#9aa2ad", 2 * u);
  p.ell(x - 10 * u, by, 24 * u, 18 * u, "#aeb6bf", 2.4 * u);
  p.ell(x - 10 * u, by - 18 * u, 8 * u, 3 * u, "#7f8790", 1.6 * u);
  p.arc(x - 10 * u, by - 14 * u, 18 * u, 16 * u, 200, 340, 2.6 * u);
  g.restore();
};

/** ZZZ */
export const fxZ = (p, t) => {
  const g = p.g; g.save(); g.font = "900 120px Arial Black, Arial"; g.lineJoin = "round";
  for (let i = 0; i < 3; i++) {
    const k = (t + i / 3) % 1, x = 220 + i * 70 + Math.sin(k * 6) * 20, y = 700 - k * 500, s = 0.5 + k * 0.7;
    g.save(); g.translate(x, y); g.scale(s, s); g.globalAlpha = Math.min(1, (1 - k) * 2.5);
    g.lineWidth = 16; g.strokeStyle = INK; g.strokeText("Z", 0, 0); g.fillStyle = "#ffffff"; g.fillText("Z", 0, 0); g.restore();
  }
  g.restore();
};
/** dust cloud puff (k 0..1 growth) */
export const fxDust = (p, k, col = "#e8dcc4") => {
  const g = p.g; g.save(); g.globalAlpha = Math.max(0, 1 - k * k);
  for (let i = 0; i < 7; i++) { const a = i / 7 * Math.PI * 2, r = 90 + 150 * k; p.ell(300 + Math.cos(a) * r, 520 + Math.sin(a) * r * 0.6, 120 + 60 * k, 100 + 50 * k, col, 12); }
  p.ell(300, 520, 170 + 110 * k, 140 + 80 * k, col, 0);
  g.restore();
};
export const fxDrip = (p) => p.ell(300, 500, 40, 64, "#9fd4ff", 10);
/** text bubble / label card: lines of bold text in a rounded box. centred at design (300, 500) */
export const fxText = (p, lines, o = {}) => {
  const g = p.g, { fs = 64, bg = "#fffdf4", fg = INK, pad = 26, w = 0, alpha = 1, hi = null } = o;
  g.save(); g.globalAlpha = alpha; g.font = `900 ${fs}px "Segoe UI", Arial`; g.textAlign = "center"; g.textBaseline = "middle";
  const tw = w || Math.max(...lines.map((l) => g.measureText(l).width)) + pad * 2, th = lines.length * fs * 1.15 + pad * 1.4;
  const x0 = 300 - tw / 2, y0 = 500 - th / 2;
  if (bg) p.poly(rrect(x0, y0, x0 + tw, y0 + th, 22), bg, 7);
  lines.forEach((l, i) => { const y = y0 + pad * 0.7 + fs * 1.15 * (i + 0.5); if (!bg || o.stroke) { g.lineJoin = "round"; g.lineWidth = o.sw || fs * 0.16; g.strokeStyle = o.stroke || INK; g.strokeText(l, 300, y); } g.fillStyle = hi && hi[i] ? hi[i] : fg; g.fillText(l, 300, y); });
  g.restore();
};
/** spray mist cone, nozzle at left (x 40, y 430), fans out to the right and down. k 0..1 strength, ph 0..1 loop */
export const fxMist = (p, k, ph = 0, cols = ["#ffffff", "#e2c48e"], spread = 1, am = 1) => {
  const g = p.g; g.save();
  const cx = 0.64, cy = 0.77; // aim: down-right
  for (let i = 0; i < 130; i++) { const t = ((i * 0.381 + ph) % 1), a = (i * 2.399) % 1 - 0.5, d = 6 + 380 * t, w = a * 0.75 * d * spread;
    g.globalAlpha = Math.min(1, k * am * (0.75 - 0.5 * t));
    const r = (3 + 13 * t) * spread; p.ell(40 + d * cx - w * cy, 430 + d * cy + w * cx, r, r * 0.9, cols[i % 3 ? 0 : 1], 0); }
  g.globalAlpha = k * 0.12; p.poly([[40, 430], [40 + 380 * cx + 110 * cy, 430 + 380 * cy - 110 * cx], [40 + 380 * cx - 110 * cy, 430 + 380 * cy + 110 * cx]], "#ffffff", 0);
  g.restore();
};
/** caterpillar swarm crawling on leaves (lower part of card). t = frame */
export const fxSwarm = (p, t, n = 8, seed = 1) => {
  for (let i = 0; i < n; i++) { const dir = (i + seed) % 2 ? 1 : -1, x0 = 70 + ((i * 137 + seed * 53) % 460), y = 740 + ((i * 71 + seed * 31) % 210);
    const x = x0 + dir * ((t * 0.9 + i * 13) % 40);
    for (let k = 4; k >= 0; k--) { const px = x - dir * k * 15, py = y - Math.abs(Math.sin(t * 0.35 + k * 0.9 + i)) * 6;
      p.ell(px, py, k ? 12 : 14, k ? 12 : 14, k % 2 ? "#8fd14f" : "#6cbf38", 3.2); }
    const hx = x, hy = y - Math.abs(Math.sin(t * 0.35 + i)) * 6; p.dot(hx + dir * 5, hy - 3, 2.6, "#241726"); p.stroke([[hx + dir * 4, hy - 13], [hx + dir * 9, hy - 24]], 2.2); }
};
/** steam puffs (t 0..1 loop) */
export const fxSteam = (p, t) => {
  const g = p.g; g.save();
  for (let i = 0; i < 5; i++) { const k = (t + i / 5) % 1; g.globalAlpha = Math.min(1, k * 4) * (1 - k) * 0.85; p.ell(300 + Math.sin(k * 7 + i) * 50, 800 - k * 600, 40 + k * 70, 34 + k * 60, "#ffffff", 0); }
  g.restore();
};
/** outward arrows (expansion) around centre, t = 0..1 grow */
export const fxArrows = (p, t, col = "#e8402a", n = 6, r0 = 120) => {
  for (let i = 0; i < n; i++) {
    const a = i / n * Math.PI * 2, r = r0 + t * 70, x = 300 + Math.cos(a) * r, y = 500 + Math.sin(a) * r * 0.45, x2 = 300 + Math.cos(a) * (r + 90), y2 = 500 + Math.sin(a) * (r + 90) * 0.45;
    p.band([[x, y], [x2, y2]], col, 16, 4, "round");
    const ang = Math.atan2(y2 - y, x2 - x); p.poly([[x2 + Math.cos(ang) * 34, y2 + Math.sin(ang) * 34], [x2 + Math.cos(ang + 2.3) * 26, y2 + Math.sin(ang + 2.3) * 26], [x2 + Math.cos(ang - 2.3) * 26, y2 + Math.sin(ang - 2.3) * 26]], col, 4);
  }
};
export const headCenter = (seed = 3) => { const H = headBlob(seed, 118, 0), HH = 2 * H.b; return 975 - 1.38 * HH - 1.08 * HH - H.b; };
