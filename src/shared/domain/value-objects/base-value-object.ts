export abstract class BaseValueObject<T> {
  protected constructor(protected readonly _value: T) {
    this.validate();
  }

  get value(): T {
    return this._value;
  }

  protected abstract validate(): void;

  equals(valueObject: BaseValueObject<T>): boolean {
    return JSON.stringify(this._value) === JSON.stringify(valueObject._value);
  }
}
