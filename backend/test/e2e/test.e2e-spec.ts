import request from 'supertest';
import prisma from '../../src/config/prisma.js';
import app from '../../src/app';

describe('Auth - Responsible', () => {
  it('deve cadastrar um responsável', async () => {
    const response = await request(app)
      .post('/auth/responsible/register')
      .send({
        name: 'Responsável Teste',
        email: 'responsavel.teste1@example.com',
        password: '123456',
      });

    console.log(response.body);

    expect(response.status).toBe(201);
    expect(response.body).not.toHaveProperty('password');
  });
});

it('deve impedir cadastro com email duplicado', async () => {
  const email = 'duplicado@example.com';

  // Primeiro cadastro
  await request(app)
    .post('/auth/responsible/register')
    .send({
      name: 'Responsável 1',
      email,
      password: '123456',
    });

  // Segundo cadastro com o mesmo email
  const response = await request(app)
    .post('/auth/responsible/register')
    .send({
      name: 'Responsável 2',
      email,
      password: '123456',
    });

  expect(response.status).toBe(409);
});

it('deve rejeitar cadastro com dados inválidos', async () => {
  const response = await request(app)
    .post('/auth/responsible/register')
    .send({
      name: '',
      email: 'email-invalido',
      password: '',
    });

  expect(response.status).toBe(400);
});

it('deve fazer login de um responsável', async () => {
  const email = 'login@example.com';
  const password = '123456';

  await request(app)
    .post('/auth/responsible/register')
    .send({
      name: 'Responsável Login',
      email,
      password,
    });

  const response = await request(app)
    .post('/auth/responsible/login')
    .send({
      email,
      password,
    });

  console.log(response.body);

  expect(response.status).toBe(200);
  expect(response.body).toHaveProperty('data');
});

it('deve rejeitar login com senha incorreta', async () => {
  const email = 'login-invalida@example.com';

  await request(app)
    .post('/auth/responsible/register')
    .send({
      name: 'Responsável Login Inválido',
      email,
      password: '123456',
    });

  const response = await request(app)
    .post('/auth/responsible/login')
    .send({
      email,
      password: 'senha-errada',
    });

  expect(response.status).toBe(401);
});

it('deve buscar os dados do responsável autenticado', async () => {
  const email = 'me@example.com';
  const password = '123456';

  await request(app)
    .post('/auth/responsible/register')
    .send({
      name: 'Responsável Me',
      email,
      password,
    });

  const loginResponse = await request(app)
    .post('/auth/responsible/login')
    .send({
      email,
      password,
    });

  console.log('LOGIN:', loginResponse.body);

  const token = loginResponse.body.data.accessToken;

  console.log('TOKEN:', token);

  const response = await request(app)
    .get('/auth/me')
    .set('Authorization', `Bearer ${token}`);

  console.log('ME:', response.body);

  expect(response.status).toBe(200);
});

it('deve rejeitar acesso aos dados do responsável sem token', async () => {
  const response = await request(app)
    .get('/auth/me');

  expect(response.status).toBe(401);
});

it('deve cadastrar uma criança autenticado', async () => {
  const email = 'responsavel.crianca@example.com';
  const password = '123456';

  await request(app)
    .post('/auth/responsible/register')
    .send({
      name: 'Responsável Criança',
      email,
      password,
    });

  const loginResponse = await request(app)
    .post('/auth/responsible/login')
    .send({
      email,
      password,
    });

  const token = loginResponse.body.data.accessToken;

  const response = await request(app)
    .post('/auth/child/register')
    .set('Authorization', `Bearer ${token}`)
    .send({
      name: 'Criança Teste',
      username: 'crianca123',
      birthDate: '2015-05-10',
      recoveryEmail: 'recuperacao.crianca@example.com',
    });

  console.log('CHILD:', response.body);

  expect(response.status).toBe(201);
});

it('deve rejeitar cadastro de criança sem autenticação', async () => {
  const response = await request(app)
    .post('/auth/child/register')
    .send({
      name: 'Criança Sem Token',
      username: 'criancasemtoken',
      birthDate: '2015-05-10',
      recoveryEmail: 'recuperacao.sem.token@example.com',
    });

  console.log('CHILD SEM TOKEN:', response.body);

  expect(response.status).toBe(401);
});

it('deve fazer login de uma criança', async () => {
  const email = 'responsavel.login.child@example.com';
  const password = '123456';

  await request(app)
    .post('/auth/responsible/register')
    .send({
      name: 'Responsável Login Criança',
      email,
      password,
    });

  const loginResponse = await request(app)
    .post('/auth/responsible/login')
    .send({
      email,
      password,
    });

  const token = loginResponse.body.data.accessToken;

  const childResponse = await request(app)
    .post('/auth/child/register')
    .set('Authorization', `Bearer ${token}`)
    .send({
      name: 'Criança Login',
      username: 'criancalogin',
      birthDate: '2015-05-10',
      recoveryEmail: 'recuperacao.login@example.com',
    });

  const loginCode = childResponse.body.data.loginCode;

  const response = await request(app)
    .post('/auth/child/login')
    .send({
      username: 'criancalogin',
      loginCode,
    });

  console.log('CHILD LOGIN:', response.body);

  expect(response.status).toBe(200);
});

it('deve rejeitar login de criança com código inválido', async () => {
  const email = 'responsavel.codigo.invalido@example.com';
  const password = '123456';

  await request(app)
    .post('/auth/responsible/register')
    .send({
      name: 'Responsável Código Inválido',
      email,
      password,
    });

  const loginResponse = await request(app)
    .post('/auth/responsible/login')
    .send({
      email,
      password,
    });

  const token = loginResponse.body.data.accessToken;

  const childResponse = await request(app)
    .post('/auth/child/register')
    .set('Authorization', `Bearer ${token}`)
    .send({
      name: 'Criança Código Inválido',
      username: 'criancacodigoinvalido',
      birthDate: '2015-05-10',
      recoveryEmail: 'recuperacao.codigo@example.com',
    });

  const loginCode = childResponse.body.data.loginCode;

  const codigoInvalido =
    loginCode[0] === '0'
      ? '1' + loginCode.slice(1)
      : '0' + loginCode.slice(1);

  const response = await request(app)
    .post('/auth/child/login')
    .send({
      username: 'criancacodigoinvalido',
      loginCode: codigoInvalido,
    });

  console.log('CHILD LOGIN INVÁLIDO:', response.body);

  expect(response.status).toBe(401);
});

