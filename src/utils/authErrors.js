/**
 * Converts authentication error strings into short, clear messages
 * for everyday users.
 */
export function formatAuthError(rawError, mode = 'login') {
  const msg = (rawError || '').trim();
  const lower = msg.toLowerCase();

  if (
    lower.includes('network') ||
    lower.includes('failed to fetch') ||
    lower.includes('timeout') ||
    lower.includes('econnrefused')
  ) {
    return {
      title: 'Connection Issue',
      message: 'Please check your internet and try again.',
    };
  }

  if (mode === 'login') {
    if (lower.includes('access denied')) {
      return {
        title: 'Access Denied',
        message: msg,
      };
    }

    if (
      !msg ||
      lower.includes('invalid') ||
      lower.includes('bad credentials') ||
      lower.includes('unauthorized') ||
      lower.includes('401') ||
      lower.includes('incorrect') ||
      lower.includes('wrong') ||
      lower.includes('not found') ||
      lower.includes('authentication failed')
    ) {
      return {
        title: 'Incorrect Details',
        message: 'Wrong email or password. Please try again.',
      };
    }

    return {
      title: 'Login Failed',
      message: msg,
    };
  }

  // Signup mode
  if (
    lower.includes('already exists') ||
    lower.includes('already registered') ||
    lower.includes('duplicate') ||
    lower.includes('taken') ||
    lower.includes('409')
  ) {
    return {
      title: 'Already Registered',
      message: 'This email is already used. Please sign in instead.',
    };
  }

  if (lower.includes('password')) {
    return {
      title: 'Weak Password',
      message: 'Use at least 6 characters for your password.',
    };
  }

  if (lower.includes('email')) {
    return {
      title: 'Invalid Email',
      message: 'Please enter a valid email address.',
    };
  }

  return {
    title: 'Registration Failed',
    message: msg || 'Please check your details and try again.',
  };
}
