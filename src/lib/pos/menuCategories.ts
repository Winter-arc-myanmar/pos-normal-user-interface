import { Category } from "@/core/domain/entities/Category";

/** A product category as the menu needs it: a category id and its display name. */
type CategorisedProduct = { categoryId?: string; categoryName?: string };

export interface MenuSubCategory {
  id: string;
  name: string;
}

export interface MenuMainCategory {
  id: string;
  name: string;
  subCategories: MenuSubCategory[];
}

export interface MenuCategoryPath {
  mainId: string;
  mainName: string;
  mainSortOrder: number;
  subId?: string;
  subName?: string;
  subSortOrder?: number;
}

export interface MenuCategories {
  mains: MenuMainCategory[];
  paths: Map<string, MenuCategoryPath>;
}

const flattenCategories = (items: Category[], parentId?: string): Category[] =>
  items.flatMap((item) => {
    const node = new Category({
      ...item,
      parentId: item.parentId ?? parentId,
      children: undefined,
    });
    return [node, ...flattenCategories(item.children ?? [], item.id)];
  });

/** The categories as a tree of roots with their children, from a tree or flat list. */
const categoryForest = (categories: Category[]): Category[] => {
  const nodes = flattenCategories(categories).map(
    (node) => new Category({ ...node, children: [] })
  );
  const byId = new Map(nodes.map((node) => [node.id, node]));
  const roots: Category[] = [];
  for (const node of nodes) {
    const parent = node.parentId ? byId.get(node.parentId) : undefined;
    if (parent) parent.children!.push(node);
    else roots.push(node);
  }
  return roots;
};

const sortOrderOf = (category: Category): number => {
  const value = Number(category.sortOrder);
  return Number.isFinite(value) ? value : 0;
};

/**
 * Each category id mapped to the main category it sits under, and to the
 * subcategory below that main category when it is nested. Anything below a
 * subcategory stays under that subcategory, so the menu shows two levels.
 */
export function categoryPathMap(categories: Category[]): Map<string, MenuCategoryPath> {
  const paths = new Map<string, MenuCategoryPath>();
  const walk = (
    category: Category,
    main: { id: string; name: string; sortOrder: number },
    sub?: { id: string; name: string; sortOrder: number }
  ) => {
    const pathSub =
      category.id === main.id
        ? undefined
        : sub ?? { id: category.id, name: category.name, sortOrder: sortOrderOf(category) };
    paths.set(category.id, {
      mainId: main.id,
      mainName: main.name,
      mainSortOrder: main.sortOrder,
      ...(pathSub
        ? { subId: pathSub.id, subName: pathSub.name, subSortOrder: pathSub.sortOrder }
        : {}),
    });
    for (const child of category.children ?? []) walk(child, main, pathSub);
  };
  for (const root of categoryForest(categories)) {
    walk(root, { id: root.id, name: root.name, sortOrder: sortOrderOf(root) });
  }
  return paths;
}

/** Where a product sits in the category tree; unknown categories stand alone as a main. */
export const productMenuCategoryPath = (
  product: CategorisedProduct,
  paths: Map<string, MenuCategoryPath>
): MenuCategoryPath | undefined => {
  if (!product.categoryId) return undefined;
  return (
    paths.get(product.categoryId) ?? {
      mainId: product.categoryId,
      mainName: product.categoryName || product.categoryId,
      mainSortOrder: Number.MAX_SAFE_INTEGER,
    }
  );
};

/**
 * The menu's main categories and their subcategories, keeping the main categories
 * that hold at least one of the given products. Every subcategory under a main
 * category is offered, with or without products of its own, ordered by sort order
 * (then by the tree's own order when two share it).
 */
export function buildMenuCategories(
  products: CategorisedProduct[],
  categories: Category[]
): MenuCategories {
  const paths = categoryPathMap(categories);
  const mainOrder = new Map<string, number>();
  let nextOrder = 0;
  for (const path of paths.values()) {
    if (!mainOrder.has(path.mainId)) mainOrder.set(path.mainId, nextOrder++);
  }

  const treeSubs = new Map<
    string,
    { id: string; name: string; sortOrder: number; order: number }[]
  >();
  let subSequence = 0;
  for (const path of paths.values()) {
    if (!path.subId || !path.subName) continue;
    const subs = treeSubs.get(path.mainId) ?? [];
    if (subs.some((sub) => sub.id === path.subId)) continue;
    subs.push({
      id: path.subId,
      name: path.subName,
      sortOrder: path.subSortOrder ?? 0,
      order: subSequence++,
    });
    treeSubs.set(path.mainId, subs);
  }

  const entries = new Map<
    string,
    {
      main: MenuMainCategory;
      sortOrder: number;
      order: number;
    }
  >();
  let fallbackOrder = Number.MAX_SAFE_INTEGER;
  let sequence = 0;
  for (const product of products) {
    const path = productMenuCategoryPath(product, paths);
    if (!path || entries.has(path.mainId)) continue;
    entries.set(path.mainId, {
      main: { id: path.mainId, name: path.mainName, subCategories: [] },
      sortOrder: path.mainSortOrder,
      order: mainOrder.get(path.mainId) ?? fallbackOrder + sequence++,
    });
  }

  const mains = [...entries.values()]
    .sort((left, right) => left.sortOrder - right.sortOrder || left.order - right.order)
    .map((entry) => ({
      ...entry.main,
      subCategories: [...(treeSubs.get(entry.main.id) ?? [])]
        .sort((left, right) => left.sortOrder - right.sortOrder || left.order - right.order)
        .map(({ id, name }) => ({ id, name })),
    }));
  return { mains, paths };
}

/** Whether a product belongs to the chosen main category and subcategory. */
export const productInMenuCategory = (
  product: CategorisedProduct,
  mainId: string,
  subId: string,
  paths: Map<string, MenuCategoryPath>
): boolean => {
  if (mainId === "ALL") return true;
  const path = productMenuCategoryPath(product, paths);
  if (!path || path.mainId !== mainId) return false;
  return subId === "ALL" || path.subId === subId;
};