it('deve regenerar o código de login da criança', async () => {
  const email = 'responsavel.regenerar@example.com';
  const password = '123456';

  await request(app)
    .post('/auth/responsible/register')
    .send({
      name: 'Responsável Regenerar',
      email,
      password,
    });

  const loginResponse = await request(app)
    .post('/auth/responsible/login')
    .send({
      email,
      password,
    });

  const token = loginResponse.body.data.accessToken;

  const childResponse = await request(app)
    .post('/auth/child/register')
    .set('Authorization', `Bearer ${token}`)
    .send({
      name: 'Criança Regenerar',
      username: 'criancaregenerar',
      birthDate: '2015-05-10',
      recoveryEmail: 'recuperacao.regenerar@example.com',
    });

  const loginCode = childResponse.body.data.loginCode;

  const childLoginResponse = await request(app)
    .post('/auth/child/login')
    .send({
      username: 'criancaregenerar',
      loginCode,
    });

  const childToken = childLoginResponse.body.data.accessToken;

  const response = await request(app)
    .post('/child/me/login-code/regenerate')
    .set('Authorization', `Bearer ${childToken}`);

  console.log('REGENERATE:', response.body);

  expect(response.status).toBe(200);
});

it('deve rejeitar regeneração do código sem autenticação', async () => {
  const response = await request(app)
    .post('/child/me/login-code/regenerate');

  console.log('REGENERATE SEM TOKEN:', response.body);

  expect(response.status).toBe(401);
});

it('deve atualizar os dados do responsável autenticado', async () => {
  const email = 'responsavel.update@example.com';
  const password = '123456';

  await request(app)
    .post('/auth/responsible/register')
    .send({
      name: 'Responsável Original',
      email,
      password,
    });

  const loginResponse = await request(app)
    .post('/auth/responsible/login')
    .send({
      email,
      password,
    });

  const token = loginResponse.body.data.accessToken;

  const response = await request(app)
    .patch('/responsible/me')
    .set('Authorization', `Bearer ${token}`)
    .send({
      name: 'Responsável Atualizado',
    });

  console.log('UPDATE RESPONSIBLE:', response.body);

  expect(response.status).toBe(200);
});

it('deve rejeitar atualização para email já utilizado', async () => {
  const email1 = 'responsavel.update1@example.com';
  const email2 = 'responsavel.update2@example.com';
  const password = '123456';

  await request(app)
    .post('/auth/responsible/register')
    .send({
      name: 'Responsável 1',
      email: email1,
      password,
    });

  await request(app)
    .post('/auth/responsible/register')
    .send({
      name: 'Responsável 2',
      email: email2,
      password,
    });

  const loginResponse = await request(app)
    .post('/auth/responsible/login')
    .send({
      email: email1,
      password,
    });

  const token = loginResponse.body.data.accessToken;

  const response = await request(app)
    .patch('/responsible/me')
    .set('Authorization', `Bearer ${token}`)
    .send({
      email: email2,
    });

  console.log('UPDATE EMAIL DUPLICADO:', response.body);

  expect(response.status).toBe(409);
});

it('deve rejeitar atualização do responsável sem autenticação', async () => {
  const response = await request(app)
    .patch('/responsible/me')
    .send({
      name: 'Nome Sem Token',
    });

  console.log('UPDATE SEM TOKEN:', response.body);

  expect(response.status).toBe(401);
});

it('deve atualizar a senha do responsável com a senha atual correta', async () => {
  const email = 'responsavel.password@example.com';
  const currentPassword = '123456';
  const newPassword = '654321';

  await request(app)
    .post('/auth/responsible/register')
    .send({
      name: 'Responsável Senha',
      email,
      password: currentPassword,
    });

  const loginResponse = await request(app)
    .post('/auth/responsible/login')
    .send({
      email,
      password: currentPassword,
    });

  const token = loginResponse.body.data.accessToken;

  const response = await request(app)
    .patch('/responsible/me/password')
    .set('Authorization', `Bearer ${token}`)
    .send({
      currentPassword,
      newPassword,
    });

  console.log('UPDATE PASSWORD:', response.body);

  expect(response.status).toBe(200);
});

it('deve rejeitar alteração de senha com a senha atual incorreta', async () => {
  const email = 'responsavel.password.invalida@example.com';
  const password = '123456';

  await request(app)
    .post('/auth/responsible/register')
    .send({
      name: 'Responsável Senha Inválida',
      email,
      password,
    });

  const loginResponse = await request(app)
    .post('/auth/responsible/login')
    .send({
      email,
      password,
    });

  const token = loginResponse.body.data.accessToken;

  const response = await request(app)
    .patch('/responsible/me/password')
    .set('Authorization', `Bearer ${token}`)
    .send({
      currentPassword: 'senha-errada',
      newPassword: '654321',
    });

  console.log('PASSWORD ATUAL INCORRETA:', response.body);

  expect(response.status).toBe(401);
});

it('deve atualizar os dados da criança autenticada', async () => {
  const email = 'responsavel.update.child@example.com';
  const password = '123456';

  await request(app)
    .post('/auth/responsible/register')
    .send({
      name: 'Responsável Update Criança',
      email,
      password,
    });

  const loginResponse = await request(app)
    .post('/auth/responsible/login')
    .send({
      email,
      password,
    });

  const responsibleToken = loginResponse.body.data.accessToken;

  const childResponse = await request(app)
    .post('/auth/child/register')
    .set('Authorization', `Bearer ${responsibleToken}`)
    .send({
      name: 'Criança Original',
      username: 'criancaupdate',
      birthDate: '2015-05-10',
      recoveryEmail: 'recuperacao.update@example.com',
    });

  const loginCode = childResponse.body.data.loginCode;

  const childLoginResponse = await request(app)
    .post('/auth/child/login')
    .send({
      username: 'criancaupdate',
      loginCode,
    });

  const childToken = childLoginResponse.body.data.accessToken;

  const response = await request(app)
    .patch('/child/me')
    .set('Authorization', `Bearer ${childToken}`)
    .send({
      name: 'Criança Atualizada',
    });

  console.log('UPDATE CHILD:', response.body);

  expect(response.status).toBe(200);
});

