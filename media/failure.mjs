// Why a PDF cannot be shown. The host puts this into its error message.
const REASONS = {
  PasswordException: 'The PDF is password-protected.',
  InvalidPDFException: 'The file is damaged or not a PDF.',
};

export const failureReason = (error) => REASONS[error.name] ?? error.message;
