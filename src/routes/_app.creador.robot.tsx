import { createFileRoute } from "@tanstack/react-router";
import { KarmiBotModule } from "@/components/kiosco/KarmiBotModule";

export const Route = createFileRoute("/_app/creador/robot")({
  component: CreadorRobotPage,
});

function CreadorRobotPage() {
  return <KarmiBotModule />;
}
