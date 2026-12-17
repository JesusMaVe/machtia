import {
  CircleCheckIcon,
  InfoIcon,
  Loader2Icon,
  OctagonXIcon,
  TriangleAlertIcon,
} from "lucide-react";
import { Toaster as Sonner, type ToasterProps } from "sonner";

const Toaster = ({ ...props }: ToasterProps) => {
  return (
    <Sonner
      theme="light"
      className="toaster group"
      toastOptions={{ className: "font-body !shadow-raised backdrop-blur-xl" }}
      icons={{
        success: <CircleCheckIcon className="size-4" />,
        info: <InfoIcon className="size-4" />,
        warning: <TriangleAlertIcon className="size-4" />,
        error: <OctagonXIcon className="size-4" />,
        loading: <Loader2Icon className="size-4 animate-spin" />,
      }}
      style={
        {
          // Shell palette: a light material card that matches the app
          "--normal-bg": "rgb(255 255 255 / 0.9)",
          "--normal-text": "var(--color-shell-ink)",
          "--normal-border": "var(--color-shell-hairline)",
          "--error-bg": "rgb(255 255 255 / 0.9)",
          "--error-text": "var(--color-shell-error)",
          "--error-border": "rgb(180 53 43 / 0.2)",
          "--border-radius": "16px",
        } as React.CSSProperties
      }
      {...props}
    />
  );
};

export { Toaster };
