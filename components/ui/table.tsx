import React from "react"

export function Table({ 
  children, 
  className, 
  ...props 
}: React.HTMLAttributes<HTMLTableElement>) {
  return (
    <table className={`w-full text-sm ${className || ""}`} {...props}>
      {children}
    </table>
  )
}

export function TableHeader({ 
  children, 
  className, 
  ...props 
}: React.HTMLAttributes<HTMLTableSectionElement>) {
  return (
    <thead className={`border-b border-border bg-accent/30 ${className || ""}`} {...props}>
      {children}
    </thead>
  )
}

export function TableBody({ 
  children, 
  className, 
  ...props 
}: React.HTMLAttributes<HTMLTableSectionElement>) {
  return (
    <tbody className={`divide-y divide-border ${className || ""}`} {...props}>
      {children}
    </tbody>
  )
}

export function TableRow({ 
  children, 
  className, 
  ...props 
}: React.HTMLAttributes<HTMLTableRowElement>) {
  return (
    <tr className={`hover:bg-accent/10 transition-colors ${className || ""}`} {...props}>
      {children}
    </tr>
  )
}

export function TableHead({ 
  children, 
  className, 
  ...props 
}: React.ThHTMLAttributes<HTMLTableCellElement>) {
  return (
    <th className={`text-left py-3 px-4 font-semibold ${className || ""}`} {...props}>
      {children}
    </th>
  )
}

export function TableCell({ 
  children, 
  className, 
  ...props 
}: React.TdHTMLAttributes<HTMLTableCellElement>) {
  return (
    <td className={`py-3 px-4 ${className || ""}`} {...props}>
      {children}
    </td>
  )
}