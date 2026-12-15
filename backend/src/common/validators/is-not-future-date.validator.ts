import { registerDecorator, ValidationOptions } from 'class-validator';

/** Поточна дата у форматі YYYY-MM-DD за локальним часом. */
export function todayIso(now: Date = new Date()): string {
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/** Дата у форматі YYYY-MM-DD не пізніше сьогоднішньої. */
export function IsNotFutureDate(
  options?: ValidationOptions,
): PropertyDecorator {
  return (target: object, propertyName: string | symbol) => {
    registerDecorator({
      name: 'isNotFutureDate',
      target: target.constructor,
      propertyName: String(propertyName),
      options: { message: 'Дата не може бути в майбутньому.', ...options },
      validator: {
        validate: (value: unknown) =>
          typeof value === 'string' && value <= todayIso(),
      },
    });
  };
}
