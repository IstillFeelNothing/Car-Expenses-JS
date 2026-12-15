import { BadRequestException, ValidationError } from '@nestjs/common';

/** Збирає повідомлення з дерева помилок class-validator, разом із вкладеними. */
function collectMessages(errors: ValidationError[]): string[] {
  return errors.flatMap((error) => {
    const own = Object.entries(error.constraints ?? {}).map(([key, message]) =>
      key === 'whitelistValidation'
        ? `Невідомий параметр запиту: ${error.property}.`
        : message,
    );
    return [...own, ...collectMessages(error.children ?? [])];
  });
}

/**
 * Помилки валідації перетворюються в 400 з одним рядком у message,
 * щоб формат збігався з іншими помилками: { statusCode, message, error }.
 */
export function validationExceptionFactory(
  errors: ValidationError[],
): BadRequestException {
  const message =
    collectMessages(errors).join(' ') || 'Некоректні параметри запиту.';
  return new BadRequestException(message);
}
