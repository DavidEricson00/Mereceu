import prisma from '../lib/prisma.js';
import { Responsible } from '../generated/prisma/client.js';


// ALTERO DEPOIS, POIS VAI SER SIMILAR
export async function findByEmail(email: string): Promise<Responsible | null> {
  return prisma.responsible.findUnique({
    where: { email },
  });
}

export async function create(data: {
  name: string;
  email: string;
  password: string; 
  photoUrl?: string;
}): Promise<Responsible> {
  return prisma.responsible.create({
    data,
  });
}

import bcrypt from 'bcrypt';
import { findByEmail, create } from '../repositories/responsibleAuth.repository';

export async function registerResponsible(data: {
  name: string;
  email: string;
  password: string;
}) {
  const responsibleExist = await findByEmail(data.email);
  if (responsibleExist) {
    throw new Error("Email Exists.");
  }

  const passwordHash = await bcrypt.hash(data.password, 10);

  const responsible = await create({
    name: data.name,
    email: data.email,
    password: passwordHash,
  });

  const { password, ...responsibleSemSenha } = responsible;
  return responsibleSemSenha;
}

export async function loginResponsible(data: {
    email: string;
    password: string;
}) {
    const responsible = await findByEmail(data.email);
    if (!responsible) {
        throw new Error("email or password wrong");
    }
    const passwordCorrect = await bcrypt.compare(data.password, responsible.password);

    if (!passwordCorrect){
        throw new Error("email or password wrong")
    }
    const { password, ...responsibleNoPassword } = responsible;
    return responsibleNoPassword;
}