import { validate } from "class-validator";
import { RegisterDto } from "../register.dto";

describe("RegisterDto", () => {
  describe("validation", () => {
    it("should pass validation with valid data", async () => {
      const dto = new RegisterDto();
      dto.name = "John Doe";
      dto.email = "john@example.com";
      dto.password = "password123";
      dto.confirmPassword = "password123";

      const errors = await validate(dto);
      expect(errors).toHaveLength(0);
    });

    it("should fail validation with invalid email", async () => {
      const dto = new RegisterDto();
      dto.name = "John Doe";
      dto.email = "invalid-email";
      dto.password = "password123";
      dto.confirmPassword = "password123";

      const errors = await validate(dto);
      expect(errors.length).toBeGreaterThan(0);
      expect(errors.some((error) => error.property === "email")).toBe(true);
    });

    it("should fail validation with short name", async () => {
      const dto = new RegisterDto();
      dto.name = "J";
      dto.email = "john@example.com";
      dto.password = "password123";
      dto.confirmPassword = "password123";

      const errors = await validate(dto);
      expect(errors.length).toBeGreaterThan(0);
      expect(errors.some((error) => error.property === "name")).toBe(true);
    });

    it("should fail validation with short password", async () => {
      const dto = new RegisterDto();
      dto.name = "John Doe";
      dto.email = "john@example.com";
      dto.password = "123";
      dto.confirmPassword = "123";

      const errors = await validate(dto);
      expect(errors.length).toBeGreaterThan(0);
      expect(errors.some((error) => error.property === "password")).toBe(true);
    });

    it("should fail validation with missing name", async () => {
      const dto = new RegisterDto();
      dto.email = "john@example.com";
      dto.password = "password123";
      dto.confirmPassword = "password123";

      const errors = await validate(dto);
      expect(errors.length).toBeGreaterThan(0);
      expect(errors.some((error) => error.property === "name")).toBe(true);
    });

    it("should fail validation with missing email", async () => {
      const dto = new RegisterDto();
      dto.name = "John Doe";
      dto.password = "password123";
      dto.confirmPassword = "password123";

      const errors = await validate(dto);
      expect(errors.length).toBeGreaterThan(0);
      expect(errors.some((error) => error.property === "email")).toBe(true);
    });

    it("should fail validation with missing password", async () => {
      const dto = new RegisterDto();
      dto.name = "John Doe";
      dto.email = "john@example.com";
      dto.confirmPassword = "password123";

      const errors = await validate(dto);
      expect(errors.length).toBeGreaterThan(0);
      expect(errors.some((error) => error.property === "password")).toBe(true);
    });

    it("should fail validation with missing confirmPassword", async () => {
      const dto = new RegisterDto();
      dto.name = "John Doe";
      dto.email = "john@example.com";
      dto.password = "password123";

      const errors = await validate(dto);
      expect(errors.length).toBeGreaterThan(0);
      expect(errors.some((error) => error.property === "confirmPassword")).toBe(
        true
      );
    });
  });
});
