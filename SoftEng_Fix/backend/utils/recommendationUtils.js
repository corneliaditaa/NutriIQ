module.exports.generateHealthRecommendations = (history) => {
  if (!history || history.length === 0) {
    return ["Start logging meals to get personalized recommendations."];
  }

  const totalCalories = history.reduce((sum, item) => sum + item.calories, 0);

  const suggestions = [];

  if (totalCalories > 2500) {
    suggestions.push("Your calorie intake is high today. Consider low-calorie meals.");
  } else {
    suggestions.push("Your calorie intake looks balanced. Keep it up!");
  }

  return suggestions;
};
