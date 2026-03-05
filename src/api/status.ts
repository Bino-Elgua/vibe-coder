import { Request, Response } from 'express';

// TODO: Implement status tracking
export async function statusHandler(req: Request, res: Response) {
  const { buildId } = req.params;
  res.json({ 
    buildId, 
    status: 'pending',
    message: 'Status tracking coming soon'
  });
}
