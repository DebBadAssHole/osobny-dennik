export const queryKeys = {
  entries: {
    all: () => ['entries'] as const,
    filtered: (cat?: string, kw?: string) => ['entries', { cat, kw }] as const,
    detail: (id: number) => ['entries', id] as const,
  },
  categories: {
    all: () => ['categories'] as const,
  },
  templates: {
    all: () => ['templates'] as const,
  },
  reminders: {
    forEntry: (id: number) => ['reminders', 'entry', id] as const,
    due: () => ['reminders', 'due'] as const,
  },
  backup: {
    latest: () => ['backup', 'latest'] as const,
  },
}