it('deve rejeitar atualização para username já utilizado', async () => {
  const email = 'responsavel.username.duplicado@example.com';
  const password = '123456';

  await request(app)
    .post('/auth/responsible/register')
    .send({
      name: 'Responsável Username',
      email,
      password,
    });

  const loginResponse = await request(app)
    .post('/auth/responsible/login')
    .send({
      email,
      password,
    });

  const responsibleToken = loginResponse.body.data.accessToken;

  await request(app)
    .post('/auth/child/register')
    .set('Authorization', `Bearer ${responsibleToken}`)
    .send({
      name: 'Criança 1',
      username: 'criancaum',
      birthDate: '2015-05-10',
      recoveryEmail: 'recuperacao.um@example.com',
    });

  const child2Response = await request(app)
    .post('/auth/child/register')
    .set('Authorization', `Bearer ${responsibleToken}`)
    .send({
      name: 'Criança 2',
      username: 'criancadois',
      birthDate: '2015-05-10',
      recoveryEmail: 'recuperacao.dois@example.com',
    });

  const loginCode = child2Response.body.data.loginCode;

  const childLoginResponse = await request(app)
    .post('/auth/child/login')
    .send({
      username: 'criancadois',
      loginCode,
    });

  const childToken = childLoginResponse.body.data.accessToken;

  const response = await request(app)
    .patch('/child/me')
    .set('Authorization', `Bearer ${childToken}`)
    .send({
      username: 'criancaum',
    });

  console.log('USERNAME DUPLICADO:', response.body);

  expect(response.status).toBe(409);
});

it('deve rejeitar atualização da criança sem autenticação', async () => {
  const response = await request(app)
    .patch('/child/me')
    .send({
      name: 'Criança Sem Token',
    });

  console.log('UPDATE CHILD SEM TOKEN:', response.body);

  expect(response.status).toBe(401);
});

it('deve excluir a própria criança autenticada', async () => {
  const email = 'responsavel.delete.child@example.com';
  const password = '123456';

  await request(app)
    .post('/auth/responsible/register')
    .send({
      name: 'Responsável Delete Criança',
      email,
      password,
    });

  const loginResponse = await request(app)
    .post('/auth/responsible/login')
    .send({
      email,
      password,
    });

  const responsibleToken = loginResponse.body.data.accessToken;

  const childResponse = await request(app)
    .post('/auth/child/register')
    .set('Authorization', `Bearer ${responsibleToken}`)
    .send({
      name: 'Criança Para Excluir',
      username: 'criancadelete',
      birthDate: '2015-05-10',
      recoveryEmail: 'recuperacao.delete@example.com',
    });

  const loginCode = childResponse.body.data.loginCode;

  const childLoginResponse = await request(app)
    .post('/auth/child/login')
    .send({
      username: 'criancadelete',
      loginCode,
    });

  const childToken = childLoginResponse.body.data.accessToken;

  const response = await request(app)
    .delete('/child/me')
    .set('Authorization', `Bearer ${childToken}`);

  console.log('DELETE CHILD:', response.body);

  expect(response.status).toBe(200);
});

it('deve rejeitar alteração de senha sem autenticação', async () => {
  const response = await request(app)
    .patch('/responsible/me/password')
    .send({
      currentPassword: '123456',
      newPassword: '654321',
    });

  console.log('PASSWORD SEM TOKEN:', response.body);

  expect(response.status).toBe(401);
});

it('deve criar uma família como responsável autenticado', async () => {
  const email = 'responsavel.family.create@example.com';
  const password = '123456';

  await request(app)
    .post('/auth/responsible/register')
    .send({
      name: 'Responsável Família',
      email,
      password,
    });

  const loginResponse = await request(app)
    .post('/auth/responsible/login')
    .send({
      email,
      password,
    });

  const token = loginResponse.body.data.accessToken;

  const response = await request(app)
    .post('/family/')
    .set('Authorization', `Bearer ${token}`)
    .send({
      name: 'Família Teste',
    });

  console.log('CREATE FAMILY:', response.body);

  expect(response.status).toBe(201);
});

it('deve impedir criança de criar uma família', async () => {
  const email = 'responsavel.family.child@example.com';
  const password = '123456';

  await request(app)
    .post('/auth/responsible/register')
    .send({
      name: 'Responsável Família Criança',
      email,
      password,
    });

  const loginResponse = await request(app)
    .post('/auth/responsible/login')
    .send({
      email,
      password,
    });

  const responsibleToken = loginResponse.body.data.accessToken;

  const childResponse = await request(app)
    .post('/auth/child/register')
    .set('Authorization', `Bearer ${responsibleToken}`)
    .send({
      name: 'Criança Família',
      username: 'criancafamilia',
      birthDate: '2015-05-10',
      recoveryEmail: 'recuperacao.family@example.com',
    });

  const loginCode = childResponse.body.data.loginCode;

  const childLoginResponse = await request(app)
    .post('/auth/child/login')
    .send({
      username: 'criancafamilia',
      loginCode,
    });

  const childToken = childLoginResponse.body.data.accessToken;

  const response = await request(app)
    .post('/family/')
    .set('Authorization', `Bearer ${childToken}`)
    .send({
      name: 'Família da Criança',
    });

  console.log('CREATE FAMILY CHILD:', response.body);

  expect(response.status).toBe(403);
});

it('deve permitir que um responsável entre em uma família por convite', async () => {
  const password = '123456';

  // Responsável que cria a família
  const emailAdmin = 'responsavel.family.admin@example.com';

  await request(app)
    .post('/auth/responsible/register')
    .send({
      name: 'Responsável Admin',
      email: emailAdmin,
      password,
    });

  const adminLogin = await request(app)
    .post('/auth/responsible/login')
    .send({
      email: emailAdmin,
      password,
    });

  const adminToken = adminLogin.body.data.accessToken;

  const familyResponse = await request(app)
    .post('/family/')
    .set('Authorization', `Bearer ${adminToken}`)
    .send({
      name: 'Família Convite',
    });

  const inviteCode = familyResponse.body.data.inviteCode;

  // Segundo responsável
  const emailMember = 'responsavel.family.member@example.com';

  await request(app)
    .post('/auth/responsible/register')
    .send({
      name: 'Responsável Membro',
      email: emailMember,
      password,
    });

  const memberLogin = await request(app)
    .post('/auth/responsible/login')
    .send({
      email: emailMember,
      password,
    });

  const memberToken = memberLogin.body.data.accessToken;

  const response = await request(app)
    .post('/family/join')
    .set('Authorization', `Bearer ${memberToken}`)
    .send({
      inviteCode,
    });

  console.log('JOIN FAMILY:', response.body);

  expect(response.status).toBe(200);
});

