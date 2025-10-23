// TODO: EXPANDIR TESTES - Adicionar testes para endpoints críticos (auth, posts, store)
// TODO: IMPLEMENTAR SETUP - Configurar banco de teste, mocks, fixtures
// TODO: IMPLEMENTAR VALIDAÇÃO - Testar validações de entrada, errors, edge cases
// TODO: IMPLEMENTAR SEGURANÇA - Testar autenticação, autorização, rate limiting
import { Test, TestingModule } from "@nestjs/testing";
import { INestApplication } from "@nestjs/common";
import request from "supertest";
import { AppModule } from "./../src/app.module";

describe("AppController (e2e)", () => {
  let app: INestApplication;

  beforeEach(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    await app.init();
  });

  it("/ (GET)", () => {
    return request(app.getHttpServer())
      .get("/")
      .expect(200)
      .expect("Hello World!");
  });
});
