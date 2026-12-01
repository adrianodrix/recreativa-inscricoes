import { Map as IconeMapa, MapPin, Navigation } from "lucide-react";
import { buscaDoLocal, urlMapaEmbutido, urlWaze } from "@/lib/pagina-inicial/mapas";
import { RichText } from "@/lib/texto-rico/RichText";
import type { TextoRico } from "@/lib/texto-rico/schema";
import { Secao } from "./Secao";
import styles from "./como-chegar.module.css";

interface Props {
  endereco: string;
  linkMaps: string;
  dicas: TextoRico | null;
}

/*
 * Onde é o evento: endereço em destaque, dicas de chegada (opcionais), mapa
 * embutido e atalhos para Google Maps e Waze. O mapa só carrega quando a seção chega perto da tela.
 */
export function ComoChegar({ endereco, linkMaps, dicas }: Props) {
  const busca = buscaDoLocal(endereco, linkMaps);
  return (
    <Secao id="local" titulo="Como chegar">
      <div className={styles.cartao}>
        <iframe
          src={urlMapaEmbutido(busca)}
          title={`Mapa: ${endereco}`}
          className={styles.mapa}
          loading="lazy"
          referrerPolicy="no-referrer-when-downgrade"
          allowFullScreen
        />
        <div className={styles.info}>
          <p className={styles.endereco}>
            <MapPin className="rc-icon rc-icon--lg" aria-hidden="true" />
            <span>{endereco}</span>
          </p>
          {dicas && (
            <div className={styles.dicas}>
              <RichText doc={dicas} />
            </div>
          )}
          <div className={styles.botoes}>
            <a href={linkMaps} target="_blank" rel="noreferrer" className={`rc-btn rc-btn--primary ${styles.botao}`}>
              <IconeMapa className="rc-icon" aria-hidden="true" />
              Abrir no Google Maps
            </a>
            <a href={urlWaze(busca)} target="_blank" rel="noreferrer" className={`rc-btn rc-btn--secondary ${styles.botao}`}>
              <Navigation className="rc-icon" aria-hidden="true" />
              Abrir no Waze
            </a>
          </div>
        </div>
      </div>
    </Secao>
  );
}
