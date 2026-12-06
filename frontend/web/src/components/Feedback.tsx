interface FeedbackProps {
  message: string;
  type: "success" | "error" | "info";
}

export default function Feedback({ message, type }: FeedbackProps) {
  return (
    <p
      role={type === "error" ? "alert" : "status"}
      aria-live="polite"
      data-type={type}
    >
      {message}
    </p>
  );
}
