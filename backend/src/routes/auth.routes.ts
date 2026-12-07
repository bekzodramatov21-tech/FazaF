import { Router } from 'express';
import jwt from 'jsonwebtoken';
import { isMongoConnected } from '../config/db';
import { UserModel } from '../models/User';

const router = Router();

const JWT_SECRET = process.env.JWT_SECRET || 'fazaf-dev-secret-change-in-prod';
const FRONTEND_URL = process.env.FRONTEND_URL || process.env.CORS_ORIGIN || 'http://localhost:3000';

function getGoogleConfig() {
  const clientId = process.env.GOOGLE_CLIENT_ID || '';
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET || '';
  const redirectUri =
    process.env.GOOGLE_REDIRECT_URI ||
    `${process.env.BACKEND_URL || 'http://localhost:5000'}/api/auth/google/callback`;
  return { clientId, clientSecret, redirectUri };
}

function signUserToken(user: { id: string; email: string; name: string; avatar?: string }) {
  return jwt.sign(
    { sub: user.id, email: user.email, name: user.name, avatar: user.avatar },
    JWT_SECRET,
    { expiresIn: '7d' }
  );
}

async function upsertGoogleUser(profile: { email: string; name: string; picture?: string }) {
  if (isMongoConnected()) {
    let user = await UserModel.findOne({ email: profile.email.toLowerCase() });
    if (!user) {
      user = await UserModel.create({
        name: profile.name,
        email: profile.email.toLowerCase(),
        passwordHash: 'google-oauth',
      });
    }
    return {
      id: String(user._id),
      email: user.email,
      name: user.name,
      avatar: profile.picture,
    };
  }
  return {
    id: `google-${Buffer.from(profile.email).toString('base64url').slice(0, 12)}`,
    email: profile.email.toLowerCase(),
    name: profile.name,
    avatar: profile.picture,
  };
}

// 1. Redirect to Google OAuth consent screen
router.get('/google', (_req, res) => {
  const { clientId, redirectUri } = getGoogleConfig();
  if (!clientId) {
    return res.status(500).json({
      error: 'GOOGLE_CLIENT_ID sozlanmagan (.env ga qo‘shing)',
    });
  }
  const params = new URLSearchParams({
    client_id: clientId,
    redirect_uri: redirectUri,
    response_type: 'code',
    scope: 'openid email profile',
    access_type: 'offline',
    prompt: 'select_account',
  });
  res.redirect(`https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`);
});

// 2. Google OAuth callback
router.get('/google/callback', async (req, res) => {
  try {
    const code = req.query.code as string | undefined;
    if (!code) {
      return res.redirect(`${FRONTEND_URL}/auth/callback?error=missing_code`);
    }

    const { clientId, clientSecret, redirectUri } = getGoogleConfig();
    if (!clientId || !clientSecret) {
      return res.redirect(`${FRONTEND_URL}/auth/callback?error=google_not_configured`);
    }

    const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        code,
        client_id: clientId,
        client_secret: clientSecret,
        redirect_uri: redirectUri,
        grant_type: 'authorization_code',
      }),
    });

    if (!tokenRes.ok) {
      return res.redirect(`${FRONTEND_URL}/auth/callback?error=token_exchange_failed`);
    }

    const tokenData = (await tokenRes.json()) as { access_token?: string };
    if (!tokenData.access_token) {
      return res.redirect(`${FRONTEND_URL}/auth/callback?error=no_access_token`);
    }

    const userRes = await fetch('https://www.googleapis.com/oauth2/v2/userinfo', {
      headers: { Authorization: `Bearer ${tokenData.access_token}` },
    });
    if (!userRes.ok) {
      return res.redirect(`${FRONTEND_URL}/auth/callback?error=userinfo_failed`);
    }

    const profile = (await userRes.json()) as {
      email?: string;
      name?: string;
      picture?: string;
    };
    if (!profile.email) {
      return res.redirect(`${FRONTEND_URL}/auth/callback?error=no_email`);
    }

    const user = await upsertGoogleUser({
      email: profile.email,
      name: profile.name || profile.email.split('@')[0],
      picture: profile.picture,
    });
    const token = signUserToken(user);

    const redirectParams = new URLSearchParams({
      token,
      name: user.name,
      email: user.email,
      ...(user.avatar ? { avatar: user.avatar } : {}),
    });
    res.redirect(`${FRONTEND_URL}/auth/callback?${redirectParams.toString()}`);
  } catch (err) {
    res.redirect(
      `${FRONTEND_URL}/auth/callback?error=${encodeURIComponent(String(err))}`
    );
  }
});

// 3. Verify Google ID token (for One Tap / client-side flow)
router.post('/google/token', async (req, res) => {
  try {
    const { credential } = req.body as { credential?: string };
    if (!credential) {
      return res.status(400).json({ error: 'credential talab qilinadi' });
    }

    const verifyRes = await fetch(
      `https://oauth2.googleapis.com/tokeninfo?id_token=${encodeURIComponent(credential)}`
    );
    if (!verifyRes.ok) {
      return res.status(401).json({ error: 'Google token yaroqsiz' });
    }

    const payload = (await verifyRes.json()) as {
      email?: string;
      name?: string;
      picture?: string;
      aud?: string;
    };
    const { clientId } = getGoogleConfig();
    if (clientId && payload.aud !== clientId) {
      return res.status(401).json({ error: 'Token auditoriyasi mos emas' });
    }
    if (!payload.email) {
      return res.status(400).json({ error: 'Email topilmadi' });
    }

    const user = await upsertGoogleUser({
      email: payload.email,
      name: payload.name || payload.email.split('@')[0],
      picture: payload.picture,
    });
    const token = signUserToken(user);

    res.json({ token, user });
  } catch (err) {
    res.status(500).json({ error: 'Google auth xatoligi', details: String(err) });
  }
});

// 4. Current user info
router.get('/me', (req, res) => {
  const auth = req.headers.authorization;
  if (!auth?.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Token topilmadi' });
  }
  try {
    const decoded = jwt.verify(auth.slice(7), JWT_SECRET);
    res.json({ user: decoded });
  } catch {
    res.status(401).json({ error: 'Token yaroqsiz yoki muddati tugagan' });
  }
});

export default router;