it('deve rejeitar entrada em família com código de convite inválido', async () => {
  const email = 'responsavel.family.invalid.invite@example.com';
  const password = '123456';

  await request(app)
    .post('/auth/responsible/register')
    .send({
      name: 'Responsável Convite Inválido',
      email,
      password,
    });

  const loginResponse = await request(app)
    .post('/auth/responsible/login')
    .send({
      email,
      password,
    });

  const token = loginResponse.body.data.accessToken;

  const response = await request(app)
    .post('/family/join')
    .set('Authorization', `Bearer ${token}`)
    .send({
      inviteCode: 'codigo-inexistente-123',
    });

  console.log('JOIN INVÁLIDO:', response.body);

  expect(response.status).toBe(404);
});

it('deve rejeitar entrada duplicada na mesma família', async () => {
  const password = '123456';

  const emailAdmin = 'responsavel.family.duplicate.admin@example.com';
  const emailMember = 'responsavel.family.duplicate.member@example.com';

  // Responsável que cria a família
  await request(app)
    .post('/auth/responsible/register')
    .send({
      name: 'Responsável Admin Duplicado',
      email: emailAdmin,
      password,
    });

  const adminLogin = await request(app)
    .post('/auth/responsible/login')
    .send({
      email: emailAdmin,
      password,
    });

  const adminToken = adminLogin.body.data.accessToken;

  const familyResponse = await request(app)
    .post('/family/')
    .set('Authorization', `Bearer ${adminToken}`)
    .send({
      name: 'Família Entrada Duplicada',
    });

  const inviteCode = familyResponse.body.data.inviteCode;

  // Segundo responsável
  await request(app)
    .post('/auth/responsible/register')
    .send({
      name: 'Responsável Membro Duplicado',
      email: emailMember,
      password,
    });

  const memberLogin = await request(app)
    .post('/auth/responsible/login')
    .send({
      email: emailMember,
      password,
    });

  const memberToken = memberLogin.body.data.accessToken;

  // Primeira entrada
  await request(app)
    .post('/family/join')
    .set('Authorization', `Bearer ${memberToken}`)
    .send({
      inviteCode,
    });

  // Segunda entrada
  const response = await request(app)
    .post('/family/join')
    .set('Authorization', `Bearer ${memberToken}`)
    .send({
      inviteCode,
    });

  console.log('JOIN DUPLICADO:', response.body);

  expect(response.status).toBe(409);
});

it('deve listar as famílias do responsável autenticado', async () => {
  const email = 'responsavel.family.list@example.com';
  const password = '123456';

  await request(app)
    .post('/auth/responsible/register')
    .send({
      name: 'Responsável Listar Família',
      email,
      password,
    });

  const loginResponse = await request(app)
    .post('/auth/responsible/login')
    .send({
      email,
      password,
    });

  const token = loginResponse.body.data.accessToken;

  await request(app)
    .post('/family/')
    .set('Authorization', `Bearer ${token}`)
    .send({
      name: 'Família Para Listar',
    });

  const response = await request(app)
    .get('/family')
    .set('Authorization', `Bearer ${token}`);

  console.log('LIST FAMILY:', response.body);

  expect(response.status).toBe(200);
  expect(response.body).toHaveProperty('data');
});

it('não deve expor o código de convite para membro comum', async () => {
  const password = '123456';

  const emailAdmin = 'responsavel.family.list.admin@example.com';
  const emailMember = 'responsavel.family.list.member@example.com';

  // Responsável que cria a família
  await request(app)
    .post('/auth/responsible/register')
    .send({
      name: 'Responsável Admin List',
      email: emailAdmin,
      password,
    });

  const adminLogin = await request(app)
    .post('/auth/responsible/login')
    .send({
      email: emailAdmin,
      password,
    });

  const adminToken = adminLogin.body.data.accessToken;

  const familyResponse = await request(app)
    .post('/family/')
    .set('Authorization', `Bearer ${adminToken}`)
    .send({
      name: 'Família Código Oculto',
    });

  const inviteCode = familyResponse.body.data.inviteCode;

  // Segundo responsável
  await request(app)
    .post('/auth/responsible/register')
    .send({
      name: 'Responsável Membro List',
      email: emailMember,
      password,
    });

  const memberLogin = await request(app)
    .post('/auth/responsible/login')
    .send({
      email: emailMember,
      password,
    });

  const memberToken = memberLogin.body.data.accessToken;

  // Entra na família
  await request(app)
    .post('/family/join')
    .set('Authorization', `Bearer ${memberToken}`)
    .send({
      inviteCode,
    });

  // Lista as famílias como membro comum
  const response = await request(app)
    .get('/family')
    .set('Authorization', `Bearer ${memberToken}`);

  console.log('LIST FAMILY MEMBER:', response.body);

  expect(response.status).toBe(200);

  expect(response.body.data[0]).not.toHaveProperty('inviteCode');
});

it('deve exibir o código de convite para o administrador', async () => {
  const email = 'responsavel.family.list.admin.code@example.com';
  const password = '123456';

  await request(app)
    .post('/auth/responsible/register')
    .send({
      name: 'Responsável Admin Código',
      email,
      password,
    });

  const loginResponse = await request(app)
    .post('/auth/responsible/login')
    .send({
      email,
      password,
    });

  const token = loginResponse.body.data.accessToken;

  await request(app)
    .post('/family/')
    .set('Authorization', `Bearer ${token}`)
    .send({
      name: 'Família Código Admin',
    });

  const response = await request(app)
    .get('/family')
    .set('Authorization', `Bearer ${token}`);

  console.log('LIST FAMILY ADMIN:', response.body);

  expect(response.status).toBe(200);
  expect(response.body.data[0]).toHaveProperty('inviteCode');
});

