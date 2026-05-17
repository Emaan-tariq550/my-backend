// Allowed institutional email domains
const ALLOWED_DOMAINS = [
  'school.edu',
  'university.edu',
  'college.edu',
  'itu.edu.pk',
  'nust.edu.pk',
  'lums.edu.pk',
  'uet.edu.pk',
  'comsats.edu.pk',
  'ucp.edu.pk',
  'fast.edu.pk',
  'bahria.edu.pk',
  'giki.edu.pk',
  'szabist.edu.pk',
  'pucit.edu.pk'
];

const BLOCKED_DOMAINS = ['gmail.com', 'yahoo.com', 'hotmail.com', 'outlook.com', 'live.com'];

const validateInstitutionalEmail = (email) => {
  if (!email || typeof email !== 'string') {
    return { valid: false, message: 'Email is required' };
  }

  const emailLower = email.toLowerCase().trim();
  const emailRegex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;

  if (!emailRegex.test(emailLower)) {
    return { valid: false, message: 'Invalid email format' };
  }

  const domain = emailLower.split('@')[1];

  if (BLOCKED_DOMAINS.includes(domain)) {
    return { valid: false, message: 'Personal emails (Gmail, Yahoo, etc.) are not allowed. Use your institutional email.' };
  }

  const isAllowed = ALLOWED_DOMAINS.some(allowed => 
    domain === allowed || domain.endsWith('.' + allowed) || domain.endsWith('.edu') || domain.endsWith('.edu.pk')
  );

  if (!isAllowed) {
    return { valid: false, message: 'Only institutional emails (.edu, .edu.pk) are allowed' };
  }

  return { valid: true, message: 'Valid institutional email' };
};

const validatePasswordStrength = (password) => {
  const errors = [];
  
  if (password.length < 8) errors.push('At least 8 characters');
  if (!/[A-Z]/.test(password)) errors.push('At least one uppercase letter');
  if (!/[a-z]/.test(password)) errors.push('At least one lowercase letter');
  if (!/[0-9]/.test(password)) errors.push('At least one number');
  if (!/[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/.test(password)) errors.push('At least one special character');
  
  return {
    valid: errors.length === 0,
    errors,
    strength: errors.length === 0 ? 'strong' : errors.length <= 2 ? 'medium' : 'weak'
  };
};

module.exports = { validateInstitutionalEmail, validatePasswordStrength, ALLOWED_DOMAINS };