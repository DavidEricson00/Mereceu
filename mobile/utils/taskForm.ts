
import type { CreateTaskInput } from
  '@/schemas/task/create-task.schema';

import type { UpdateTaskInput } from
  '@/schemas/task/update-task.schema';

import type { TaskCategory } from
  '@/schemas/task/task-enums.schema';

import type { TaskResponse } from
  '@/schemas/task/task-response.schema';

export interface TaskFormValues {
  title: string;
  description: string;
  category: TaskCategory | '';
  points: string;
  dueDate: string;
  requiredProof: boolean;
}

export const EMPTY_TASK_FORM: TaskFormValues = {
  title: '',
  description: '',
  category: '',
  points: '',
  dueDate: '',
  requiredProof: false,
};

export function formatTaskDate(
  date: Date | null,
): string {
  if (!date) {
    return '';
  }

  const day = String(date.getDate()).padStart(2, '0');
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const year = date.getFullYear();

  return `${day}/${month}/${year}`;
}

export function parseTaskDate(
  value: string,
  options?: { allowPast?: boolean },
): string | null {
  const trimmed = value.trim();

  if (!trimmed) {
    return null;
  }

  const match = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(
    trimmed,
  );

  if (!match) {
    throw new Error(
      'Informe a data no formato DD/MM/AAAA.',
    );
  }

  const day = Number(match[1]);
  const month = Number(match[2]);
  const year = Number(match[3]);

  const date = new Date(
    year,
    month - 1,
    day,
    23,
    59,
    59,
    999,
  );

  if (
    year < 1000 ||
    date.getFullYear() !== year ||
    date.getMonth() !== month - 1 ||
    date.getDate() !== day
  ) {
    throw new Error('Informe uma data válida.');
  }

  if (!options?.allowPast && date.getTime() < Date.now()) {
    throw new Error('A data limite não pode ser anterior à data atual.');
  }

  return date.toISOString();
}

export function taskToFormValues(
  task: TaskResponse,
): TaskFormValues {
  return {
    title: task.title,
    description: task.description ?? '',
    category: task.category,
    points: String(task.points),
    dueDate: formatTaskDate(task.dueDate),
    requiredProof: task.requiredProof,
  };
}

export function formToCreateInput(
  values: TaskFormValues,
  options?: { allowPastDueDate?: boolean },
): CreateTaskInput {
  if (!values.category) {
    throw new Error('Selecione uma categoria.');
  }

  if (!/^\d+$/.test(values.points.trim())) {
    throw new Error(
      'Informe uma quantidade inteira de pontos.',
    );
  }

  const points = Number(values.points);

  if (!Number.isSafeInteger(points) || points < 1 || points > 100_000) {
    throw new Error(
      'Os pontos devem ser um número inteiro entre 1 e 100.000.',
    );
  }

  return {
    title: values.title.trim(),
    description: values.description.trim() || null,
    category: values.category,
    points,
    dueDate: parseTaskDate(values.dueDate, {
      allowPast: options?.allowPastDueDate,
    }),
    requiredProof: values.requiredProof,
  };
}

export function buildTaskChanges(
  original: TaskResponse,
  values: TaskFormValues,
  removeImage: boolean,
): UpdateTaskInput {
  const dueDateChanged =
    values.dueDate.trim() !== formatTaskDate(original.dueDate);
  const current = formToCreateInput(values, {
    allowPastDueDate: !dueDateChanged,
  });
  const changes: UpdateTaskInput = {};

  if (current.title !== original.title.trim()) {
    changes.title = current.title;
  }

  if (
    current.description !==
    (original.description?.trim() || null)
  ) {
    changes.description = current.description;
  }

  if (current.category !== original.category) {
    changes.category = current.category;
  }

  if (current.points !== original.points) {
    changes.points = current.points;
  }

  if (
    values.dueDate.trim() !==
    formatTaskDate(original.dueDate)
  ) {
    changes.dueDate = current.dueDate;
  }

  if (current.requiredProof !== original.requiredProof) {
    changes.requiredProof = current.requiredProof;
  }

  if (removeImage && original.imageUrl) {
    changes.removeImage = true;
  }

  return changes;
}

export function hasTaskFormChanges(
  original: TaskResponse,
  values: TaskFormValues,
  hasNewImage: boolean,
  removeImage: boolean,
): boolean {
  if (hasNewImage) {
    return true;
  }

  try {
    return Object.keys(
      buildTaskChanges(
        original,
        values,
        removeImage,
      ),
    ).length > 0;
  } catch {
    return true;
  }
}
