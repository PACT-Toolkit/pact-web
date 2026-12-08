export const InputTooLargeNotice = ({
  message,
  testId,
}: {
  message: string;
  testId: string;
}) => (
  <span role="alert" className="text-xs text-destructive" data-testid={testId}>
    {message}
  </span>
);
