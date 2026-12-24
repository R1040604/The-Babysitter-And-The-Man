export const gameState = {
  phase: "livingRoom",   // livingRoom | phoneRinging | phoneCall | postCallChoice | hallway | ending
  ignoreCount: 0,
  phoneChoice: null,     // "answer" | "ignore"
  upstairsChoice: null,  // "go" | "ignore"
  tension: 0,
};

export function resetGameState() {
  gameState.phase = "livingRoom";
  gameState.ignoreCount = 0;
  gameState.phoneChoice = null;
  gameState.upstairsChoice = null;
  gameState.tension = 0;
}