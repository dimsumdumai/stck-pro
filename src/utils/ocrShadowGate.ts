type PublishThenShadowOptions = {
  enabled: boolean;
  publishProduction: () => void;
  startShadow: () => Promise<void>;
  onShadowError?: (error: unknown) => void;
};

export function publishProductionThenStartShadow({
  enabled,
  publishProduction,
  startShadow,
  onShadowError,
}: PublishThenShadowOptions): void {
  publishProduction();

  if (!enabled) return;

  try {
    void startShadow().catch((error: unknown) => {
      onShadowError?.(error);
    });
  } catch (error) {
    onShadowError?.(error);
  }
}
