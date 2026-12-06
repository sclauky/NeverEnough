interface LoadingStateProps {
  message?: string;
}

export default function LoadingState({
  message = "Chargement...",
}: LoadingStateProps) {
  return (
    <p role="status" aria-live="polite">
      {message}
    </p>
  );
}
