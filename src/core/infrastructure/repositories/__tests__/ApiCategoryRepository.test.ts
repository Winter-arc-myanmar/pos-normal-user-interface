import { describe, expect, it, vi } from "vitest";
import { HttpClient } from "../../api/HttpClient";
import { ApiCategoryRepository } from "../ApiCategoryRepository";

describe("ApiCategoryRepository", () => {
  it("sends the new sort order when a category is updated", async () => {
    const patch = vi.fn().mockResolvedValue({
      success: true,
      data: {
        id: "cat-1",
        tenantId: "tenant-1",
        name: "Chinese Food",
        sortOrder: 2,
      },
    });
    const repository = new ApiCategoryRepository({
      patch,
    } as unknown as HttpClient);

    const saved = await repository.update("cat-1", {
      name: "Chinese Food",
      parentId: null,
      description: null,
      sortOrder: 2,
    });

    expect(patch).toHaveBeenCalledWith("/api/v1/categories/cat-1", {
      name: "Chinese Food",
      parentId: null,
      description: null,
      sortOrder: 2,
    });
    expect(saved.sortOrder).toBe(2);
  });
});
