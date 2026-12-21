import { createRootRoute } from "@tanstack/react-router";
import { Layout } from "@/components/layout/layout";

export const Route = createRootRoute({
  component: Root,
});

function Root() {
  return (
    <html lang="es">
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
      </head>
      <body className="m-0 p-0">
        <Layout />
      </body>
    </html>
  );
}
