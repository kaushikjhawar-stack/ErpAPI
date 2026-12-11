import { getStorageItem, setStorageItem, removeStorageItem } from '../utils/storage';

export const SESSION_KEY = 'erp_auth_session';
const SESSION_DURATION_MS = 8 * 60 * 60 * 1000; // 8 hours

const DEMO_USER = {
  email: 'admin@manufacturingerp.com',
  name: 'Admin User',
  role: 'Administrator',
};

function isValidSession(session) {
  if (!session || typeof session !== 'object') return false;
  if (typeof session.email !== 'string' || !session.email.trim()) return false;
  if (typeof session.name !== 'string' || !session.name.trim()) return false;
  if (typeof session.role !== 'string' || !session.role.trim()) return false;
  if (typeof session.expiresAt !== 'number' || Number.isNaN(session.expiresAt)) return false;
  if (Date.now() >= session.expiresAt) return false;
  return session.email.toLowerCase() === DEMO_USER.email;
}

export function getCurrentUser() {
  const session = getStorageItem(SESSION_KEY, null);
  if (!isValidSession(session)) {
    if (session !== null) {
      removeStorageItem(SESSION_KEY);
    }
    return null;
  }
  return session;
}

export async function verifySession() {
  // Future backend integration: replace with GET /api/auth/me
  return getCurrentUser();
}

export function login(email, password) {
  return new Promise((resolve, reject) => {
    setTimeout(() => {
      const normalizedEmail = email.trim().toLowerCase();

      if (normalizedEmail === DEMO_USER.email && password === 'Admin@123') {
        const now = Date.now();
        const sessionUser = {
          email: DEMO_USER.email,
          name: DEMO_USER.name,
          role: DEMO_USER.role,
          loggedInAt: new Date(now).toISOString(),
          expiresAt: now + SESSION_DURATION_MS,
        };
        setStorageItem(SESSION_KEY, sessionUser);
        resolve(sessionUser);
      } else {
        reject(new Error('Invalid email or password.'));
      }
    }, 300);
  });
}

export function logout() {
  removeStorageItem(SESSION_KEY);
}