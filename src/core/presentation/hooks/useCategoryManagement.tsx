import { useCallback, useState } from "react";
import {
  CategoryFilterDTO,
  CreateCategoryDTO,
  UpdateCategoryDTO,
} from "../../application/dtos/CategoryDTO";
import { Category } from "../../domain/entities/Category";
import { ICategoryService } from "../../domain/services/ICategoryService";
import container from "../../infrastructure/di/container";

const flattenTree = (nodes: Category[]): Category[] =>
  nodes.flatMap((node) => [
    new Category({ ...node, children: undefined }),
    ...flattenTree(node.children ?? []),
  ]);

const rebuildTree = (nodes: Category[]): Category[] => {
  const ids = new Set(nodes.map((node) => node.id));
  const byParent = new Map<string, Category[]>();
  for (const node of nodes) {
    const parent = node.parentId && ids.has(node.parentId) ? node.parentId : "";
    const list = byParent.get(parent) ?? [];
    list.push(node);
    byParent.set(parent, list);
  }
  const attach = (parentId: string): Category[] =>
    (byParent.get(parentId) ?? []).map(
      (node) => new Category({ ...node, children: attach(node.id) })
    );
  return attach("");
};

/** Puts a saved category in the tree under the parent it names now. */
const replaceCategoryInTree = (nodes: Category[], updated: Category): Category[] => {
  if (!nodes.length) return nodes;
  const flattened = flattenTree(nodes);
  const next = flattened.map((node) =>
    node.id === updated.id ? new Category({ ...updated }) : node
  );
  return rebuildTree(next);
};

export function useCategoryManagement() {
  const service = container.resolve<ICategoryService>("categoryService");
  const [categories, setCategories] = useState<Category[]>([]);
  const [tree, setTree] = useState<Category[]>([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const run = useCallback(async <T,>(operation: () => Promise<T>): Promise<T> => {
    setIsLoading(true);
    setError(null);
    try {
      return await operation();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Category request failed");
      throw caught;
    } finally {
      setIsLoading(false);
    }
  }, []);

  const listCategories = useCallback(
    (params?: CategoryFilterDTO) =>
      run(async () => {
        const result = await service.list(params);
        setCategories(result.categories);
        setPage(result.page);
        setTotalPages(result.totalPages);
        setTotal(result.total);
        return result;
      }),
    [run, service]
  );

  const listTree = useCallback(
    () =>
      run(async () => {
        const result = await service.tree();
        setTree(result);
        return result;
      }),
    [run, service]
  );

  const createCategory = useCallback(
    (payload: CreateCategoryDTO) =>
      run(async () => {
        const created = await service.create(payload);
        setCategories((current) => [created, ...current]);
        setTotal((current) => current + 1);
        return created;
      }),
    [run, service]
  );

  const updateCategory = useCallback(
    (id: string, payload: UpdateCategoryDTO) =>
      run(async () => {
        const updated = await service.update(id, payload);
        setCategories((current) =>
          current.map((item) => (item.id === updated.id ? updated : item))
        );
        setTree((current) => replaceCategoryInTree(current, updated));
        return updated;
      }),
    [run, service]
  );

  const deleteCategory = useCallback(
    (id: string) =>
      run(async () => {
        const removed = await service.delete(id);
        setCategories((current) => current.filter((item) => item.id !== id));
        setTotal((current) => Math.max(0, current - 1));
        return removed;
      }),
    [run, service]
  );

  return {
    categories,
    tree,
    page,
    totalPages,
    total,
    isLoading,
    error,
    listCategories,
    listTree,
    createCategory,
    updateCategory,
    deleteCategory,
  };
}
