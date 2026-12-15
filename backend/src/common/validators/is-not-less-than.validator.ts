import {
  registerDecorator,
  ValidationArguments,
  ValidationOptions,
} from 'class-validator';

/**
 * Значення поля не менше за значення іншого поля того самого об'єкта
 * (дата «до» не раніше дати «від», максимум не менший за мінімум).
 * Якщо одне з полів відсутнє, перевірка пропускається.
 */
export function IsNotLessThan(
  otherProperty: string,
  options?: ValidationOptions,
): PropertyDecorator {
  return (target: object, propertyName: string | symbol) => {
    registerDecorator({
      name: 'isNotLessThan',
      target: target.constructor,
      propertyName: String(propertyName),
      constraints: [otherProperty],
      options,
      validator: {
        validate(value: unknown, args: ValidationArguments) {
          const other = (args.object as Record<string, unknown>)[otherProperty];
          if (value === undefined || other === undefined) {
            return true;
          }
          if (typeof value === 'number' && typeof other === 'number') {
            return value >= other;
          }
          if (typeof value === 'string' && typeof other === 'string') {
            return value >= other;
          }
          return true;
        },
      },
    });
  };
}
