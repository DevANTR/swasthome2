import type { ReactNode, ThHTMLAttributes, TdHTMLAttributes } from "react";

export function Table({ children }: { children: ReactNode }) {
  return (
    <div className="overflow-x-auto rounded-lg border border-line bg-canvas-raised">
      <table className="w-full text-left text-sm">{children}</table>
    </div>
  );
}

export function THead({ children }: { children: ReactNode }) {
  return <thead className="text-xs uppercase tracking-wide text-ink-faint">{children}</thead>;
}

export function TBody({ children }: { children: ReactNode }) {
  return <tbody className="divide-y divide-line">{children}</tbody>;
}

export function Tr({ children, className, ...rest }: { children: ReactNode; className?: string; onClick?: () => void }) {
  return (
    <tr
      {...rest}
      className={["hover:bg-canvas-sunken/50", rest.onClick ? "cursor-pointer" : "", className ?? ""].join(" ")}
    >
      {children}
    </tr>
  );
}

export function Th(props: ThHTMLAttributes<HTMLTableCellElement>) {
  return <th {...props} className={["px-4 py-3 font-medium", props.className ?? ""].join(" ")} />;
}

export function Td(props: TdHTMLAttributes<HTMLTableCellElement>) {
  return <td {...props} className={["px-4 py-3", props.className ?? ""].join(" ")} />;
}

export function EmptyRow({ colSpan, children }: { colSpan: number; children: ReactNode }) {
  return (
    <tr>
      <td colSpan={colSpan} className="px-4 py-8 text-center text-ink-faint">
        {children}
      </td>
    </tr>
  );
}