it('deve buscar uma família pelo ID', async () => {
  const email = 'responsavel.family.find@example.com';
  const password = '123456';

  await request(app)
    .post('/auth/responsible/register')
    .send({
      name: 'Responsável Buscar Família',
      email,
      password,
    });

  const loginResponse = await request(app)
    .post('/auth/responsible/login')
    .send({
      email,
      password,
    });

  const token = loginResponse.body.data.accessToken;

  const familyResponse = await request(app)
    .post('/family/')
    .set('Authorization', `Bearer ${token}`)
    .send({
      name: 'Família Buscar',
    });

  const familyId = familyResponse.body.data.id;

  const response = await request(app)
    .get(`/family/${familyId}`)
    .set('Authorization', `Bearer ${token}`);

  console.log('FIND FAMILY:', response.body);

  expect(response.status).toBe(200);
  expect(response.body).toHaveProperty('data');
});

it('deve impedir acesso à família por um responsável que não é membro', async () => {
  const password = '123456';

  const email1 = 'responsavel.family.owner@example.com';
  const email2 = 'responsavel.family.outsider@example.com';

  // Responsável 1 cria a família
  await request(app)
    .post('/auth/responsible/register')
    .send({
      name: 'Responsável Família A',
      email: email1,
      password,
    });

  const login1 = await request(app)
    .post('/auth/responsible/login')
    .send({
      email: email1,
      password,
    });

  const token1 = login1.body.data.accessToken;

  const familyResponse = await request(app)
    .post('/family/')
    .set('Authorization', `Bearer ${token1}`)
    .send({
      name: 'Família Privada',
    });

  const familyId = familyResponse.body.data.id;

  // Responsável 2 cria outra conta
  await request(app)
    .post('/auth/responsible/register')
    .send({
      name: 'Responsável Externo',
      email: email2,
      password,
    });

  const login2 = await request(app)
    .post('/auth/responsible/login')
    .send({
      email: email2,
      password,
    });

  const token2 = login2.body.data.accessToken;

  // Tenta acessar a família da qual não participa
  const response = await request(app)
    .get(`/family/${familyId}`)
    .set('Authorization', `Bearer ${token2}`);

  console.log('FIND FAMILY OUTSIDER:', response.body);

  expect(response.status).toBe(403);
});

it('deve atualizar os dados da família como administrador', async () => {
  const email = 'responsavel.family.update@example.com';
  const password = '123456';

  await request(app)
    .post('/auth/responsible/register')
    .send({
      name: 'Responsável Atualizar Família',
      email,
      password,
    });

  const loginResponse = await request(app)
    .post('/auth/responsible/login')
    .send({
      email,
      password,
    });

  const token = loginResponse.body.data.accessToken;

  const familyResponse = await request(app)
    .post('/family/')
    .set('Authorization', `Bearer ${token}`)
    .send({
      name: 'Família Original',
    });

  const familyId = familyResponse.body.data.id;

  const response = await request(app)
    .patch(`/family/${familyId}`)
    .set('Authorization', `Bearer ${token}`)
    .send({
      name: 'Família Atualizada',
    });

  console.log('UPDATE FAMILY:', response.body);

  expect(response.status).toBe(200);
});

it('deve impedir membro comum de atualizar a família', async () => {
  const password = '123456';

  const emailAdmin = 'responsavel.family.update.admin@example.com';
  const emailMember = 'responsavel.family.update.member@example.com';

  await request(app)
    .post('/auth/responsible/register')
    .send({
      name: 'Responsável Admin Update',
      email: emailAdmin,
      password,
    });

  const adminLogin = await request(app)
    .post('/auth/responsible/login')
    .send({
      email: emailAdmin,
      password,
    });

  const adminToken = adminLogin.body.data.accessToken;

  const familyResponse = await request(app)
    .post('/family/')
    .set('Authorization', `Bearer ${adminToken}`)
    .send({
      name: 'Família Para Atualizar',
    });

  const familyId = familyResponse.body.data.id;
  const inviteCode = familyResponse.body.data.inviteCode;

  await request(app)
    .post('/auth/responsible/register')
    .send({
      name: 'Responsável Membro Update',
      email: emailMember,
      password,
    });

  const memberLogin = await request(app)
    .post('/auth/responsible/login')
    .send({
      email: emailMember,
      password,
    });

  const memberToken = memberLogin.body.data.accessToken;

  await request(app)
    .post('/family/join')
    .set('Authorization', `Bearer ${memberToken}`)
    .send({
      inviteCode,
    });

  const response = await request(app)
    .patch(`/family/${familyId}`)
    .set('Authorization', `Bearer ${memberToken}`)
    .send({
      name: 'Nome Alterado Pelo Membro',
    });

  console.log('UPDATE FAMILY MEMBER:', response.body);

  expect(response.status).toBe(403);
});

it('deve excluir a família como administrador', async () => {
  const email = 'responsavel.family.delete@example.com';
  const password = '123456';

  await request(app)
    .post('/auth/responsible/register')
    .send({
      name: 'Responsável Excluir Família',
      email,
      password,
    });

  const loginResponse = await request(app)
    .post('/auth/responsible/login')
    .send({
      email,
      password,
    });

  const token = loginResponse.body.data.accessToken;

  const familyResponse = await request(app)
    .post('/family/')
    .set('Authorization', `Bearer ${token}`)
    .send({
      name: 'Família Para Excluir',
    });

  const familyId = familyResponse.body.data.id;

  const response = await request(app)
    .delete(`/family/${familyId}`)
    .set('Authorization', `Bearer ${token}`);

  console.log('DELETE FAMILY:', response.body);

  expect(response.status).toBe(200);
});

