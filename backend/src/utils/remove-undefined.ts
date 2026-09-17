export type RemoveUndefined<T> = {
  [K in keyof T]?: Exclude<T[K], undefined>;
};

export function removeUndefined<T extends object>(
  data: T,
): RemoveUndefined<T> {
  const result = {} as RemoveUndefined<T>;

  for (const [key, value] of Object.entries(data)) {
    if (value !== undefined) {
      (result as Record<string, unknown>)[key] = value;
    }
  }

  return result;
}
