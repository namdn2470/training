import { createFileRoute, Outlet } from "@tanstack/react-router";

export const Route = createFileRoute("/_authenticated/chi-dao-tuyen/ke-hoach")({
  component: () => <Outlet />,
});
