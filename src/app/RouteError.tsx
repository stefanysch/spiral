import { useEffect } from "react";
import { Link, useRouteError } from "react-router";
import { Button } from "@/components/ui/Button";
import { isChunkLoadError } from "@/lib/chunkError";
import { reloadOnceForNewDeploy } from "./chunkReload";

/** tela de erro das rotas. se foi só um deploy novo, a página já se recarrega sozinha antes de você ver isto. */
export function RouteError() {
  const error = useRouteError();
  const updated = isChunkLoadError(error);

  useEffect(() => {
    if (updated) reloadOnceForNewDeploy();
  }, [updated]);

  return (
    <div className="mx-auto flex max-w-xl flex-col items-start gap-4 px-4 py-16">
      <h1 className="text-3xl">{updated ? "o site foi atualizado" : "algo deu errado"}</h1>
      <p className="text-muted">
        {updated
          ? "esta página ficou aberta durante uma atualização. recarregue para pegar a versão nova."
          : "não foi possível mostrar esta página. tente recarregar."}
      </p>
      <div className="flex flex-wrap gap-3">
        <Button variant="primary" onClick={() => window.location.reload()}>recarregar</Button>
        <Link to="/" className="inline-flex min-h-10 items-center rounded-md px-4 text-sm text-muted transition hover:text-accent">
          todas as ferramentas
        </Link>
      </div>
    </div>
  );
}
