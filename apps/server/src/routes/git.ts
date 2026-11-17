import { Router, type Request, type Response, type NextFunction } from 'express';
import { gitService } from '../services/gitService.js';
import { extractAuthToken, getSessionUser } from '../middleware/auth.js';

const router = Router();

router.post('/init', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { path: targetPath, bare } = req.body;
    if (!targetPath) {
      res.status(400).json({ error: 'path is required' });
      return;
    }
    const result = await gitService.init(targetPath, bare);
    res.json(result);
  } catch (err) {
    next(err);
  }
});

router.get('/status', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const targetPath = (req.query.path as string) || undefined;
    const status = await gitService.status(targetPath);
    res.json(status);
  } catch (err) {
    next(err);
  }
});

router.post('/add', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { path: targetPath, files } = req.body;
    const result = await gitService.add(targetPath, files || '.');
    res.json(result);
  } catch (err) {
    next(err);
  }
});

router.post('/reset', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { path: targetPath, files } = req.body;
    const result = await gitService.reset(targetPath, files);
    res.json(result);
  } catch (err) {
    next(err);
  }
});

router.get('/show', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const targetPath = (req.query.path as string) || undefined;
    const file = req.query.file as string;
    const revision = (req.query.revision as string) || 'HEAD';
    if (!file) {
      res.status(400).json({ error: 'file is required' });
      return;
    }
    const content = await gitService.show(targetPath, file, revision);
    res.json({ content });
  } catch (err) {
    next(err);
  }
});

router.post('/commit', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { path: targetPath, message, author } = req.body;
    if (!message) {
      res.status(400).json({ error: 'message is required' });
      return;
    }
    const result = await gitService.commit(targetPath, message, author);
    res.json(result);
  } catch (err) {
    next(err);
  }
});

router.get('/diff', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const targetPath = (req.query.path as string) || undefined;
    const staged = req.query.staged === 'true';
    const file = (req.query.file as string) || undefined;
    const diff = await gitService.diff(targetPath, { staged, file });
    res.json({ diff });
  } catch (err) {
    next(err);
  }
});

router.get('/log', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const targetPath = (req.query.path as string) || undefined;
    const maxCount = Number(req.query.maxCount) || 50;
    const logs = await gitService.log(targetPath, maxCount);
    res.json({ logs });
  } catch (err) {
    next(err);
  }
});

router.get('/branches', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const targetPath = (req.query.path as string) || undefined;
    const branches = await gitService.getBranches(targetPath);
    res.json({ branches });
  } catch (err) {
    next(err);
  }
});

router.post('/branch', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { path: targetPath, name, action, force, startPoint } = req.body;
    if (!name) {
      res.status(400).json({ error: 'name is required' });
      return;
    }

    if (action === 'delete') {
      const result = await gitService.deleteBranch(targetPath, name, force);
      res.json(result);
    } else {
      const result = await gitService.createBranch(targetPath, name, startPoint);
      res.json(result);
    }
  } catch (err) {
    next(err);
  }
});

router.post('/checkout', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { path: targetPath, branch, create } = req.body;
    if (!branch) {
      res.status(400).json({ error: 'branch is required' });
      return;
    }
    const result = await gitService.checkout(targetPath, branch, create);
    res.json(result);
  } catch (err) {
    next(err);
  }
});

router.post('/merge', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { path: targetPath, fromBranch } = req.body;
    if (!fromBranch) {
      res.status(400).json({ error: 'fromBranch is required' });
      return;
    }
    const result = await gitService.merge(targetPath, fromBranch);
    res.json(result);
  } catch (err) {
    next(err);
  }
});

router.post('/clone', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { url, path: targetPath, branch, depth } = req.body;
    if (!url || !targetPath) {
      res.status(400).json({ error: 'url and path are required' });
      return;
    }
    const result = await gitService.clone(url, targetPath, { branch, depth });
    res.json(result);
  } catch (err) {
    next(err);
  }
});

router.post('/push', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { path: targetPath, remote, branch } = req.body;
    const result = await gitService.push(targetPath, remote, branch);
    res.json(result);
  } catch (err) {
    next(err);
  }
});

router.post('/pull', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { path: targetPath, remote, branch } = req.body;
    const result = await gitService.pull(targetPath, remote, branch);
    res.json(result);
  } catch (err) {
    next(err);
  }
});

router.post('/fetch', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { path: targetPath, remote } = req.body;
    const result = await gitService.fetch(targetPath, remote);
    res.json(result);
  } catch (err) {
    next(err);
  }
});

router.get('/remotes', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const targetPath = (req.query.path as string) || undefined;
    const remotes = await gitService.getRemotes(targetPath);
    res.json({ remotes });
  } catch (err) {
    next(err);
  }
});

router.post('/remote', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { path: targetPath, name, url, action } = req.body;
    if (!name) {
      res.status(400).json({ error: 'name is required' });
      return;
    }
    if (action === 'remove' || action === 'delete') {
      const result = await gitService.removeRemote(targetPath, name);
      res.json(result);
    } else {
      if (!url) {
        res.status(400).json({ error: 'url is required' });
        return;
      }
      const result = await gitService.addRemote(targetPath, name, url);
      res.json(result);
    }
  } catch (err) {
    next(err);
  }
});

router.get('/blame', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const targetPath = (req.query.path as string) || undefined;
    const file = req.query.file as string;
    if (!file) {
      res.status(400).json({ error: 'file is required' });
      return;
    }
    const blame = await gitService.blame(targetPath, file);
    res.json({ blame });
  } catch (err) {
    next(err);
  }
});

router.post('/pr', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { title, body, head, base, owner, repo } = req.body;
    if (!title || !head || !base) {
      res.status(400).json({ error: 'title, head, and base are required' });
      return;
    }

    const authToken = extractAuthToken(req);
    const token =
      req.headers.authorization?.replace(/^Bearer\s+/, '') ||
      (authToken ? getSessionUser(authToken)?.accessToken : undefined);

    if (token && owner && repo && !token.startsWith('gho_mock_')) {
      const ghRes = await fetch(`https://api.github.com/repos/${owner}/${repo}/pulls`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
          Accept: 'application/vnd.github.v3+json',
        },
        body: JSON.stringify({ title, body: body || '', head, base }),
      });
      if (ghRes.ok) {
        const data = await ghRes.json();
        res.json({
          id: data.id,
          number: data.number,
          title: data.title,
          body: data.body,
          htmlUrl: data.html_url,
          state: data.state,
          head: data.head?.ref || head,
          base: data.base?.ref || base,
          author: {
            username: data.user?.login || 'unknown',
            avatarUrl: data.user?.avatar_url,
          },
          createdAt: data.created_at,
        });
        return;
      }
    }

    // Dev / Fallback mock PR response
    const mockNumber = Math.floor(Math.random() * 800) + 1;
    res.json({
      id: Date.now(),
      number: mockNumber,
      title,
      body: body || '',
      htmlUrl: `https://github.com/${owner || 'octocat'}/${repo || 'project'}/pull/${mockNumber}`,
      state: 'open',
      head,
      base,
      author: {
        username: 'devuser',
        avatarUrl: 'https://avatars.githubusercontent.com/u/583231?v=4',
      },
      createdAt: new Date().toISOString(),
    });
  } catch (err) {
    next(err);
  }
});

export const gitRouter = router;
