export default function RentalCheckPath({ animated, ...props }) {
  return (
    <path
      d="m5 12 4 4L19 6"
      pathLength="1"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={animated ? "rental-check-draw" : undefined}
      {...props}
    />
  );
}
