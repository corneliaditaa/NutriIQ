module.exports.calculateMealCalories = (food, quantity) => {
  return food.calories * quantity;
};

module.exports.calculateMacros = (food, quantity) => {
  return {
    protein: food.protein * quantity,
    carbs: food.carbs * quantity,
    fat: food.fat * quantity,
  };
};
