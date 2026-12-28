import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";

import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "focus-brutal inline-flex shrink-0 items-center justify-center gap-2.5 whitespace-nowrap font-mono text-sm disabled:pointer-events-none disabled:opacity-40",
  {
    variants: {
      variant: {
        default: "border-3 border-ink bg-accent text-accent-ink hover:bg-ink hover:text-paper",
        flat: "border-3 border-ink bg-paper text-ink hover:bg-paper-alt",
        outline:
          "brutal-press brutal-shadow-sm border-3 border-ink bg-paper text-ink hover:bg-paper-alt",
        text: "underline underline-offset-4 hover:bg-paper-alt",
      },
      size: {
        default: "h-11 px-3.5",
        icon: "h-11 w-11",
        text: "h-11",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean;
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, ...props }, ref) => {
    const Comp = asChild ? Slot : "button";
    return (
      <Comp
        className={cn(buttonVariants({ variant, size, className }))}
        ref={ref}
        {...props}
      />
    );
  }
);
Button.displayName = "Button";

export { Button, buttonVariants };
