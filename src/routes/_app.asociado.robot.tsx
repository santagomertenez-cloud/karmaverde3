import { createFileRoute } from "@tanstack/react-router";
import { KarmiBotModule } from "@/components/kiosco/KarmiBotModule";

export const Route = createFileRoute("/_app/asociado/robot")({
  component: AsociadoRobotPage,
});

function AsociadoRobotPage() {
  return <KarmiBotModule />;
}
