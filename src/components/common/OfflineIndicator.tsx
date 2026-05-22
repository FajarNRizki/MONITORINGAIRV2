export function OfflineIndicator() {
  return (
    <div className="flex items-center gap-2 px-4 py-3 bg-amber-500/10 border border-amber-500/30 rounded-lg animate-fade-in">
      <div className="w-2 h-2 rounded-full bg-amber-400 animate-pulse-soft" />
      <span className="text-sm text-amber-300">
        Koneksi terputus — mencoba menghubungkan kembali...
      </span>
    </div>
  );
}
