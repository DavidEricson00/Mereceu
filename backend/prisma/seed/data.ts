export const SEED_PASSWORD_PLAIN = 'Mereceu@123';

export const SEED_IDS = {
  families: {
    silva: '10000000-0000-4000-8000-000000000001',
    vovo: '10000000-0000-4000-8000-000000000002',
  },
  tasks: {
    quarto: '20000000-0000-4000-8000-000000000001',
    leitura: '20000000-0000-4000-8000-000000000002',
    pet: '20000000-0000-4000-8000-000000000003',
    matematica: '20000000-0000-4000-8000-000000000004',
    brinquedos: '20000000-0000-4000-8000-000000000005',
    plantas: '20000000-0000-4000-8000-000000000006',
  },
  completions: {
    quartoPending: '30000000-0000-4000-8000-000000000001',
    matematicaApproved: '30000000-0000-4000-8000-000000000002',
    brinquedosRejected: '30000000-0000-4000-8000-000000000003',
  },
  rewards: {
    cinema: '40000000-0000-4000-8000-000000000001',
    sorvete: '40000000-0000-4000-8000-000000000002',
    videogame: '40000000-0000-4000-8000-000000000003',
    almoco: '40000000-0000-4000-8000-000000000004',
  },
  redemptions: {
    sorvetePending: '50000000-0000-4000-8000-000000000001',
    videogameApproved: '50000000-0000-4000-8000-000000000002',
    almocoRejected: '50000000-0000-4000-8000-000000000003',
  },
} as const;

export function daysFromNow(days: number): Date {
  const date = new Date();
  date.setDate(date.getDate() + days);
  date.setHours(23, 59, 59, 999);
  return date;
}

export function hoursAgo(hours: number): Date {
  return new Date(Date.now() - hours * 60 * 60 * 1000);
}
