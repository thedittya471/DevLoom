import { Router, type Request, type Response } from 'express';
import { config } from '../config.js';
import {
  createSession,
  deleteSession,
  extractAuthToken,
  getSessionUser,
  type AuthenticatedUser,
} from '../middleware/auth.js';

const router = Router();

router.get('/github', (req: Request, res: Response) => {
  if (!config.GITHUB_CLIENT_ID) {
    // If GitHub OAuth is not configured with live credentials, redirect to mock callback in dev
    if (config.NODE_ENV !== 'production') {
      res.redirect('/api/auth/github/callback?code=mock_dev_code');
      return;
    }
    res.status(500).json({
      error: 'GitHub OAuth is not configured. Missing GITHUB_CLIENT_ID.',
    });
    return;
  }

  const githubAuthUrl = `https://github.com/login/oauth/authorize?client_id=${config.GITHUB_CLIENT_ID}&redirect_uri=${encodeURIComponent(
    config.GITHUB_CALLBACK_URL
  )}&scope=repo,user`;

  res.redirect(githubAuthUrl);
});

router.get('/github/callback', async (req: Request, res: Response) => {
  const code = req.query.code as string;
  if (!code) {
    res.status(400).json({ error: 'Authorization code is missing' });
    return;
  }

  let userProfile: AuthenticatedUser;

  // Mock exchange for dev testing
  if (code === 'mock_dev_code' || !config.GITHUB_CLIENT_SECRET) {
    userProfile = {
      id: 'mock-user-123',
      name: 'GitHub Developer',
      username: 'devuser',
      email: 'dev@example.com',
      avatarUrl: 'https://avatars.githubusercontent.com/u/583231?v=4',
      accessToken: 'gho_mock_access_token_12345',
    };
  } else {
    try {
      // Exchange code for GitHub access token
      const tokenRes = await fetch('https://github.com/login/oauth/access_token', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: JSON.stringify({
          client_id: config.GITHUB_CLIENT_ID,
          client_secret: config.GITHUB_CLIENT_SECRET,
          code,
          redirect_uri: config.GITHUB_CALLBACK_URL,
        }),
      });

      const tokenData = await tokenRes.json();
      if (!tokenData.access_token) {
        res.status(400).json({ error: 'Failed to obtain access token', details: tokenData });
        return;
      }

      // Fetch user profile from GitHub API
      const userRes = await fetch('https://api.github.com/user', {
        headers: {
          Authorization: `Bearer ${tokenData.access_token}`,
          'User-Agent': 'WebCodeEditor',
        },
      });

      const ghUser = await userRes.json();
      userProfile = {
        id: String(ghUser.id),
        name: ghUser.name || ghUser.login,
        username: ghUser.login,
        email: ghUser.email,
        avatarUrl: ghUser.avatar_url,
        accessToken: tokenData.access_token,
      };
    } catch (err: any) {
      res.status(500).json({ error: 'GitHub OAuth exchange failed', message: err.message });
      return;
    }
  }

  const token = createSession(userProfile);

  res.cookie('auth_token', token, {
    httpOnly: true,
    secure: config.IS_PROD,
    sameSite: 'lax',
    maxAge: 7 * 24 * 60 * 60 * 1000,
    path: '/',
  });

  // Redirect back to client app
  res.redirect(`${config.CLIENT_REDIRECT_URL}?auth_success=true&token=${token}`);
});

const getUserHandler = (req: Request, res: Response) => {
  const token = extractAuthToken(req);
  if (!token) {
    res.status(401).json({ error: 'Unauthorized: No session token found' });
    return;
  }

  const user = getSessionUser(token);
  if (!user) {
    res.status(401).json({ error: 'Unauthorized: Session invalid or expired' });
    return;
  }

  res.json({ user });
};

router.get('/user', getUserHandler);
router.get('/me', getUserHandler);

router.post('/logout', (req: Request, res: Response) => {
  const token = extractAuthToken(req);
  if (token) {
    deleteSession(token);
  }

  res.clearCookie('auth_token', { path: '/' });
  res.json({ success: true, message: 'Logged out successfully' });
});

router.post('/mock', (req: Request, res: Response) => {
  const { name, username, email } = req.body || {};
  const mockUser: AuthenticatedUser = {
    id: `dev-${Date.now()}`,
    name: name || 'Demo Developer',
    username: username || 'demodev',
    email: email || 'demo@example.com',
    avatarUrl: 'https://avatars.githubusercontent.com/u/583231?v=4',
    accessToken: 'mock_token',
  };

  const token = createSession(mockUser);

  res.cookie('auth_token', token, {
    httpOnly: true,
    secure: config.IS_PROD,
    sameSite: 'lax',
    maxAge: 7 * 24 * 60 * 60 * 1000,
    path: '/',
  });

  res.json({ success: true, token, user: mockUser });
});

export const authRouter = router;
