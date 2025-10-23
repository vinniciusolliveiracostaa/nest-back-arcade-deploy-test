// Base interface para todos os use cases da aplicação
// Garante consistência arquitetural e tipagem forte
// Melhorias futuras: tipos genéricos específicos, error handling padrão, middleware system
export interface UseCase<Input = any, Output = any> {
  execute(input: Input): Promise<Output>;
}

// Interface para use cases que precisam de validação de entrada
export interface ValidatedUseCase<Input = any, Output = any>
  extends UseCase<Input, Output> {
  validate(input: Input): void | Promise<void>;
}

// Interface para use cases que precisam de logging automático
export interface LoggedUseCase<Input = any, Output = any>
  extends UseCase<Input, Output> {
  getUseCaseName(): string;
}
