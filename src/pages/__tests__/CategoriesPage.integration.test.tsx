import { render, screen, waitFor, fireEvent } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { Category } from "@/core/domain/entities/Category";
import { CategoriesPage } from "../CategoriesPage";

type StoredCategory = {
  id: string;
  name: string;
  parentId?: string;
  description?: string;
  sortOrder: number;
};

const mocks = vi.hoisted(() => ({
  rows: [] as StoredCategory[],
  updateCategory: vi.fn(),
  createCategory: vi.fn(),
  deleteCategory: vi.fn(),
}));

const treeFrom = (rows: StoredCategory[]): Category[] => {
  const ids = new Set(rows.map((row) => row.id));
  const build = (parentId?: string): Category[] =>
    rows
      .filter((row) =>
        parentId ? row.parentId === parentId : !row.parentId || !ids.has(row.parentId)
      )
      .sort((left, right) => left.sortOrder - right.sortOrder)
      .map(
        (row) =>
          new Category({
            ...row,
            parentId: row.parentId,
            children: build(row.id),
          })
      );
  return build();
};

const flatSorted = (rows: StoredCategory[]): Category[] =>
  [...rows]
    .sort((left, right) => left.sortOrder - right.sortOrder)
    .map((row) => new Category({ ...row }));

vi.mock("react-i18next", () => ({
  useTranslation: () => ({ t: (key: string) => key }),
}));

vi.mock("@/core/presentation/hooks/useAuth", () => ({
  useAuth: () => ({ user: { tenantId: "tenant-1" } }),
}));

vi.mock("@/core/presentation/hooks/useCategoryManagement", async () => {
  const React = await import("react");
  return {
    useCategoryManagement: () => {
      const [tree, setTree] = React.useState<Category[]>([]);
      const [categories, setCategories] = React.useState<Category[]>([]);
      const listTree = React.useCallback(async () => {
        const result = treeFrom(mocks.rows);
        setTree(result);
        return result;
      }, []);
      const listCategories = React.useCallback(async () => {
        const result = flatSorted(mocks.rows);
        setCategories(result);
        return {
          categories: result,
          total: result.length,
          page: 1,
          limit: 50,
          totalPages: 1,
        };
      }, []);
      const updateCategory = React.useCallback(
        async (id: string, payload: Partial<StoredCategory>) => {
          mocks.updateCategory(id, payload);
          const index = mocks.rows.findIndex((row) => row.id === id);
          if (index >= 0) {
            mocks.rows[index] = { ...mocks.rows[index], ...payload };
          }
          const saved = new Category(mocks.rows[index]);
          setCategories(flatSorted(mocks.rows));
          return saved;
        },
        []
      );
      return {
        categories,
        tree,
        page: 1,
        totalPages: 1,
        total: categories.length,
        isLoading: false,
        error: null,
        listCategories,
        listTree,
        createCategory: mocks.createCategory,
        updateCategory,
        deleteCategory: mocks.deleteCategory,
      };
    },
  };
});

describe("CategoriesPage", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.rows = [
      { id: "cat-a", name: "Chinese Food", sortOrder: 84 },
      { id: "cat-b", name: "Extra fees", sortOrder: 85 },
      { id: "cat-c", name: "Loaded Fries", sortOrder: 86 },
    ];
  });

  it("saves the new sort order and reorders the list", async () => {
    render(<CategoriesPage />);

    const rowNames = () =>
      screen.getAllByRole("listitem").map((item) => item.textContent || "");
    await waitFor(() =>
      expect(rowNames()[0]).toContain("Chinese Food")
    );
    expect(rowNames()[1]).toContain("Extra fees");

    fireEvent.click(screen.getByRole("button", { name: /Chinese Food/ }));
    fireEvent.change(screen.getByLabelText("categories.sortOrder"), {
      target: { value: "99" },
    });
    fireEvent.click(screen.getAllByRole("button", { name: "common.save" })[0]);

    await waitFor(() =>
      expect(mocks.updateCategory).toHaveBeenCalledWith(
        "cat-a",
        expect.objectContaining({ sortOrder: 99 })
      )
    );
    await waitFor(() => expect(rowNames()[2]).toContain("Chinese Food"));
    expect(rowNames()[0]).toContain("Extra fees");
    expect(rowNames()[1]).toContain("Loaded Fries");
  });

  it("saves a category's parent and shows it nested under that parent", async () => {
    render(<CategoriesPage />);

    await waitFor(() =>
      expect(screen.getAllByRole("listitem")[0].textContent).toContain("Chinese Food")
    );

    fireEvent.click(screen.getByRole("button", { name: /Loaded Fries/ }));
    fireEvent.change(screen.getByRole("combobox"), {
      target: { value: "cat-a" },
    });
    fireEvent.click(screen.getAllByRole("button", { name: "common.save" })[0]);

    await waitFor(() =>
      expect(mocks.updateCategory).toHaveBeenCalledWith(
        "cat-c",
        expect.objectContaining({ parentId: "cat-a" })
      )
    );
    // The form keeps the chosen parent after saving.
    expect(screen.getByRole("combobox")).toHaveValue("cat-a");
    // Loaded Fries now sits inside Chinese Food's branch, not as its own root.
    await waitFor(() => {
      const chineseRow = screen
        .getByRole("button", { name: /Chinese Food/ })
        .closest("li");
      expect(chineseRow?.textContent).toContain("Loaded Fries");
    });
  });
});
