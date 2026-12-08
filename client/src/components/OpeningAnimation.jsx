import { useCallback, useEffect, useRef, useState } from "react";
import { Building2, Camera, Check, Mountain } from "lucide-react";
import "./OpeningAnimation.css";

const SESSION_KEY = "rw_opening_seen";
const DURATION = 4.3;
const ROUTE_D =
  "M 190 139 C 132 139, 96 112, 108 74 C 120 36, 248 66, 286 118 C 314 156, 254 214, 190 214";

const clamp = (v, min = 0, max = 1) => Math.max(min, Math.min(max, v));
const invLerp = (a, b, v) => clamp((v - a) / (b - a));
const lerp = (a, b, t) => a + (b - a) * t;
const easeOutCubic = (t) => 1 - Math.pow(1 - t, 3);
const easeInOutCubic = (t) =>
  t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
const easeOutBack = (t) => {
  const c1 = 1.70158;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
};

function shouldPlayIntro(pathname) {
  if (typeof window === "undefined") return false;
  if (pathname !== "/") return false;
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    return false;
  }
  try {
    return window.sessionStorage.getItem(SESSION_KEY) !== "1";
  } catch {
    return true;
  }
}

export default function OpeningAnimation({ pathname }) {
  const [visible, setVisible] = useState(() => shouldPlayIntro(pathname));
  const refs = useRef({});
  const dayRefs = useRef([]);

  const finish = useCallback(() => {
    try {
      window.sessionStorage.setItem(SESSION_KEY, "1");
    } catch {
      // Ignore storage failures in restricted contexts.
    }
    setVisible(false);
  }, []);

  useEffect(() => {
    if (!visible) return undefined;

    const prevOverflow = document.documentElement.style.overflow;
    document.documentElement.style.overflow = "hidden";

    const onKeyDown = (event) => {
      if (event.key === "Escape") finish();
    };
    window.addEventListener("keydown", onKeyDown);

    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const onMotionChange = (event) => {
      if (event.matches) finish();
    };
    media.addEventListener("change", onMotionChange);

    const trailGold = refs.current.trailGold;
    const trailNavy = refs.current.trailNavy;
    const routeLen = trailGold ? trailGold.getTotalLength() : 420;
    if (trailGold) trailGold.setAttribute("stroke-dasharray", routeLen.toFixed(1));
    if (trailNavy) trailNavy.setAttribute("stroke-dasharray", routeLen.toFixed(1));

    let rafId = 0;
    let startTs = null;

    const renderFrame = (t) => {
      const r = refs.current;
      if (!r.overlay) return;

      // Beat 1 (0.00 - 0.68s): Centered launch emblem
      const b1In = easeOutCubic(invLerp(0.0, 0.24, t));
      const b1Out = easeInOutCubic(invLerp(0.46, 0.68, t));
      r.beat1.style.opacity = (b1In * (1 - b1Out)).toFixed(3);
      r.beat1.style.transform = `scale(${(lerp(0.86, 1.0, b1In) * lerp(1.0, 0.68, b1Out)).toFixed(3)})`;

      // Beat 2 & 3 (0.58 - 2.86s): Pin lock -> Roxas zoom-out simulation
      const simIn = easeOutCubic(invLerp(0.58, 0.82, t));
      const zoomOut = easeInOutCubic(invLerp(1.32, 1.78, t));
      const simCollapse = easeInOutCubic(invLerp(2.58, 2.86, t));
      const camScale = lerp(1.5, 1.0, zoomOut) * lerp(1.0, 0.68, simCollapse);
      r.camera.style.opacity = (simIn * (1 - simCollapse)).toFixed(3);
      r.camera.style.transform = `scale(${camScale.toFixed(3)})`;

      const glowScale = lerp(0.75, 1.15, easeOutCubic(invLerp(0.6, 3.3, t)));
      const glowOpacity = (1 - easeInOutCubic(invLerp(3.5, 4.15, t))) * 0.95;
      r.glow.style.opacity = glowOpacity.toFixed(3);
      r.glow.style.transform = `scale(${glowScale.toFixed(3)})`;

      // Hero pill
      const pillIn = easeOutCubic(invLerp(0.58, 0.85, t));
      const pillFill = easeOutCubic(invLerp(0.95, 1.24, t));
      const pillLabelIn = easeOutCubic(invLerp(1.05, 1.32, t));
      const pillSoften = easeInOutCubic(invLerp(1.55, 1.85, t));
      r.pillWrap.style.opacity = (pillIn * lerp(1.0, 0.82, pillSoften)).toFixed(3);
      r.pillWrap.style.transform = `translate(-50%, -50%) scale(${lerp(0.84, 1.0, pillIn).toFixed(3)})`;
      r.pillFill.style.transform = `scaleX(${pillFill.toFixed(3)})`;
      r.pillFill.style.opacity = pillFill.toFixed(3);
      r.pillLabel.style.opacity = pillLabelIn.toFixed(3);

      // Grid & dual SVG ribbon
      r.grid.style.opacity = easeOutCubic(invLerp(1.36, 1.72, t)).toFixed(3);
      const trailDraw = easeInOutCubic(invLerp(1.52, 2.5, t));
      if (trailGold) {
        trailGold.setAttribute(
          "stroke-dashoffset",
          (routeLen * (1 - trailDraw)).toFixed(1),
        );
      }
      if (trailNavy) {
        trailNavy.setAttribute(
          "stroke-dashoffset",
          (routeLen * (1 - clamp(trailDraw * 1.06 - 0.04))).toFixed(1),
        );
      }

      // Pin cursor tracks exact SVG curve via getPointAtLength
      const camW = r.camera.offsetWidth || 380;
      const camH = r.camera.offsetHeight || 290;
      const pinIn = invLerp(0.62, 0.76, t);
      const pinDrop = easeOutBack(invLerp(0.66, 0.98, t));
      const pinScale = lerp(1.0, 0.68, zoomOut);

      let px = (190 / 380) * camW;
      let py = (139 / 290) * camH + lerp(-44, 0, pinDrop);
      if (t > 1.52 && trailGold) {
        const pt = trailGold.getPointAtLength(routeLen * trailDraw);
        px = (pt.x / 380) * camW;
        py = (pt.y / 290) * camH;
      }
      r.pin.style.opacity = pinIn.toFixed(3);
      r.pin.style.transform = `translate(${px.toFixed(1)}px, ${py.toFixed(1)}px) scale(${pinScale.toFixed(3)})`;

      // Gold lock-in ripple
      const pulseT = invLerp(0.94, 1.38, t);
      r.pulse.style.opacity =
        pulseT > 0 && pulseT < 1 ? ((1 - pulseT) * 0.9).toFixed(3) : "0";
      r.pulse.style.transform = `scale(${lerp(0.8, 2.8, easeOutCubic(pulseT)).toFixed(3)})`;

      // Waypoint rental nodes
      const n1 = easeOutBack(invLerp(1.74, 1.98, t));
      r.node1.style.opacity = clamp(invLerp(1.72, 1.84, t)).toFixed(3);
      r.node1.style.transform = `translate(-50%, -125%) scale(${lerp(0.68, 1.0, n1).toFixed(3)})`;
      r.node1.classList.toggle("is-hit", t >= 1.86);

      const n2 = easeOutBack(invLerp(2.04, 2.28, t));
      r.node2.style.opacity = clamp(invLerp(2.02, 2.14, t)).toFixed(3);
      r.node2.style.transform = `translate(-50%, -125%) scale(${lerp(0.68, 1.0, n2).toFixed(3)})`;
      r.node2.classList.toggle("is-hit", t >= 2.16);

      const n3 = easeOutBack(invLerp(2.28, 2.52, t));
      r.node3.style.opacity = clamp(invLerp(2.26, 2.38, t)).toFixed(3);
      r.node3.style.transform = `translate(-50%, -125%) scale(${lerp(0.68, 1.0, n3).toFixed(3)})`;
      r.node3.classList.toggle("is-hit", t >= 2.42);

      // Calendar date range
      const dateIn = easeOutCubic(invLerp(1.78, 2.08, t));
      r.dates.style.opacity = dateIn.toFixed(3);
      r.dates.style.transform = `translate(-50%, ${lerp(12, 0, dateIn).toFixed(1)}px)`;
      dayRefs.current.forEach((node, idx) => {
        if (!node) return;
        const threshold = 1.96 + idx * 0.12;
        node.classList.toggle("is-selected", t >= threshold && idx < 3);
      });
      r.dateCheck.style.opacity = easeOutCubic(invLerp(2.3, 2.5, t)).toFixed(3);

      // Beat 4 (2.74 - 3.65s): Golden ring sweep + brand icon lockup
      const lockIn = easeOutCubic(invLerp(2.74, 3.05, t));
      const lockOut = easeInOutCubic(invLerp(3.58, 4.02, t));
      r.lockup.style.opacity = (lockIn * (1 - lockOut)).toFixed(3);
      r.lockup.style.transform = `scale(${(lerp(0.92, 1.0, lockIn) * lerp(1.0, 1.06, lockOut)).toFixed(3)})`;

      const ringSweep = easeInOutCubic(invLerp(2.74, 3.32, t));
      r.ringGold.setAttribute(
        "stroke-dashoffset",
        (352 * (1 - ringSweep)).toFixed(1),
      );
      r.ringNavy.setAttribute(
        "stroke-dashoffset",
        (308 * (1 - clamp(ringSweep * 1.15 - 0.1))).toFixed(1),
      );

      const cardPop = easeOutBack(invLerp(2.86, 3.24, t));
      r.iconCard.style.opacity = clamp(invLerp(2.84, 3.0, t)).toFixed(3);
      r.iconCard.style.transform = `scale(${lerp(0.68, 1.0, cardPop).toFixed(3)})`;

      const titleIn = easeOutCubic(invLerp(3.04, 3.34, t));
      r.title.style.opacity = titleIn.toFixed(3);
      r.title.style.transform = `translateY(${lerp(10, 0, titleIn).toFixed(1)}px)`;

      const subIn = easeOutCubic(invLerp(3.16, 3.44, t));
      r.sub.style.opacity = subIn.toFixed(3);
      r.sub.style.transform = `translateY(${lerp(8, 0, subIn).toFixed(1)}px)`;

      // Beat 5 (3.58 - 4.30s): Smooth dissolve onto the mounted landing page
      const reveal = easeInOutCubic(invLerp(3.58, 4.24, t));
      r.overlay.style.opacity = (1 - reveal).toFixed(3);
    };

    const tick = (ts) => {
      if (startTs === null) startTs = ts;
      const elapsed = Math.min(DURATION, (ts - startTs) / 1000);
      renderFrame(elapsed);
      if (elapsed >= DURATION) {
        finish();
        return;
      }
      rafId = window.requestAnimationFrame(tick);
    };

    renderFrame(0);
    rafId = window.requestAnimationFrame(tick);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener("keydown", onKeyDown);
      media.removeEventListener("change", onMotionChange);
      document.documentElement.style.overflow = prevOverflow;
    };
  }, [visible, finish]);

  if (!visible) return null;

  const setRef = (key) => (node) => {
    refs.current[key] = node;
  };

  return (
    <div
      ref={setRef("overlay")}
      className="rw-intro-overlay"
      role="presentation"
    >
      <div ref={setRef("glow")} className="rw-intro-glow" aria-hidden="true" />

      <button
        type="button"
        className="rw-intro-skip"
        onClick={finish}
        aria-label="Skip opening animation"
      >
        Skip
      </button>

      {/* Beat 1: Initial Launch Emblem */}
      <div
        ref={setRef("beat1")}
        className="rw-intro-beat1"
        aria-hidden="true"
      >
        <img src="/logo.png" alt="" width="84" height="84" />
      </div>

      {/* Beat 2 & 3: Zoom-out Roxas Rental Micro-Story */}
      <div
        ref={setRef("camera")}
        className="rw-intro-camera"
        aria-hidden="true"
      >
        <svg
          ref={setRef("grid")}
          className="rw-intro-grid"
          viewBox="0 0 380 290"
          preserveAspectRatio="none"
          fill="none"
        >
          <g stroke="#101b30" strokeOpacity="0.08" strokeWidth="1">
            <line x1="18" y1="54" x2="362" y2="54" />
            <line x1="18" y1="114" x2="362" y2="114" />
            <line x1="18" y1="174" x2="362" y2="174" />
            <line x1="18" y1="234" x2="362" y2="234" />
            <line x1="72" y1="18" x2="72" y2="258" />
            <line x1="150" y1="18" x2="150" y2="258" />
            <line x1="230" y1="18" x2="230" y2="258" />
            <line x1="308" y1="18" x2="308" y2="258" />
          </g>

          <g
            fill="#101b30"
            fillOpacity="0.34"
            fontSize="8.5"
            fontWeight="700"
            fontFamily="Inter, system-ui, sans-serif"
          >
            <text x="16" y="24">
              ROXAS
            </text>
            <text x="16" y="226">
              MINDORO
            </text>
          </g>

          <line
            x1="190"
            y1="18"
            x2="190"
            y2="246"
            stroke="#233f91"
            strokeOpacity="0.25"
            strokeWidth="1.2"
            strokeDasharray="3 4"
          />

          <path
            d={ROUTE_D}
            stroke="#101b30"
            strokeOpacity="0.1"
            strokeWidth="3"
            strokeLinecap="round"
            fill="none"
          />
          <path
            ref={setRef("trailGold")}
            d={ROUTE_D}
            stroke="#ffc52f"
            strokeWidth="4"
            strokeLinecap="round"
            fill="none"
          />
          <path
            ref={setRef("trailNavy")}
            d={ROUTE_D}
            stroke="#233f91"
            strokeWidth="1.6"
            strokeLinecap="round"
            fill="none"
          />
        </svg>

        <div ref={setRef("pillWrap")} className="rw-intro-pill-wrap">
          <div className="rw-intro-pill">
            <div ref={setRef("pillFill")} className="rw-intro-pill-fill" />
            <div ref={setRef("pillLabel")} className="rw-intro-pill-label">
              <span>Roxas Rentals</span>
              <span className="rw-intro-pill-tag">Nearby</span>
            </div>
          </div>
        </div>

        <div ref={setRef("pulse")} className="rw-intro-pulse" />
        <div ref={setRef("pin")} className="rw-intro-pin" />

        <div ref={setRef("node1")} className="rw-intro-node rw-intro-node--1">
          <span className="rw-intro-node-dot">
            <Camera size={11} strokeWidth={2.4} />
          </span>
          Camera <small>&#8369;850</small>
        </div>

        <div ref={setRef("node2")} className="rw-intro-node rw-intro-node--2">
          <span className="rw-intro-node-dot">
            <Mountain size={11} strokeWidth={2.4} />
          </span>
          Camping <small>&#8369;350</small>
        </div>

        <div ref={setRef("node3")} className="rw-intro-node rw-intro-node--3">
          <span className="rw-intro-node-dot">
            <Building2 size={11} strokeWidth={2.4} />
          </span>
          Apartment <small>Ready</small>
        </div>

        <div ref={setRef("dates")} className="rw-intro-dates">
          <span>Dates</span>
          <div className="rw-intro-days">
            {["10", "11", "12", "13"].map((day, idx) => (
              <span
                key={day}
                ref={(node) => {
                  dayRefs.current[idx] = node;
                }}
                className="rw-intro-day"
              >
                {day}
              </span>
            ))}
          </div>
          <span ref={setRef("dateCheck")} className="rw-intro-check">
            <Check size={11} strokeWidth={3} />
            Reserved
          </span>
        </div>
      </div>

      {/* Beat 4: Golden Ring Sweep + Rent-A-Way Lockup */}
      <div
        ref={setRef("lockup")}
        className="rw-intro-lockup"
        aria-hidden="true"
      >
        <div className="rw-intro-ring-stage">
          <svg
            className="rw-intro-ring-svg"
            viewBox="0 0 128 128"
            fill="none"
          >
            <circle
              cx="64"
              cy="64"
              r="56"
              stroke="#101b30"
              strokeOpacity="0.08"
              strokeWidth="2"
            />
            <circle
              ref={setRef("ringGold")}
              cx="64"
              cy="64"
              r="56"
              stroke="#ffc52f"
              strokeWidth="3"
              strokeLinecap="round"
              strokeDasharray="352"
              strokeDashoffset="352"
            />
            <circle
              ref={setRef("ringNavy")}
              cx="64"
              cy="64"
              r="49"
              stroke="#101b30"
              strokeOpacity="0.22"
              strokeWidth="1.2"
              strokeDasharray="308"
              strokeDashoffset="308"
            />
          </svg>
          <div ref={setRef("iconCard")} className="rw-intro-icon-card">
            <img src="/logo.png" alt="" width="60" height="60" />
          </div>
        </div>
        <div ref={setRef("title")} className="rw-intro-title">
          Rent-A-Way
        </div>
        <div ref={setRef("sub")} className="rw-intro-sub">
          Find better ways to save
        </div>
      </div>
    </div>
  );
}
