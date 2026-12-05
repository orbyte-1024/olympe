export function shouldReduceMotion(userPreference: boolean, systemPreference: boolean) {
  return userPreference || systemPreference;
}
