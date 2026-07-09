import * as React from "react"

import { cn } from "@/lib/utils"

function Textarea({ className, ...props }: React.ComponentProps<"textarea">) {
  return (
    <textarea
      data-slot="textarea"
      className={cn(
        "border-purple-200 dark:border-purple-800/50 placeholder:text-gray-500 dark:placeholder:text-gray-400 focus-visible:border-purple-500 dark:focus-visible:border-purple-600 focus-visible:ring-purple-200 dark:focus-visible:ring-purple-800/50 aria-invalid:ring-destructive/20 dark:aria-invalid:ring-destructive/40 aria-invalid:border-destructive bg-white dark:bg-gray-800 flex field-sizing-content min-h-16 w-full rounded-md border px-3 py-2 text-base text-gray-900 dark:text-gray-100 shadow-xs transition-[color,box-shadow] outline-none focus-visible:ring-[3px] disabled:cursor-not-allowed disabled:opacity-50 md:text-sm",
        className
      )}
      {...props}
    />
  )
}

export { Textarea }
