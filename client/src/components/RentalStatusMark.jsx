import { useState } from "react";
import useMotionOnce from "../hooks/useMotionOnce";
import RentalCheckPath from "./RentalCheckPath";

export function RentalApprovalIcon({ animated }) {
  const [playing, finish] = useMotionOnce(animated);
  return (
    <svg
      viewBox="0 0 24 24"
      width="15"
      height="15"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="shrink-0"
      aria-hidden="true"
    >
      <RentalCheckPath animated={playing} onAnimationEnd={finish} />
    </svg>
  );
}

export default function RentalStatusMark({ status, dotClass }) {
  // Rows and detail panels are keyed by rental ID. Only a mounted pending
  // booking can transition into an animated approval.
  const [initialStatus] = useState(status);
  if (status === "approved")
    return <RentalApprovalIcon animated={initialStatus === "pending"} />;
  return dotClass ? <span aria-hidden="true" className={dotClass} /> : null;
}
