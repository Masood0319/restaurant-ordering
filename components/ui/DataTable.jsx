import { cn } from "@/lib/utils";

/**
 * columns: [{ key, header, render(row), className, headerClassName }]
 * Rows can be plain serialized objects; render functions stay in client code.
 */
export function DataTable({ columns, rows, emptyState, keyField = "id", className, onRowClick }) {
  if (!rows?.length) {
    return emptyState || null;
  }

  return (
    <div className={cn("overflow-x-auto", className)}>
      <table className="table-base min-w-[640px]">
        <thead>
          <tr>
            {columns.map((column) => (
              <th key={column.key} className={column.headerClassName} scope="col">
                {column.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, rowIndex) => (
            <tr
              key={row[keyField] ?? rowIndex}
              onClick={onRowClick ? () => onRowClick(row) : undefined}
              className={onRowClick ? "cursor-pointer" : undefined}
            >
              {columns.map((column) => (
                <td key={column.key} className={column.className}>
                  {column.render ? column.render(row) : row[column.key] ?? "—"}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
