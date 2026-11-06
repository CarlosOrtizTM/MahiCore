import Pagina from "@/components/pagina";
import { PageHeader, Vacio, card, cx } from "@/components/ui";
import { requirePageSession } from "@/lib/guard";

export const dynamic = "force-dynamic";

export default async function ReportesPage() {
  await requirePageSession();
  return (
    <Pagina>
      <PageHeader titulo="Reportes" />
      <div className={cx(card)}>
        <Vacio>Los reportes de inventario estarán disponibles próximamente.</Vacio>
      </div>
    </Pagina>
  );
}
