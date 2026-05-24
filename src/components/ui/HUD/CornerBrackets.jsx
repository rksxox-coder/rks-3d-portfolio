/**
 * Decorative L-shaped corner brackets that frame the viewport. Each
 * corner is an absolutely positioned <svg> so the strokes stay crisp
 * at any DPR. Pointer events are disabled so they never block input
 * to the canvas underneath.
 */
export function CornerBrackets() {
  const stroke = 'rgba(124, 243, 255, 0.55)';

  /**
   * @param {{
   *   className: string;
   *   d: string;
   * }} props
   */
  const Corner = ({ className, d }) => (
    <svg
      className={`pointer-events-none absolute h-7 w-7 ${className}`}
      viewBox="0 0 28 28"
      fill="none"
      aria-hidden="true"
    >
      <path d={d} stroke={stroke} strokeWidth="1.5" strokeLinecap="square" />
    </svg>
  );

  return (
    <>
      <Corner className="left-4 top-4"            d="M0 0 H22 M0 0 V22" />
      <Corner className="right-4 top-4"           d="M28 0 H6 M28 0 V22" />
      <Corner className="left-4 bottom-4"         d="M0 28 H22 M0 28 V6" />
      <Corner className="right-4 bottom-4"        d="M28 28 H6 M28 28 V6" />
    </>
  );
}
