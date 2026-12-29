export async function loadComponent() {
  if (!import.meta.env.SSR) {
    return import('./custom/components/stages/violating-stage.svelte');
  }

  return null;
}
