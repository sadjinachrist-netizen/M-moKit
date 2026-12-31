export function TitrePage({ titre, children }: { titre: string; children?: React.ReactNode }) {
  return (
    <div className="mb-7 flex flex-col gap-1.5 last:mb-0">
      <h1 className="text-3xl leading-[1.08] font-bold sm:text-[40px]">{titre}</h1>
      {children && <p className="text-muted-foreground">{children}</p>}
    </div>
  );
}
