# Aiuto Ingegnere v0.2

Modulo 01: volumi e superfici di tank e vessel. App statica, in italiano, senza backend, telemetria o dipendenze esterne.

## Avvio

Estrai tutti i file e apri `index.html` in un browser. Le quote sono interne, in m o mm; il livello è riferito al punto interno più basso. I risultati sono in m³ e m². Il cambio di unità converte i valori inseriti. Usa la virgola o il punto decimale, senza separatori delle migliaia.

## Geometrie e convenzioni

- Tank cilindrico verticale o rettangolare: fondo piano, aperto o con tetto piano.
- Vessel cilindrico orizzontale o verticale: due fondi configurabili separatamente, piani oppure conici concentrici. Per un tronco di cono è inclusa la chiusura piana del diametro terminale; diametro terminale zero per il cono a punta.
- Vessel sferico: calotta sferica per volume liquido e area bagnata.
- Il pelo libero è distinto dall'area bagnata. A vuoto è zero; a pieno è zero per i recipienti chiusi, mentre nei tank aperti è l'area della sezione sommitale.
- Le aree di giunzione fra mantello e fondi non sono pareti e non sono conteggiate. Il volume è geometrico, non operativo. Nessuna correzione per inclinazione, internals, bocchelli o raccordi.

## Sketch interattivo (v0.2)

La sezione ortografica si aggiorna durante l'inserimento delle quote, senza premere Calcola. Il profilo usa una scala uniforme per gli assi della vista; la zona azzurra è la sezione del liquido, non la percentuale di volume. Il livello h è riferito al punto interno più basso. Per il tank rettangolare è presente anche la pianta. Il disegno è schematico, non costruttivo. Con livello non valido si mostra solo il profilo; con quote geometriche non valide lo sketch non è mostrato.

## Metodo

Tank, sfera, cilindro verticale e fondi verticali: formule geometriche. Per un tronco di cono di lunghezza assiale L e raggi r1 e r2: V = π L (r1² + r1 r2 + r2²)/3; area laterale = π (r1 + r2) √(L² + (r2 − r1)²).

Cilindro orizzontale: area del segmento circolare × lunghezza per il volume, arco bagnato × lunghezza per la superficie laterale bagnata, corda × lunghezza per il pelo libero. Nei fondi conici orizzontali si integrano queste grandezze lungo il profilo a raggio variabile: Simpson composito con 256 intervalli e cambio di variabile alle tangenti. Per la superficie laterale si usa la lunghezza lungo la generatrice, non la profondità assiale.

## Test

Con Node.js: `node geometry.test.cjs` e `node sketch.test.cjs`. Verifiche su formule note, vuoto/pieno, simmetria orizzontale, input non validi e relazione dV/dh = area del pelo libero.

## GitHub Pages

Crea un repository `aiuto-ingegnere`, carica i file estratti nella radice di `main` (incluso `.nojekyll`), quindi seleziona Settings → Pages → Deploy from a branch → main → /(root) → Save. Non caricare dati di progetto o file riservati in un repository pubblico.

## Struttura

`geometry.js` contiene il motore indipendente dalla UI; `sketch.js` genera le viste parametriche; `app.js` collega i campi al motore; `index.html` e `style.css` definiscono l'interfaccia. `geometry.test.cjs` contiene i test ripetibili.
