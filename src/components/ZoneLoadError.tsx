/** Inline "couldn't load areas" notice with a retry, for the signup forms. */
export default function ZoneLoadError({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <p className="text-[12px] text-red-300 mt-2">
      {message}{' '}
      <button type="button" onClick={onRetry} className="text-cyan2 font-semibold hover:underline">
        Try again
      </button>
    </p>
  );
}
