import useMotionOnce from "../hooks/useMotionOnce";
import RentalCheckPath from "./RentalCheckPath";
import { CalendarDays, Camera } from "lucide-react";

export default function RentalHandover() {
  const [playing, finish] = useMotionOnce(true);
  return (
    <svg
      className={playing ? "market-handover is-playing" : "market-handover"}
      viewBox="0 0 440 222"
      role="img"
      aria-label="A customer requests a camera, the supplier approves, and the camera passes to the customer."
      focusable="false"
    >
      <defs>
        <pattern
          id="handover-grid"
          width="16"
          height="16"
          patternUnits="userSpaceOnUse"
        >
          <circle cx="8" cy="8" r="1" fill="#41516b" />
        </pattern>
      </defs>
      <rect
        x="1"
        y="1"
        width="438"
        height="220"
        rx="18"
        fill="#15233b"
        stroke="#34425a"
      />
      <rect
        x="2"
        y="2"
        width="436"
        height="218"
        rx="17"
        fill="url(#handover-grid)"
      />
      <g fill="none" strokeLinecap="round" strokeLinejoin="round">
        <path d="M28 171h384" stroke="#68778e" />

        {/* Supplier behind the pickup counter. */}
        <g stroke="#d7e1ed" strokeWidth="2.2">
          <path d="M37 104V80h100v24M42 80l10-14h69l11 14" fill="#253852" />
          <path
            d="m33 91 8-12h92l8 12v5c0 7-14 8-18 0-4 8-15 8-20 0-4 8-15 8-20 0-4 8-15 8-20 0-5 8-16 8-21 0-3 7-9 6-9 0Z"
            fill="#647895"
          />
          <path d="m62 80-4 11m21-11-1 11m20-11 2 11m17-11 4 11M40 103v43m94-43v43" />
          <path d="M71 145v-5a17 17 0 0 1 34 0v5" fill="#41536e" />
          <circle cx="88" cy="117" r="9" fill="#243752" />
          <path d="M34 147h109v8H34zM40 156v15h97v-15" fill="#263952" />
        </g>

        {/* Customer extends an arm toward the arriving camera. */}
        <g stroke="#d7e1ed" strokeWidth="2.4">
          <path d="M338 171v-39c0-10 8-18 19-18s20 8 20 18v39" fill="#41536e" />
          <path
            d="M346 95a11 11 0 1 0 22 0v-4a11 11 0 0 0-22 0z"
            fill="#273a54"
          />
          <path d="M343 89h24l-2-6c-4-9-18-8-20 1z" fill="#647895" />
          <path
            d="m347 127-10 14-22 2c-5 0-7 8-1 9l28-2 14-17"
            fill="#41536e"
          />
          <path d="M368 144v27" />
        </g>
        <path
          d="M167 147q50-27 103-5m-6-8 7 9-12 2"
          stroke="#b99c61"
          strokeWidth="1.8"
          strokeDasharray="3 5"
        />

        <g className="market-handover-camera" onAnimationEnd={finish}>
          <circle
            cx="0"
            cy="0"
            r="24"
            fill="#ffc52f"
            stroke="#142137"
            strokeWidth="3"
          />
          <Camera
            x="-14"
            y="-14"
            width="28"
            height="28"
            color="#142137"
            strokeWidth="1.8"
          />
        </g>

        <g className="market-handover-request">
          <path
            d="M117 19h207a9 9 0 0 1 9 9v30a9 9 0 0 1-9 9H135l-13 9v-9h-5a9 9 0 0 1-9-9V28a9 9 0 0 1 9-9Z"
            fill="#faf9f6"
            stroke="#dbe2ea"
          />
          <CalendarDays
            x="121"
            y="32"
            width="20"
            height="20"
            color="#344661"
            strokeWidth="1.8"
          />
          <text x="151" y="48" fill="#142137" fontSize="15" fontWeight="650">
            Camera request
          </text>
          <circle cx="310" cy="43" r="12" fill="#ffe6a1" />
          <g transform="translate(300 33) scale(.84)">
            <RentalCheckPath animated={playing} stroke="#263245" strokeWidth="2.75" />
          </g>
        </g>
      </g>
      <g fill="#dbe1eb" textAnchor="middle" fontSize="15" fontWeight="600">
        <text x="87" y="199">
          Supplier
        </text>
        <text x="356" y="199">
          Customer
        </text>
      </g>
    </svg>
  );
}
