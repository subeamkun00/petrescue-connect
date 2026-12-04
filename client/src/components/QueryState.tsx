import { getErrorMessage } from "../lib/error";

export function SkeletonList({ count = 4 }: { count?: number }) {
  return (
    <div className="space-y-3" aria-busy="true" aria-label="กำลังโหลด">
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="skeleton h-20 w-full" />
      ))}
    </div>
  );
}

export function ErrorBox({ error, onRetry }: { error: unknown; onRetry?: () => void }) {
  return (
    <div role="alert" className="alert alert-error alert-soft">
      <span>{getErrorMessage(error, "โหลดข้อมูลไม่สำเร็จ")}</span>
      {onRetry && (
        <button onClick={onRetry} className="btn btn-error btn-sm">
          ลองใหม่
        </button>
      )}
    </div>
  );
}
