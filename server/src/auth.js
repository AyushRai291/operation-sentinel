import jwt from 'jsonwebtoken';

export const issueToken = (user, secret) => jwt.sign(
  { sub: user.id, username: user.username, role: user.role },
  secret,
  { expiresIn: '8h', issuer: 'operation-sentinel' },
);

export const requireAuth = (secret) => (request, response, next) => {
  const token = request.headers.authorization?.replace(/^Bearer\s+/i, '');
  if (!token) return response.status(401).json({ error: 'Authentication required' });
  try {
    request.user = jwt.verify(token, secret, { issuer: 'operation-sentinel' });
    return next();
  } catch {
    return response.status(401).json({ error: 'Invalid or expired token' });
  }
};
