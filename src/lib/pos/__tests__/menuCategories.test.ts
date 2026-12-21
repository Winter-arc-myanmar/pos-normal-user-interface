import { describe, expect, it } from "vitest";
import { Category } from "@/core/domain/entities/Category";
import {
  buildMenuCategories,
  categoryPathMap,
  productInMenuCategory,
} from "../menuCategories";

const category = (
  id: string,
  name: string,
  sortOrder: number,
  children: Category[] = []
): Category => new Category({ id, name, sortOrder, children });

const food = category("cat-food", "Food Menu", 1, [
  category("cat-noodles", "Noodles", 1, [category("cat-fried", "Fried", 5)]),
  category("cat-rice", "Rice", 2),
]);
const drinks = category("cat-drinks", "Drink Menu", 2);
const tree = [food, drinks];

describe("menu categories", () => {
  it("maps each category to its main and first subcategory below it", () => {
    const paths = categoryPathMap(tree);

    expect(paths.get("cat-food")).toEqual({
      mainId: "cat-food",
      mainName: "Food Menu",
      mainSortOrder: 1,
    });
    expect(paths.get("cat-noodles")).toEqual({
      mainId: "cat-food",
      mainName: "Food Menu",
      mainSortOrder: 1,
      subId: "cat-noodles",
      subName: "Noodles",
      subSortOrder: 1,
    });
    // Deeper levels stay under the subcategory they came from.
    expect(paths.get("cat-fried")).toEqual({
      mainId: "cat-food",
      mainName: "Food Menu",
      mainSortOrder: 1,
      subId: "cat-noodles",
      subName: "Noodles",
      subSortOrder: 1,
    });
  });

  it("lists only the mains and subcategories that have products, in tree order", () => {
    const { mains } = buildMenuCategories(
      [
        { categoryId: "cat-fried", categoryName: "Fried" },
        { categoryId: "cat-rice", categoryName: "Rice" },
        { categoryId: "cat-drinks", categoryName: "Drink Menu" },
      ],
      tree
    );

    expect(mains).toEqual([
      {
        id: "cat-food",
        name: "Food Menu",
        subCategories: [
          { id: "cat-noodles", name: "Noodles" },
          { id: "cat-rice", name: "Rice" },
        ],
      },
      { id: "cat-drinks", name: "Drink Menu", subCategories: [] },
    ]);
  });

  it("orders mains and subcategories by sort order, whatever order the server lists them in", () => {
    const shuffled = [
      category("cat-drinks", "Drink Menu", 2),
      category("cat-food", "Food Menu", 1, [
        category("cat-rice", "Rice", 20),
        category("cat-noodles", "Noodles", 10),
      ]),
    ];
    const { mains } = buildMenuCategories(
      [
        { categoryId: "cat-rice", categoryName: "Rice" },
        { categoryId: "cat-drinks", categoryName: "Drink Menu" },
        { categoryId: "cat-noodles", categoryName: "Noodles" },
      ],
      shuffled
    );

    expect(mains.map((main) => main.name)).toEqual(["Food Menu", "Drink Menu"]);
    expect(mains[0].subCategories.map((sub) => sub.name)).toEqual(["Noodles", "Rice"]);
  });

  it("offers every subcategory under a main category, even one with no products yet", () => {
    const withEmptyChild = [
      category("cat-food", "Food Menu", 1, [
        category("cat-noodles", "Noodles", 1),
        category("cat-rice", "Rice", 2),
        category("cat-soup", "Soup", 3),
      ]),
    ];
    const { mains } = buildMenuCategories(
      [{ categoryId: "cat-food", categoryName: "Food Menu" }],
      withEmptyChild
    );

    expect(mains).toHaveLength(1);
    expect(mains[0].name).toBe("Food Menu");
    expect(mains[0].subCategories).toEqual([
      { id: "cat-noodles", name: "Noodles" },
      { id: "cat-rice", name: "Rice" },
      { id: "cat-soup", name: "Soup" },
    ]);
  });

  it("filters by main category and then by subcategory", () => {
    const { paths } = buildMenuCategories([], tree);
    const noodle = { categoryId: "cat-fried", categoryName: "Fried" };
    const rice = { categoryId: "cat-rice", categoryName: "Rice" };
    const foodDirect = { categoryId: "cat-food", categoryName: "Food Menu" };
    const drink = { categoryId: "cat-drinks", categoryName: "Drink Menu" };

    expect(productInMenuCategory(drink, "ALL", "ALL", paths)).toBe(true);
    expect(productInMenuCategory(foodDirect, "cat-food", "ALL", paths)).toBe(true);
    expect(productInMenuCategory(foodDirect, "cat-food", "cat-noodles", paths)).toBe(false);
    expect(productInMenuCategory(noodle, "cat-food", "cat-noodles", paths)).toBe(true);
    expect(productInMenuCategory(noodle, "cat-food", "cat-rice", paths)).toBe(false);
    expect(productInMenuCategory(rice, "cat-food", "cat-rice", paths)).toBe(true);
    expect(productInMenuCategory(drink, "cat-food", "ALL", paths)).toBe(false);
  });

  it("keeps products whose category is not in the tree as their own main category", () => {
    const { mains, paths } = buildMenuCategories(
      [
        { categoryId: "cat-unknown", categoryName: "Seasonal" },
        { categoryId: "cat-food", categoryName: "Food Menu" },
      ],
      []
    );

    expect(mains).toEqual([
      { id: "cat-unknown", name: "Seasonal", subCategories: [] },
      { id: "cat-food", name: "Food Menu", subCategories: [] },
    ]);
    expect(paths.size).toBe(0);
  });

  it("accepts a flat category list with parent ids", () => {
    const paths = categoryPathMap([
      new Category({ id: "cat-food", name: "Food Menu", sortOrder: 1 }),
      new Category({ id: "cat-rice", name: "Rice", parentId: "cat-food", sortOrder: 2 }),
    ]);

    expect(paths.get("cat-rice")).toEqual({
      mainId: "cat-food",
      mainName: "Food Menu",
      mainSortOrder: 1,
      subId: "cat-rice",
      subName: "Rice",
      subSortOrder: 2,
    });
  });
});
