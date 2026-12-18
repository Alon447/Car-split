import { Spinner } from "@/components/base/spinner/spinner";

export function FullScreenSpinner() {
  return (
    <div className="grid min-h-dvh place-items-center bg-background-secondary-default">
      <Spinner size="lg" />
    </div>
  );
}
