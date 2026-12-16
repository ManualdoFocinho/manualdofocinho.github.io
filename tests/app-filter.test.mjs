import test from "node:test";
import assert from "node:assert/strict";
import { matchesProductFilter } from "../assets/app.js";

test("matchesProductFilter handles todos/todas, specific pets, ambos, and combined categories", () => {
  const dogProduct = { pet: "caes", category: "Alimentação" };
  const catProduct = { pet: "gatos", category: "Hidratação" };
  const bothProduct = { pet: "ambos", category: "Hidratação" };

  assert.equal(
    matchesProductFilter(dogProduct, { selectedPet: "todos", selectedCategory: "todas" }),
    true
  );
  assert.equal(
    matchesProductFilter(dogProduct, { selectedPet: "caes", selectedCategory: "todas" }),
    true
  );
  assert.equal(
    matchesProductFilter(dogProduct, { selectedPet: "gatos", selectedCategory: "todas" }),
    false
  );

  assert.equal(
    matchesProductFilter(bothProduct, { selectedPet: "caes", selectedCategory: "todas" }),
    true
  );
  assert.equal(
    matchesProductFilter(bothProduct, { selectedPet: "gatos", selectedCategory: "todas" }),
    true
  );

  assert.equal(
    matchesProductFilter(bothProduct, { selectedPet: "gatos", selectedCategory: "Hidratação" }),
    true
  );
  assert.equal(
    matchesProductFilter(bothProduct, { selectedPet: "gatos", selectedCategory: "Alimentação" }),
    false
  );
  assert.equal(
    matchesProductFilter(catProduct, { selectedPet: "caes", selectedCategory: "Hidratação" }),
    false
  );
});
