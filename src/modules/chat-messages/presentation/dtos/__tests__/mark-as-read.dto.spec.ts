import { validate } from "class-validator";
import { MarkAsReadDto } from "../mark-chat-as-read.dto";

describe("MarkAsReadDto", () => {
  it("should be defined", () => {
    expect(MarkAsReadDto).toBeDefined();
  });

  describe("validation", () => {
    it("should pass validation with valid UUID", async () => {
      const dto = new MarkAsReadDto();
      dto.otherUserId = "550e8400-e29b-41d4-a716-446655440000";

      const errors = await validate(dto);
      expect(errors).toHaveLength(0);
    });

    it("should fail validation without otherUserId", async () => {
      const dto = new MarkAsReadDto();

      const errors = await validate(dto);
      expect(errors).toHaveLength(1);
      expect(errors[0].constraints?.isUuid).toBeDefined();
    });

    it("should fail validation with invalid UUID format", async () => {
      const dto = new MarkAsReadDto();
      dto.otherUserId = "invalid-uuid";

      const errors = await validate(dto);
      expect(errors).toHaveLength(1);
      expect(errors[0].constraints?.isUuid).toBeDefined();
    });

    it("should fail validation with empty string", async () => {
      const dto = new MarkAsReadDto();
      dto.otherUserId = "";

      const errors = await validate(dto);
      expect(errors).toHaveLength(1);
      expect(errors[0].constraints?.isUuid).toBeDefined();
    });

    it("should pass validation with different UUID versions", async () => {
      const dto = new MarkAsReadDto();
      dto.otherUserId = "a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11";

      const errors = await validate(dto);
      expect(errors).toHaveLength(0);
    });
  });
});
