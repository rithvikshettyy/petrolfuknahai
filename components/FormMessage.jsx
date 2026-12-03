export default function FormMessage({ id, message }) {
  const { text = '', type = '' } = message || {};
  return (
    <p id={id} className={'form-message' + (type ? ' ' + type : '')} role="status" aria-live="polite">
      {text}
    </p>
  );
}
