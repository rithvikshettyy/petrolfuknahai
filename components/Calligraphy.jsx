// The "petrolfuknahai" calligraphy wordmark. Drawn as a CSS mask so its colour follows `color`.
// Pass `label` when it carries meaning; without one it is decorative and hidden from screen readers.
export default function Calligraphy({ className = '', label }) {
  return label
    ? <span className={('calligraphy ' + className).trim()} role="img" aria-label={label} />
    : <span className={('calligraphy ' + className).trim()} aria-hidden="true" />;
}