it('deve impedir membro comum de excluir a família', async () => {
  const password = '123456';

  const emailAdmin = 'responsavel.family.delete.admin@example.com';
  const emailMember = 'responsavel.family.delete.member@example.com';

  await request(app)
    .post('/auth/responsible/register')
    .send({
      name: 'Responsável Admin Delete',
      email: emailAdmin,
      password,
    });

  const adminLogin = await request(app)
    .post('/auth/responsible/login')
    .send({
      email: emailAdmin,
      password,
    });

  const adminToken = adminLogin.body.data.accessToken;

  const familyResponse = await request(app)
    .post('/family/')
    .set('Authorization', `Bearer ${adminToken}`)
    .send({
      name: 'Família Delete Membro',
    });

  const familyId = familyResponse.body.data.id;
  const inviteCode = familyResponse.body.data.inviteCode;

  await request(app)
    .post('/auth/responsible/register')
    .send({
      name: 'Responsável Membro Delete',
      email: emailMember,
      password,
    });

  const memberLogin = await request(app)
    .post('/auth/responsible/login')
    .send({
      email: emailMember,
      password,
    });

  const memberToken = memberLogin.body.data.accessToken;

  await request(app)
    .post('/family/join')
    .set('Authorization', `Bearer ${memberToken}`)
    .send({
      inviteCode,
    });

  const response = await request(app)
    .delete(`/family/${familyId}`)
    .set('Authorization', `Bearer ${memberToken}`);

  console.log('DELETE FAMILY MEMBER:', response.body);

  expect(response.status).toBe(403);
});

it('deve regenerar o código de convite como administrador', async () => {
  const email = 'responsavel.family.regenerate@example.com';
  const password = '123456';

  await request(app)
    .post('/auth/responsible/register')
    .send({
      name: 'Responsável Regenerar Convite',
      email,
      password,
    });

  const loginResponse = await request(app)
    .post('/auth/responsible/login')
    .send({
      email,
      password,
    });

  const token = loginResponse.body.data.accessToken;

  const familyResponse = await request(app)
    .post('/family/')
    .set('Authorization', `Bearer ${token}`)
    .send({
      name: 'Família Regenerar Convite',
    });

  const familyId = familyResponse.body.data.id;
  const oldInviteCode = familyResponse.body.data.inviteCode;

  const response = await request(app)
    .post(`/family/${familyId}/invite-code/regenerate`)
    .set('Authorization', `Bearer ${token}`);

  console.log('REGENERATE INVITE:', response.body);

  expect(response.status).toBe(200);
  expect(response.body.data.inviteCode).toBeDefined();
  expect(response.body.data.inviteCode).not.toBe(oldInviteCode);
});

it('deve permitir que um membro saia da família', async () => {
  const password = '123456';

  const emailAdmin = 'responsavel.family.leave.admin@example.com';
  const emailMember = 'responsavel.family.leave.member@example.com';

  await request(app)
    .post('/auth/responsible/register')
    .send({
      name: 'Responsável Admin Leave',
      email: emailAdmin,
      password,
    });

  const adminLogin = await request(app)
    .post('/auth/responsible/login')
    .send({
      email: emailAdmin,
      password,
    });

  const adminToken = adminLogin.body.data.accessToken;

  const familyResponse = await request(app)
    .post('/family/')
    .set('Authorization', `Bearer ${adminToken}`)
    .send({
      name: 'Família Para Sair',
    });

  const familyId = familyResponse.body.data.id;
  const inviteCode = familyResponse.body.data.inviteCode;

  await request(app)
    .post('/auth/responsible/register')
    .send({
      name: 'Responsável Membro Leave',
      email: emailMember,
      password,
    });

  const memberLogin = await request(app)
    .post('/auth/responsible/login')
    .send({
      email: emailMember,
      password,
    });

  const memberToken = memberLogin.body.data.accessToken;

  await request(app)
    .post('/family/join')
    .set('Authorization', `Bearer ${memberToken}`)
    .send({
      inviteCode,
    });

  const response = await request(app)
    .delete(`/family/${familyId}/membership`)
    .set('Authorization', `Bearer ${memberToken}`);

  console.log('LEAVE FAMILY:', response.body);

  expect(response.status).toBe(200);
});

it('deve impedir o último administrador de sair da família', async () => {
  const email = 'responsavel.family.last.admin@example.com';
  const password = '123456';

  await request(app)
    .post('/auth/responsible/register')
    .send({
      name: 'Último Administrador',
      email,
      password,
    });

  const loginResponse = await request(app)
    .post('/auth/responsible/login')
    .send({
      email,
      password,
    });

  const token = loginResponse.body.data.accessToken;

  const familyResponse = await request(app)
    .post('/family/')
    .set('Authorization', `Bearer ${token}`)
    .send({
      name: 'Família Último Admin',
    });

  const familyId = familyResponse.body.data.id;

  const response = await request(app)
    .delete(`/family/${familyId}/membership`)
    .set('Authorization', `Bearer ${token}`);

  console.log('LEAVE LAST ADMIN:', response.body);

  expect(response.status).toBe(409);
});

it('deve permitir que o administrador altere o papel de um responsável', async () => {
  const password = '123456';

  const emailAdmin = 'responsavel.family.role.admin@example.com';
  const emailMember = 'responsavel.family.role.member@example.com';

  await request(app)
    .post('/auth/responsible/register')
    .send({
      name: 'Responsável Admin Role',
      email: emailAdmin,
      password,
    });

  const adminLogin = await request(app)
    .post('/auth/responsible/login')
    .send({
      email: emailAdmin,
      password,
    });

  const adminToken = adminLogin.body.data.accessToken;

  const familyResponse = await request(app)
    .post('/family/')
    .set('Authorization', `Bearer ${adminToken}`)
    .send({
      name: 'Família Role',
    });

  const familyId = familyResponse.body.data.id;
  const inviteCode = familyResponse.body.data.inviteCode;

  await request(app)
    .post('/auth/responsible/register')
    .send({
      name: 'Responsável Membro Role',
      email: emailMember,
      password,
    });

  const memberLogin = await request(app)
    .post('/auth/responsible/login')
    .send({
      email: emailMember,
      password,
    });

  const memberToken = memberLogin.body.data.accessToken;

  await request(app)
    .post('/family/join')
    .set('Authorization', `Bearer ${memberToken}`)
    .send({
      inviteCode,
    });

  const memberMe = await request(app)
    .get('/auth/me')
    .set('Authorization', `Bearer ${memberToken}`);

  console.log(
    'MEMBER ME:',
    JSON.stringify(memberMe.body, null, 2),
);

  const responsibleId = memberMe.body.data.user.id;

  const response = await request(app)
    .patch(`/family/${familyId}/responsibles/${responsibleId}/role`)
    .set('Authorization', `Bearer ${adminToken}`)
    .send({
      newRole: 'ADMINISTRADOR',
    });

  console.log('STATUS:', response.status);
  console.log('UPDATE ROLE:', JSON.stringify(response.body, null, 2));

  expect(response.status).toBe(200);
});

