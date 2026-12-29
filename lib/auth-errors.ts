/** Explains a Supabase Auth error without revealing whether an address has an account. */
export function authMessage(error: { code?: string; status?: number; name?: string }): string {
  switch (error.code) {
    case "invalid_credentials": return "That email and password do not match. Try again or reset your password.";
    case "email_not_confirmed": return "Please confirm your email first. We sent you a link when you joined.";
    case "over_request_rate_limit":
    case "over_email_send_rate_limit": return "Too many attempts. Please wait a few minutes and try again.";
    case "weak_password": return "That password is too easy to guess. Try a longer one.";
    case "same_password": return "Choose a password that is different from your current one.";
    case "email_exists": return "That email address cannot be used.";
    case "signup_disabled": return "New registrations are closed at the moment.";
  }
  if (error.status === 429) return "Too many attempts. Please wait a few minutes and try again.";
  return "We could not complete that. Check your connection and try again.";
}
