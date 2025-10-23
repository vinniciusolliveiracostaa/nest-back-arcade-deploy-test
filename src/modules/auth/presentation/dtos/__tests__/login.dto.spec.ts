import { validate } from "class-validator";
import { LoginDto } from "../login.dto";

describe("LoginDto", () => {
  describe("validation", () => {
    it("should pass validation with valid data", async () => {
      const dto = new LoginDto();
      dto.email = "john@example.com";
      dto.password = "password123";

      const errors = await validate(dto);
      expect(errors).toHaveLength(0);
    });

    it("should fail validation with invalid email", async () => {
      const dto = new LoginDto();
      dto.email = "invalid-email";
      dto.password = "password123";

      const errors = await validate(dto);
      expect(errors.length).toBeGreaterThan(0);
      expect(errors.some((error) => error.property === "email")).toBe(true);
    });

    it("should fail validation with missing email", async () => {
      const dto = new LoginDto();
      dto.password = "password123";

      const errors = await validate(dto);
      expect(errors.length).toBeGreaterThan(0);
      expect(errors.some((error) => error.property === "email")).toBe(true);
    });

    it("should fail validation with missing password", async () => {
      const dto = new LoginDto();
      dto.email = "john@example.com";

      const errors = await validate(dto);
      expect(errors.length).toBeGreaterThan(0);
      expect(errors.some((error) => error.property === "password")).toBe(true);
    });

    it("should fail validation with empty email", async () => {
      const dto = new LoginDto();
      dto.email = "";
      dto.password = "password123";

      const errors = await validate(dto);
      expect(errors.length).toBeGreaterThan(0);
      expect(errors.some((error) => error.property === "email")).toBe(true);
    });

    it("should fail validation with empty password", async () => {
      const dto = new LoginDto();
      dto.email = "john@example.com";
      dto.password = "";

      const errors = await validate(dto);
      expect(errors.length).toBeGreaterThan(0);
      expect(errors.some((error) => error.property === "password")).toBe(true);
    });
  });
});