it('deve impedir membro comum de alterar o papel de um responsável', async () => {
  const password = '123456';

  const emailAdmin = 'responsavel.family.role.permission.admin@example.com';
  const emailMember = 'responsavel.family.role.permission.member@example.com';

  await request(app)
    .post('/auth/responsible/register')
    .send({
      name: 'Responsável Admin Permission',
      email: emailAdmin,
      password,
    });

  const adminLogin = await request(app)
    .post('/auth/responsible/login')
    .send({
      email: emailAdmin,
      password,
    });

  const adminToken = adminLogin.body.data.accessToken;

  const familyResponse = await request(app)
    .post('/family/')
    .set('Authorization', `Bearer ${adminToken}`)
    .send({
      name: 'Família Role Permission',
    });

  const familyId = familyResponse.body.data.id;
  const inviteCode = familyResponse.body.data.inviteCode;

  await request(app)
    .post('/auth/responsible/register')
    .send({
      name: 'Responsável Membro Permission',
      email: emailMember,
      password,
    });

  const memberLogin = await request(app)
    .post('/auth/responsible/login')
    .send({
      email: emailMember,
      password,
    });

  const memberToken = memberLogin.body.data.accessToken;

  await request(app)
    .post('/family/join')
    .set('Authorization', `Bearer ${memberToken}`)
    .send({
      inviteCode,
    });

  const memberMe = await request(app)
    .get('/auth/me')
    .set('Authorization', `Bearer ${memberToken}`);

  const responsibleId = memberMe.body.data.user.id;

  const response = await request(app)
    .patch(`/family/${familyId}/responsibles/${responsibleId}/role`)
    .set('Authorization', `Bearer ${memberToken}`)
    .send({
      newRole: 'ADMINISTRADOR',
    });

  console.log('UPDATE ROLE MEMBER:', response.body);

  expect(response.status).toBe(403);
});

it('deve impedir rebaixamento do último administrador da família', async () => {
  const email = 'responsavel.family.role.last.admin@example.com';
  const password = '123456';

  await request(app)
    .post('/auth/responsible/register')
    .send({
      name: 'Último Admin Role',
      email,
      password,
    });

  const loginResponse = await request(app)
    .post('/auth/responsible/login')
    .send({
      email,
      password,
    });

  const token = loginResponse.body.data.accessToken;

  const familyResponse = await request(app)
    .post('/family/')
    .set('Authorization', `Bearer ${token}`)
    .send({
      name: 'Família Último Admin Role',
    });

  const familyId = familyResponse.body.data.id;

  const meResponse = await request(app)
    .get('/auth/me')
    .set('Authorization', `Bearer ${token}`);

  const responsibleId = meResponse.body.data.user.id;

  const response = await request(app)
    .patch(`/family/${familyId}/responsibles/${responsibleId}/role`)
    .set('Authorization', `Bearer ${token}`)
    .send({
      newRole: 'RESPONSAVEL',
    });

  console.log('DEMOTE LAST ADMIN:', response.body);

  expect(response.status).toBe(409);
});

it('deve permitir que o administrador remova um responsável da família', async () => {
  const password = '123456';

  const emailAdmin = 'responsavel.family.remove.admin@example.com';
  const emailMember = 'responsavel.family.remove.member@example.com';

  await request(app)
    .post('/auth/responsible/register')
    .send({
      name: 'Responsável Admin Remove',
      email: emailAdmin,
      password,
    });

  const adminLogin = await request(app)
    .post('/auth/responsible/login')
    .send({
      email: emailAdmin,
      password,
    });

  const adminToken = adminLogin.body.data.accessToken;

  const familyResponse = await request(app)
    .post('/family/')
    .set('Authorization', `Bearer ${adminToken}`)
    .send({
      name: 'Família Remove Responsável',
    });

  const familyId = familyResponse.body.data.id;
  const inviteCode = familyResponse.body.data.inviteCode;

  await request(app)
    .post('/auth/responsible/register')
    .send({
      name: 'Responsável Membro Remove',
      email: emailMember,
      password,
    });

  const memberLogin = await request(app)
    .post('/auth/responsible/login')
    .send({
      email: emailMember,
      password,
    });

  const memberToken = memberLogin.body.data.accessToken;

  await request(app)
    .post('/family/join')
    .set('Authorization', `Bearer ${memberToken}`)
    .send({
      inviteCode,
    });

  const memberMe = await request(app)
    .get('/auth/me')
    .set('Authorization', `Bearer ${memberToken}`);

  const responsibleId = memberMe.body.data.user.id;

  const response = await request(app)
    .delete(`/family/${familyId}/responsibles/${responsibleId}`)
    .set('Authorization', `Bearer ${adminToken}`);

  console.log('REMOVE RESPONSIBLE:', response.body);

  expect(response.status).toBe(200);
});

it('deve impedir o único administrador de se remover da família', async () => {
  const email = 'responsavel.family.remove.last.admin@example.com';
  const password = '123456';

  await request(app)
    .post('/auth/responsible/register')
    .send({
      name: 'Único Admin Remove',
      email,
      password,
    });

  const loginResponse = await request(app)
    .post('/auth/responsible/login')
    .send({
      email,
      password,
    });

  const token = loginResponse.body.data.accessToken;

  const familyResponse = await request(app)
    .post('/family/')
    .set('Authorization', `Bearer ${token}`)
    .send({
      name: 'Família Único Admin Remove',
    });

  const familyId = familyResponse.body.data.id;

  const meResponse = await request(app)
    .get('/auth/me')
    .set('Authorization', `Bearer ${token}`);

  const responsibleId = meResponse.body.data.user.id;

  const response = await request(app)
    .delete(`/family/${familyId}/responsibles/${responsibleId}`)
    .set('Authorization', `Bearer ${token}`);

  console.log('REMOVE LAST ADMIN:', response.body);

  expect(response.status).toBe(403);
});

