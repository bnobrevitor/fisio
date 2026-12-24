import * as React from "react"

import { cn } from "@/lib/utils"

const Input = React.forwardRef<HTMLInputElement, React.ComponentProps<"input">>(
  ({ className, type, ...props }, ref) => {
    return (
      <input
        type={type}
        className={cn(
          "flex h-11 w-full rounded-lg border border-input bg-card px-3 text-base transition-[border-color,box-shadow] duration-150 file:border-0 file:bg-transparent file:text-sm placeholder:text-subtle hover:border-foreground/25 focus-visible:border-tape focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-tape/25 focus-visible:ring-offset-0 disabled:cursor-not-allowed disabled:opacity-50 aria-[invalid=true]:border-destructive",
          className
        )}
        ref={ref}
        {...props}
      />
    )
  }
)
Input.displayName = "Input"

export { Input }
