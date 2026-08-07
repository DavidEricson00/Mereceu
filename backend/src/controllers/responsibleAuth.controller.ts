import type { Request, Response, NextFunction } from 'express';

import {
  registerResponsible,
  loginResponsible,
} from '../services/responsibleAuth.service.js';

export async function register(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const responsible = await registerResponsible(req.body);

    return res.status(201).json(responsible);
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
    const responsible = await loginResponsible(req.body);

    return res.status(200).json(responsible);
  } catch (error) {
    next(error);
  }
}