it('deve permitir que o administrador adicione uma criança à família', async () => {
  const email = 'responsavel.family.add.child@example.com';
  const password = '123456';

  await request(app)
    .post('/auth/responsible/register')
    .send({
      name: 'Responsável Add Child',
      email,
      password,
    });

  const loginResponse = await request(app)
    .post('/auth/responsible/login')
    .send({
      email,
      password,
    });

  const token = loginResponse.body.data.accessToken;

  const familyResponse = await request(app)
    .post('/family/')
    .set('Authorization', `Bearer ${token}`)
    .send({
      name: 'Família Add Child',
    });

  const familyId = familyResponse.body.data.id;

  const childResponse = await request(app)
    .post('/auth/child/register')
    .set('Authorization', `Bearer ${token}`)
    .send({
      name: 'Criança Add Family',
      username: 'criancaaddfamily',
      birthDate: '2015-05-10',
      recoveryEmail: 'recuperacao.add.family@example.com',
    });

  const childId = childResponse.body.data.id;

const response = await request(app)
  .post(`/family/${familyId}/children`)
  .set('Authorization', `Bearer ${token}`)
  .send({
    username: 'criancaaddfamily',
  });

  console.log('ADD CHILD FAMILY:', response.body);

  expect(response.status).toBe(201);
});

it('deve rejeitar adição de criança que não existe na família', async () => {
  const email = 'responsavel.family.add.child.notfound@example.com';
  const password = '123456';

  await request(app)
    .post('/auth/responsible/register')
    .send({
      name: 'Responsável Add Child Not Found',
      email,
      password,
    });

  const loginResponse = await request(app)
    .post('/auth/responsible/login')
    .send({
      email,
      password,
    });

  const token = loginResponse.body.data.accessToken;

  const familyResponse = await request(app)
    .post('/family/')
    .set('Authorization', `Bearer ${token}`)
    .send({
      name: 'Família Add Child Not Found',
    });

  const familyId = familyResponse.body.data.id;

  const response = await request(app)
    .post(`/family/${familyId}/children`)
    .set('Authorization', `Bearer ${token}`)
    .send({
      username: 'criancaque_nao_existe',
    });

  console.log('ADD CHILD NOT FOUND:', response.body);

  expect(response.status).toBe(404);
});

it('deve rejeitar adição de criança que já pertence à família', async () => {
  const email = 'responsavel.family.add.child.duplicate@example.com';
  const password = '123456';

  await request(app)
    .post('/auth/responsible/register')
    .send({
      name: 'Responsável Add Child Duplicate',
      email,
      password,
    });

  const loginResponse = await request(app)
    .post('/auth/responsible/login')
    .send({
      email,
      password,
    });

  const token = loginResponse.body.data.accessToken;

  const familyResponse = await request(app)
    .post('/family/')
    .set('Authorization', `Bearer ${token}`)
    .send({
      name: 'Família Add Child Duplicate',
    });

  const familyId = familyResponse.body.data.id;

  await request(app)
    .post('/auth/child/register')
    .set('Authorization', `Bearer ${token}`)
    .send({
      name: 'Criança Duplicada',
      username: 'criancaduplicada',
      birthDate: '2015-05-10',
      recoveryEmail: 'recuperacao.duplicada@example.com',
    });

  await request(app)
    .post(`/family/${familyId}/children`)
    .set('Authorization', `Bearer ${token}`)
    .send({
      username: 'criancaduplicada',
    });

  const response = await request(app)
    .post(`/family/${familyId}/children`)
    .set('Authorization', `Bearer ${token}`)
    .send({
      username: 'criancaduplicada',
    });

  console.log('ADD CHILD DUPLICATE:', response.body);

  expect(response.status).toBe(409);
});

it('deve permitir que o administrador remova uma criança da família', async () => {
  const email = 'responsavel.family.remove.child@example.com';
  const password = '123456';

  await request(app)
    .post('/auth/responsible/register')
    .send({
      name: 'Responsável Remove Child',
      email,
      password,
    });

  const loginResponse = await request(app)
    .post('/auth/responsible/login')
    .send({
      email,
      password,
    });

  const token = loginResponse.body.data.accessToken;

  const familyResponse = await request(app)
    .post('/family/')
    .set('Authorization', `Bearer ${token}`)
    .send({
      name: 'Família Remove Child',
    });

  const familyId = familyResponse.body.data.id;

  const childResponse = await request(app)
    .post('/auth/child/register')
    .set('Authorization', `Bearer ${token}`)
    .send({
      name: 'Criança Para Remover',
      username: 'criancaremover',
      birthDate: '2015-05-10',
      recoveryEmail: 'recuperacao.remover@example.com',
    });

  const childId = childResponse.body.data.id;

  await request(app)
    .post(`/family/${familyId}/children`)
    .set('Authorization', `Bearer ${token}`)
    .send({
      username: 'criancaremover',
    });

  const response = await request(app)
    .delete(`/family/${familyId}/children/${childId}`)
    .set('Authorization', `Bearer ${token}`);

  console.log('REMOVE CHILD FAMILY:', response.body);

  expect(response.status).toBe(200);
});

it('deve rejeitar remoção de criança que não pertence à família', async () => {
  const password = '123456';

  const emailAdmin = 'responsavel.family.remove.child.notlinked@example.com';
  const emailOther = 'responsavel.family.remove.child.other@example.com';

  await request(app)
    .post('/auth/responsible/register')
    .send({
      name: 'Responsável Família Not Linked',
      email: emailAdmin,
      password,
    });

  const adminLogin = await request(app)
    .post('/auth/responsible/login')
    .send({
      email: emailAdmin,
      password,
    });

  const adminToken = adminLogin.body.data.accessToken;

  const familyResponse = await request(app)
    .post('/family/')
    .set('Authorization', `Bearer ${adminToken}`)
    .send({
      name: 'Família Sem Criança',
    });

  const familyId = familyResponse.body.data.id;

  const childResponse = await request(app)
    .post('/auth/child/register')
    .set('Authorization', `Bearer ${adminToken}`)
    .send({
      name: 'Criança Outra Família',
      username: 'criancaoutrafamilia',
      birthDate: '2015-05-10',
      recoveryEmail: 'recuperacao.outra@example.com',
    });

  const childId = childResponse.body.data.id;

  const response = await request(app)
    .delete(`/family/${familyId}/children/${childId}`)
    .set('Authorization', `Bearer ${adminToken}`);

  console.log('REMOVE CHILD NOT LINKED:', response.body);

  expect(response.status).toBe(404);
});

afterAll(async () => {
  await prisma.$disconnect();
});
