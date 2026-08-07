import type { Request, Response, NextFunction } from 'express';

import {
  registerChild,
  loginChild,
} from '../services/childAuth.service.js';

export async function register(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const child = await registerChild(req.body);

    return res.status(201).json(child);
  } catch (error) {
    next(error);
  }
}

export async function login(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const child = await loginChild(req.body);

    return res.status(200).json(child);
  } catch (error) {
    next(error);
  }
}
