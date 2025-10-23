import { validate } from "class-validator";
import { SendDirectMessageDto } from "../send-direct-message.dto";

describe("SendDirectMessageDto", () => {
  it("should be defined", () => {
    expect(SendDirectMessageDto).toBeDefined();
  });

  describe("validation", () => {
    it("should pass validation with valid data", async () => {
      const dto = new SendDirectMessageDto();
      dto.receiverId = "550e8400-e29b-41d4-a716-446655440000";
      dto.content = "Hello!";

      const errors = await validate(dto);
      expect(errors).toHaveLength(0);
    });

    it("should pass validation with image URL", async () => {
      const dto = new SendDirectMessageDto();
      dto.receiverId = "550e8400-e29b-41d4-a716-446655440000";
      dto.imageUrl = "https://example.com/image.jpg";

      const errors = await validate(dto);
      expect(errors).toHaveLength(0);
    });

    it("should fail validation without receiverId", async () => {
      const dto = new SendDirectMessageDto();
      dto.content = "Hello!";

      const errors = await validate(dto);
      expect(errors).toHaveLength(1);
      expect(errors[0].constraints?.isNotEmpty).toBeDefined();
    });

    it("should fail validation with invalid receiverId format", async () => {
      const dto = new SendDirectMessageDto();
      dto.receiverId = "invalid-uuid";
      dto.content = "Hello!";

      const errors = await validate(dto);
      expect(errors).toHaveLength(1);
      expect(errors[0].constraints?.isUuid).toBeDefined();
    });

    it("should fail validation with content too long", async () => {
      const dto = new SendDirectMessageDto();
      dto.receiverId = "550e8400-e29b-41d4-a716-446655440000";
      dto.content = "a".repeat(2001); // More than 2000 characters

      const errors = await validate(dto);
      expect(errors).toHaveLength(1);
      expect(errors[0].constraints?.maxLength).toBeDefined();
    });

    it("should fail validation with invalid image URL", async () => {
      const dto = new SendDirectMessageDto();
      dto.receiverId = "550e8400-e29b-41d4-a716-446655440000";
      dto.imageUrl = "invalid-url";

      const errors = await validate(dto);
      expect(errors).toHaveLength(1);
      expect(errors[0].constraints?.isUrl).toBeDefined();
    });

    it("should fail validation when both content and imageUrl are empty", async () => {
      const dto = new SendDirectMessageDto();
      dto.receiverId = "550e8400-e29b-41d4-a716-446655440000";

      const errors = await validate(dto);
      expect(errors).toHaveLength(1);
      expect(errors[0].constraints?.isString).toBeDefined();
    });

    it("should pass validation with only content", async () => {
      const dto = new SendDirectMessageDto();
      dto.receiverId = "550e8400-e29b-41d4-a716-446655440000";
      dto.content = "Hello!";
      dto.imageUrl = undefined;

      const errors = await validate(dto);
      expect(errors).toHaveLength(0);
    });

    it("should pass validation with only imageUrl", async () => {
      const dto = new SendDirectMessageDto();
      dto.receiverId = "550e8400-e29b-41d4-a716-446655440000";
      dto.content = undefined;
      dto.imageUrl = "https://example.com/image.jpg";

      const errors = await validate(dto);
      expect(errors).toHaveLength(0);
    });
  });
});
