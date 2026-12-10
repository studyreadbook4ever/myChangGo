interface Navigator {
  readonly connection?: { readonly saveData?: boolean };
}

interface WindowEventMap {
  "journey-beat": CustomEvent<{ index: number }>;
  "experience-open": Event;
}
